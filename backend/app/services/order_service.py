from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from random import choices
from string import ascii_uppercase, digits

from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import (
    CartItem,
    Order,
    OrderItem,
    OrderStatusHistory,
    Payment,
    Product,
    User,
)
from app.schemas.order import CheckoutRequest, RejectPaymentRequest
from app.services.notification_service import create_notification
from app.utils.exceptions import bad_request, forbidden, not_found


def generate_order_code() -> str:
    date_part = datetime.now().strftime("%Y%m%d")
    random_part = "".join(choices(ascii_uppercase + digits, k=6))
    return f"UN-{date_part}-{random_part}"


def generate_unique_order_code(db: Session) -> str:
    for _ in range(10):
        order_code = generate_order_code()
        exists = db.scalar(select(Order.id).where(Order.order_code == order_code))
        if not exists:
            return order_code

    raise bad_request("Failed to generate unique order code", "ORDER_CODE_GENERATION_FAILED")


def load_checkout_cart(db: Session, buyer: User) -> list[CartItem]:
    return list(
        db.scalars(
            select(CartItem)
            .options(joinedload(CartItem.product).joinedload(Product.seller))
            .where(CartItem.buyer_id == buyer.id)
            .order_by(CartItem.created_at.asc())
        ).all()
    )


def validate_checkout_cart(cart_items: list[CartItem]) -> int:
    if not cart_items:
        raise bad_request("Cart is empty", "CART_EMPTY")

    seller_ids = {item.product.seller_id for item in cart_items}
    if len(seller_ids) > 1:
        raise bad_request(
            "Cart only supports one seller for MVP",
            "CART_SINGLE_SELLER_ONLY",
        )

    for item in cart_items:
        product = item.product

        if product.status != "active":
            raise bad_request(
                f"Product {product.name} is not active",
                "PRODUCT_NOT_ACTIVE",
            )

        if item.quantity > product.stock:
            raise bad_request(
                f"Insufficient stock for product {product.name}",
                "INSUFFICIENT_STOCK",
            )

    return next(iter(seller_ids))


def checkout_order(db: Session, buyer: User, payload: CheckoutRequest) -> Order:
    try:
        cart_items = load_checkout_cart(db, buyer)
        if not cart_items:
            raise bad_request("Cart is empty", "CART_EMPTY")

        product_ids = [item.product_id for item in cart_items]
        locked_products = db.scalars(
            select(Product)
            .options(joinedload(Product.seller))
            .where(Product.id.in_(product_ids))
            .with_for_update()
        ).all()
        product_by_id = {product.id: product for product in locked_products}

        for cart_item in cart_items:
            cart_item.product = product_by_id.get(cart_item.product_id, cart_item.product)

        seller_id = validate_checkout_cart(cart_items)
        total_amount = sum(
            (item.product.price * item.quantity for item in cart_items),
            Decimal("0.00"),
        )

        order = Order(
            order_code=generate_unique_order_code(db),
            buyer_id=buyer.id,
            seller_id=seller_id,
            total_amount=total_amount,
            order_status="pending_payment",
            payment_status="unpaid",
            shipping_address=payload.shipping_address,
            buyer_note=payload.buyer_note,
        )
        db.add(order)
        db.flush()

        for cart_item in cart_items:
            product = cart_item.product
            subtotal = product.price * cart_item.quantity
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    product_name=product.name,
                    price_at_purchase=product.price,
                    quantity=cart_item.quantity,
                    subtotal=subtotal,
                )
            )

            product.stock -= cart_item.quantity
            if product.stock == 0:
                product.status = "sold_out"

        db.add(
            OrderStatusHistory(
                order_id=order.id,
                old_status=None,
                new_status="pending_payment",
                changed_by=buyer.id,
                note="Order created from checkout",
            )
        )
        create_notification(
            db=db,
            user_id=cart_items[0].product.seller.user_id,
            title="Order baru",
            message=f"Order {order.order_code} baru menunggu pembayaran.",
            notification_type="order_created",
            reference_type="order",
            reference_id=order.id,
        )

        db.execute(delete(CartItem).where(CartItem.buyer_id == buyer.id))
        order_id = order.id
        db.commit()

        return get_order_detail_for_response(db, order_id)
    except Exception:
        db.rollback()
        raise


def get_order_detail_for_response(db: Session, order_id: int) -> Order:
    result = db.execute(
        select(Order)
        .options(joinedload(Order.items))
        .where(Order.id == order_id)
    )
    return result.unique().scalar_one()


def list_buyer_orders(db: Session, buyer: User) -> list[Order]:
    return list(
        db.scalars(
            select(Order)
            .options(joinedload(Order.seller))
            .where(Order.buyer_id == buyer.id)
            .order_by(Order.created_at.desc())
        ).all()
    )


