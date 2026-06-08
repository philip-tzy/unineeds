from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import require_buyer
from app.models import User
from app.schemas.order import (
    BuyerOrderDetailResponse,
    BuyerOrderListItem,
    CheckoutRequest,
    OrderResponse,
)
from app.services.order_service import (
    checkout_order,
    confirm_order_received,
    get_buyer_order_detail,
    list_buyer_orders,
    upload_payment_proof,
)
from app.utils.file_upload import save_upload_file, validate_payment_proof_image
from app.utils.response import success_response

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("/my")
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    orders = list_buyer_orders(db, current_user)
    return success_response(
        message="Buyer orders retrieved successfully",
        data={
            "items": [BuyerOrderListItem.model_validate(order) for order in orders],
        },
    )


@router.get("/my/{order_id}")
def get_my_order_detail(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    order = get_buyer_order_detail(db, current_user, order_id)
    return success_response(
        message="Buyer order detail retrieved successfully",
        data={"order": BuyerOrderDetailResponse.model_validate(order)},
    )


@router.patch("/my/{order_id}/confirm-received")
def confirm_received(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    order = confirm_order_received(db, current_user, order_id)
    return success_response(
        message="Order received confirmed successfully",
        data={"order": BuyerOrderDetailResponse.model_validate(order)},
    )


@router.post("/my/{order_id}/payment-proof")
def upload_my_payment_proof(
    order_id: int,
    proof: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    max_size_bytes = settings.PAYMENT_PROOF_MAX_SIZE_MB * 1024 * 1024
    content = validate_payment_proof_image(proof, max_size_bytes)
    proof_image_url = save_upload_file(
        content=content,
        upload_dir=Path(settings.UPLOAD_DIR) / "payments",
        url_prefix="/uploads/payments",
        original_filename=proof.filename,
        content_type=proof.content_type,
    )
    data = upload_payment_proof(db, current_user, order_id, proof_image_url)

    return success_response(
        message="Payment proof uploaded successfully",
        data=data,
    )


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
def checkout(
    payload: CheckoutRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_buyer),
) -> dict[str, object]:
    order = checkout_order(db, current_user, payload)
    return success_response(
        message="Order created successfully",
        data={"order": OrderResponse.model_validate(order)},
    )
