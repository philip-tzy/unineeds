from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_seller
from app.models import User
from app.schemas.order import (
    OrderStatus,
    PaymentStatus,
    RejectPaymentRequest,
    SellerOrderDetailResponse,
    SellerOrderListItem,
)
from app.services.order_service import (
    approve_order_payment,
    get_seller_order_detail,
    list_seller_orders,
    reject_order_payment,
    ship_seller_order,
)
from app.services.product_service import get_seller_for_user
from app.utils.response import success_response

router = APIRouter(prefix="/seller/orders", tags=["Seller Orders"])


@router.get("")
def get_my_seller_orders(
    order_status: OrderStatus | None = Query(default=None),
    payment_status: PaymentStatus | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    orders = list_seller_orders(
        db=db,
        seller_id=seller.id,
        order_status=order_status,
        payment_status=payment_status,
    )
    return success_response(
        message="Seller orders retrieved successfully",
        data={"items": [SellerOrderListItem.model_validate(order) for order in orders]},
    )


@router.get("/{order_id}")
def get_my_seller_order_detail(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    order = get_seller_order_detail(db, seller.id, order_id)
    return success_response(
        message="Seller order detail retrieved successfully",
        data={"order": SellerOrderDetailResponse.model_validate(order)},
    )


@router.post("/{order_id}/approve-payment")
def approve_payment(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    order = approve_order_payment(db, seller.id, current_user, order_id)
    return success_response(
        message="Payment approved successfully",
        data={"order": SellerOrderDetailResponse.model_validate(order)},
    )


@router.post("/{order_id}/reject-payment")
def reject_payment(
    order_id: int,
    payload: RejectPaymentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    order = reject_order_payment(db, seller.id, current_user, order_id, payload)
    return success_response(
        message="Payment rejected successfully",
        data={"order": SellerOrderDetailResponse.model_validate(order)},
    )


@router.post("/{order_id}/ship")
def ship_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    order = ship_seller_order(db, seller.id, current_user, order_id)
    return success_response(
        message="Order shipped successfully",
        data={"order": SellerOrderDetailResponse.model_validate(order)},
    )