def get_buyer_order_detail(db: Session, buyer: User, order_id: int) -> Order:
    result = db.execute(
        select(Order)
        .options(
            joinedload(Order.seller),
            selectinload(Order.items),
            selectinload(Order.payments),
            selectinload(Order.status_history),
        )
        .where(Order.id == order_id)
    )
    order = result.unique().scalar_one_or_none()

    if not order:
        raise not_found("Order not found", "ORDER_NOT_FOUND")

    if order.buyer_id != buyer.id:
        raise forbidden(
            "Buyer cannot access order owned by another buyer",
            "ORDER_OWNERSHIP_FORBIDDEN",
        )

    order.status_history.sort(key=lambda item: item.created_at)
    return order


def confirm_order_received(db: Session, buyer: User, order_id: int) -> Order:
    try:
        order = db.scalar(
            select(Order)
            .options(joinedload(Order.seller))
            .where(Order.id == order_id)
            .with_for_update()
        )

        if not order:
            raise not_found("Order not found", "ORDER_NOT_FOUND")

        if order.buyer_id != buyer.id:
            raise forbidden(
                "Buyer cannot access order owned by another buyer",
                "ORDER_OWNERSHIP_FORBIDDEN",
            )

        if order.order_status != "shipped":
            raise bad_request(
                "Buyer can only confirm received for shipped orders",
                "ORDER_NOT_SHIPPED",
            )

        old_status = order.order_status
        order.order_status = "completed"
        order.completed_at = datetime.now()

        db.add(
            OrderStatusHistory(
                order_id=order.id,
                old_status=old_status,
                new_status="completed",
                changed_by=buyer.id,
                note="Buyer confirmed order received",
            )
        )
        create_notification(
            db=db,
            user_id=order.seller.user_id,
            title="Order selesai",
            message=f"Order {order.order_code} sudah dikonfirmasi diterima buyer.",
            notification_type="order_completed",
            reference_type="order",
            reference_id=order.id,
        )

        db.commit()
        return get_buyer_order_detail(db, buyer, order.id)
    except Exception:
        db.rollback()
        raise


def upload_payment_proof(
    db: Session,
    buyer: User,
    order_id: int,
    proof_image_url: str,
) -> dict[str, object]:
    try:
        order = db.scalar(
            select(Order)
            .options(joinedload(Order.seller))
            .where(Order.id == order_id)
            .with_for_update()
        )

        if not order:
            raise not_found("Order not found", "ORDER_NOT_FOUND")

        if order.buyer_id != buyer.id:
            raise forbidden(
                "Buyer cannot access order owned by another buyer",
                "ORDER_OWNERSHIP_FORBIDDEN",
            )

        if order.order_status not in {"pending_payment", "waiting_confirmation"}:
            raise bad_request(
                "Payment proof can only be uploaded for pending payment orders",
                "ORDER_PAYMENT_PROOF_NOT_ALLOWED",
            )

        old_status = order.order_status
        payment = db.scalar(select(Payment).where(Payment.order_id == order.id))
        if payment:
            payment.proof_image_url = proof_image_url
            payment.status = "waiting_verification"
            payment.rejection_reason = None
            payment.verified_at = None
            payment.verified_by = None
            payment.buyer_id = buyer.id
        else:
            payment = Payment(
                order_id=order.id,
                buyer_id=buyer.id,
                payment_method="manual_transfer",
                proof_image_url=proof_image_url,
                status="waiting_verification",
            )
            db.add(payment)

        order.payment_status = "waiting_verification"
        order.order_status = "waiting_confirmation"

        db.add(
            OrderStatusHistory(
                order_id=order.id,
                old_status=old_status,
                new_status="waiting_confirmation",
                changed_by=buyer.id,
                note="Buyer uploaded payment proof",
            )
        )
        create_notification(
            db=db,
            user_id=order.seller.user_id,
            title="Bukti pembayaran diupload",
            message=f"Buyer sudah mengupload bukti pembayaran untuk order {order.order_code}.",
            notification_type="payment_uploaded",
            reference_type="order",
            reference_id=order.id,
        )

        db.commit()
        return {
            "order_id": order.id,
            "payment_status": order.payment_status,
            "order_status": order.order_status,
            "proof_image_url": proof_image_url,
        }
    except Exception:
        db.rollback()
        raise


def list_seller_orders(
    db: Session,
    seller_id: int,
    order_status: str | None = None,
    payment_status: str | None = None,
) -> list[Order]:
    filters = [Order.seller_id == seller_id]

    if order_status:
        filters.append(Order.order_status == order_status)

    if payment_status:
        filters.append(Order.payment_status == payment_status)

    return list(
        db.scalars(
            select(Order)
            .options(joinedload(Order.buyer).joinedload(User.profile))
            .where(*filters)
            .order_by(Order.created_at.desc())
        ).all()
    )


def get_seller_order_detail(db: Session, seller_id: int, order_id: int) -> Order:
    result = db.execute(
        select(Order)
        .options(
            joinedload(Order.buyer).joinedload(User.profile),
            selectinload(Order.items),
            selectinload(Order.payments),
            selectinload(Order.status_history),
        )
        .where(Order.id == order_id)
    )
    order = result.unique().scalar_one_or_none()

    if not order:
        raise not_found("Order not found", "ORDER_NOT_FOUND")

    if order.seller_id != seller_id:
        raise forbidden(
            "Seller cannot access order owned by another seller",
            "ORDER_OWNERSHIP_FORBIDDEN",
        )

    order.status_history.sort(key=lambda item: item.created_at)
    return order


