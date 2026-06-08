from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_seller
from app.models import Order, Product, Seller

router = APIRouter(prefix="/seller", tags=["seller-dashboard"])


def _get_seller(db: Session, current_user):
    seller = getattr(current_user, "seller", None)

    if seller:
        return seller

    if getattr(current_user, "store_name", None):
        return current_user

    seller_id = getattr(current_user, "seller_id", None)
    if seller_id:
        return db.query(Seller).filter(Seller.id == seller_id).first()

    user_id = getattr(current_user, "id", None)
    if user_id:
        return db.query(Seller).filter(Seller.user_id == user_id).first()

    return None


def _payment_status(order):
    payment = getattr(order, "payment", None)
    return (
        getattr(order, "payment_status", None)
        or getattr(payment, "status", None)
        or getattr(payment, "payment_status", None)
    )


def _serialize_recent_order(order):
    return {
        "id": order.id,
        "order_code": getattr(order, "order_code", None),
        "total_amount": float(getattr(order, "total_amount", 0) or 0),
        "order_status": getattr(order, "order_status", None),
        "payment_status": _payment_status(order),
        "created_at": order.created_at.isoformat() if getattr(order, "created_at", None) else None,
    }


@router.get("/dashboard-summary")
def get_seller_dashboard_summary(
    db: Session = Depends(get_db),
    current_user=Depends(require_seller),
):
    seller = _get_seller(db, current_user)

    if not seller:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Seller profile tidak ditemukan.",
        )

    seller_id = seller.id

    active_products = (
        db.query(func.count(Product.id))
        .filter(Product.seller_id == seller_id, Product.status == "active")
        .scalar()
        or 0
    )
    total_orders = db.query(func.count(Order.id)).filter(Order.seller_id == seller_id).scalar() or 0
    waiting_confirmation = (
        db.query(func.count(Order.id))
        .filter(Order.seller_id == seller_id, Order.order_status == "waiting_verification")
        .scalar()
        or 0
    )
    processing = (
        db.query(func.count(Order.id))
        .filter(Order.seller_id == seller_id, Order.order_status == "processing")
        .scalar()
        or 0
    )
    shipped = (
        db.query(func.count(Order.id))
        .filter(Order.seller_id == seller_id, Order.order_status == "shipped")
        .scalar()
        or 0
    )
    completed_revenue = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.seller_id == seller_id, Order.order_status == "completed")
        .scalar()
        or 0
    )
    recent_orders = (
        db.query(Order)
        .filter(Order.seller_id == seller_id)
        .order_by(Order.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "success": True,
        "data": {
            "active_products": active_products,
            "total_orders": total_orders,
            "waiting_confirmation": waiting_confirmation,
            "processing": processing,
            "shipped": shipped,
            "completed_revenue": float(completed_revenue),
            "recent_orders": [_serialize_recent_order(order) for order in recent_orders],
        },
    }
