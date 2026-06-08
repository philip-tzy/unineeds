from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload

from app.models import CartItem, Product, User
from app.schemas.cart import CartItemCreate, CartItemUpdate
from app.utils.exceptions import bad_request, forbidden, not_found


def list_buyer_cart_items(db: Session, buyer: User) -> list[CartItem]:
    return list(
        db.scalars(
            select(CartItem)
            .options(joinedload(CartItem.product).joinedload(Product.seller))
            .where(CartItem.buyer_id == buyer.id)
            .order_by(CartItem.created_at.desc())
        ).all()
    )


def get_active_product_for_cart(db: Session, product_id: int) -> Product:
    product = db.scalar(
        select(Product)
        .options(joinedload(Product.seller))
        .where(Product.id == product_id)
    )

    if not product:
        raise not_found("Product not found", "PRODUCT_NOT_FOUND")

    if product.status != "active":
        raise bad_request("Product is not active", "PRODUCT_NOT_ACTIVE")

    if product.stock <= 0:
        raise bad_request("Product is out of stock", "PRODUCT_OUT_OF_STOCK")

    return product


def ensure_stock_available(product: Product, quantity: int) -> None:
    if quantity > product.stock:
        raise bad_request("Requested quantity exceeds product stock", "INSUFFICIENT_STOCK")


def ensure_single_seller_cart(
    cart_items: list[CartItem],
    product: Product,
    existing_cart_item_id: int | None = None,
) -> None:
    for item in cart_items:
        if existing_cart_item_id is not None and item.id == existing_cart_item_id:
            continue
        if item.product.seller_id != product.seller_id:
            raise bad_request(
                "Cart only supports one seller for MVP",
                "CART_SINGLE_SELLER_ONLY",
            )


def add_or_update_cart_item(
    db: Session,
    buyer: User,
    payload: CartItemCreate,
) -> CartItem:
    product = get_active_product_for_cart(db, payload.product_id)
    ensure_stock_available(product, payload.quantity)

    cart_items = list_buyer_cart_items(db, buyer)
    existing_item = next(
        (item for item in cart_items if item.product_id == payload.product_id),
        None,
    )
    ensure_single_seller_cart(
        cart_items=cart_items,
        product=product,
        existing_cart_item_id=existing_item.id if existing_item else None,
    )

    if existing_item:
        existing_item.quantity = payload.quantity
        cart_item = existing_item
    else:
        cart_item = CartItem(
            buyer_id=buyer.id,
            product_id=product.id,
            quantity=payload.quantity,
        )
        db.add(cart_item)

    db.commit()
    db.refresh(cart_item)
    return get_buyer_cart_item(db, buyer, cart_item.id)


def get_buyer_cart_item(db: Session, buyer: User, cart_item_id: int) -> CartItem:
    cart_item = db.scalar(
        select(CartItem)
        .options(joinedload(CartItem.product).joinedload(Product.seller))
        .where(CartItem.id == cart_item_id)
    )

    if not cart_item:
        raise not_found("Cart item not found", "CART_ITEM_NOT_FOUND")

    if cart_item.buyer_id != buyer.id:
        raise forbidden(
            "Buyer cannot access cart item owned by another buyer",
            "CART_ITEM_OWNERSHIP_FORBIDDEN",
        )

    return cart_item


def update_cart_item_quantity(
    db: Session,
    buyer: User,
    cart_item_id: int,
    payload: CartItemUpdate,
) -> CartItem:
    cart_item = get_buyer_cart_item(db, buyer, cart_item_id)
    product = cart_item.product

    if product.status != "active":
        raise bad_request("Product is not active", "PRODUCT_NOT_ACTIVE")

    ensure_stock_available(product, payload.quantity)
    cart_item.quantity = payload.quantity

    db.commit()
    db.refresh(cart_item)
    return get_buyer_cart_item(db, buyer, cart_item.id)


def delete_cart_item(db: Session, buyer: User, cart_item_id: int) -> None:
    cart_item = get_buyer_cart_item(db, buyer, cart_item_id)
    db.delete(cart_item)
    db.commit()


def clear_buyer_cart(db: Session, buyer: User) -> None:
    db.execute(delete(CartItem).where(CartItem.buyer_id == buyer.id))
    db.commit()


def serialize_cart_item(cart_item: CartItem) -> dict[str, object]:
    subtotal = cart_item.product.price * cart_item.quantity
    return {
        "id": cart_item.id,
        "product_id": cart_item.product_id,
        "quantity": cart_item.quantity,
        "product": cart_item.product,
        "subtotal": subtotal,
        "created_at": cart_item.created_at,
        "updated_at": cart_item.updated_at,
    }


def build_cart_data(cart_items: list[CartItem]) -> dict[str, object]:
    serialized_items = [serialize_cart_item(item) for item in cart_items]
    total_amount = sum(
        (item["subtotal"] for item in serialized_items),
        Decimal("0.00"),
    )
    total_items = sum(item.quantity for item in cart_items)

    return {
        "items": serialized_items,
        "total_items": total_items,
        "total_amount": total_amount,
    }

