from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_buyer
from app.models import User
from app.schemas.cart import CartItemCreate, CartItemUpdate, CartResponse
from app.services.cart_service import (
    add_or_update_cart_item,
    build_cart_data,
    clear_buyer_cart,
    delete_cart_item,
    list_buyer_cart_items,
    update_cart_item_quantity,
)
from app.utils.response import success_response

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("")
def get_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    cart_items = list_buyer_cart_items(db, current_user)
    return success_response(
        message="Cart retrieved successfully",
        data=CartResponse.model_validate(build_cart_data(cart_items)),
    )


@router.post("/items", status_code=status.HTTP_201_CREATED)
def add_item_to_cart(
    payload: CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    cart_item = add_or_update_cart_item(db, current_user, payload)
    cart_items = list_buyer_cart_items(db, current_user)
    return success_response(
        message="Cart item added successfully",
        data={
            "cart_item_id": cart_item.id,
            "cart": CartResponse.model_validate(build_cart_data(cart_items)),
        },
    )


@router.patch("/items/{cart_item_id}")
def update_cart_item(
    cart_item_id: int,
    payload: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    cart_item = update_cart_item_quantity(db, current_user, cart_item_id, payload)
    cart_items = list_buyer_cart_items(db, current_user)
    return success_response(
        message="Cart item updated successfully",
        data={
            "cart_item_id": cart_item.id,
            "cart": CartResponse.model_validate(build_cart_data(cart_items)),
        },
    )


@router.delete("/items/{cart_item_id}")
def remove_cart_item(
    cart_item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    delete_cart_item(db, current_user, cart_item_id)
    cart_items = list_buyer_cart_items(db, current_user)
    return success_response(
        message="Cart item removed successfully",
        data={"cart": CartResponse.model_validate(build_cart_data(cart_items))},
    )


@router.delete("/clear")
def clear_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    clear_buyer_cart(db, current_user)
    return success_response(
        message="Cart cleared successfully",
        data=CartResponse.model_validate(build_cart_data([])),
    )