def get_latest_payment_for_order(db: Session, order_id: int) -> Payment:
    payment = db.scalar(
        select(Payment)
        .where(Payment.order_id == order_id)
        .order_by(Payment.uploaded_at.desc(), Payment.id.desc())
    )

    if not payment:
        raise bad_request("Payment proof is required", "PAYMENT_NOT_FOUND")

    return payment


def approve_order_payment(
    db: Session,
    seller_id: int,
    seller_user: User,
    order_id: int,
) -> Order:
    try:
        order = db.scalar(
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
        )

        if not order:
            raise not_found("Order not found", "ORDER_NOT_FOUND")

        if order.seller_id != seller_id:
            raise forbidden(
                "Seller cannot access order owned by another seller",
                "ORDER_OWNERSHIP_FORBIDDEN",
            )

        if (
            order.order_status != "waiting_confirmation"
            or order.payment_status != "waiting_verification"
        ):
            raise bad_request(
                "Payment can only be approved while waiting for confirmation",
                "ORDER_PAYMENT_APPROVAL_NOT_ALLOWED",
            )

        payment = get_latest_payment_for_order(db, order.id)
        old_status = order.order_status
        payment.status = "paid"
        payment.verified_at = datetime.now()
        payment.verified_by = seller_user.id
        payment.rejection_reason = None

        order.payment_status = "paid"
        order.order_status = "processing"

        db.add(
            OrderStatusHistory(
                order_id=order.id,
                old_status=old_status,
                new_status="processing",
                changed_by=seller_user.id,
                note="Seller approved payment",
            )
        )
        create_notification(
            db=db,
            user_id=order.buyer_id,
            title="Pembayaran diterima",
            message=f"Pembayaran untuk order {order.order_code} sudah diterima seller.",
            notification_type="payment_approved",
            reference_type="order",
            reference_id=order.id,
        )

        db.commit()
        return get_seller_order_detail(db, seller_id, order.id)
    except Exception:
        db.rollback()
        raise


def reject_order_payment(
    db: Session,
    seller_id: int,
    seller_user: User,
    order_id: int,
    payload: RejectPaymentRequest,
) -> Order:
    try:
        order = db.scalar(
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
        )

        if not order:
            raise not_found("Order not found", "ORDER_NOT_FOUND")

        if order.seller_id != seller_id:
            raise forbidden(
                "Seller cannot access order owned by another seller",
                "ORDER_OWNERSHIP_FORBIDDEN",
            )

        if (
            order.order_status != "waiting_confirmation"
            or order.payment_status != "waiting_verification"
        ):
            raise bad_request(
                "Payment can only be rejected while waiting for confirmation",
                "ORDER_PAYMENT_REJECTION_NOT_ALLOWED",
            )

        payment = get_latest_payment_for_order(db, order.id)
        old_status = order.order_status
        payment.status = "rejected"
        payment.rejection_reason = payload.rejection_reason
        payment.verified_at = datetime.now()
        payment.verified_by = seller_user.id

        order.payment_status = "rejected"
        order.order_status = "pending_payment"

        db.add(
            OrderStatusHistory(
                order_id=order.id,
                old_status=old_status,
                new_status="pending_payment",
                changed_by=seller_user.id,
                note=f"Seller rejected payment: {payload.rejection_reason}",
            )
        )
        create_notification(
            db=db,
            user_id=order.buyer_id,
            title="Bukti pembayaran ditolak",
            message=f"Bukti pembayaran untuk order {order.order_code} ditolak seller.",
            notification_type="payment_rejected",
            reference_type="order",
            reference_id=order.id,
        )

        db.commit()
        return get_seller_order_detail(db, seller_id, order.id)
    except Exception:
        db.rollback()
        raise


def ship_seller_order(
    db: Session,
    seller_id: int,
    seller_user: User,
    order_id: int,
) -> Order:
    try:
        order = db.scalar(
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
        )

        if not order:
            raise not_found("Order not found", "ORDER_NOT_FOUND")

        if order.seller_id != seller_id:
            raise forbidden(
                "Seller cannot access order owned by another seller",
                "ORDER_OWNERSHIP_FORBIDDEN",
            )

        if order.order_status != "processing":
            raise bad_request(
                "Order can only be shipped while processing",
                "ORDER_SHIP_NOT_ALLOWED",
            )

        old_status = order.order_status
        order.order_status = "shipped"
        order.shipped_at = datetime.now()

        db.add(
            OrderStatusHistory(
                order_id=order.id,
                old_status=old_status,
                new_status="shipped",
                changed_by=seller_user.id,
                note="Seller shipped order",
            )
        )
        create_notification(
            db=db,
            user_id=order.buyer_id,
            title="Order dikirim",
            message=f"Order {order.order_code} sudah dikirim oleh seller.",
            notification_type="order_shipped",
            reference_type="order",
            reference_id=order.id,
        )

        db.commit()
        return get_seller_order_detail(db, seller_id, order.id)
    except Exception:
        db.rollback()
        raise
