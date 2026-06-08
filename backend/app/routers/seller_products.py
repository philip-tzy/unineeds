from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import require_seller
from app.models import User
from app.schemas.product import (
    ProductCreate,
    ProductResponse,
    ProductStatusUpdate,
    ProductUpdate,
)
from app.services.product_service import (
    create_seller_product,
    get_seller_for_user,
    list_seller_products,
    soft_delete_seller_product,
    update_product_image_url,
    update_seller_product,
    update_seller_product_status,
)
from app.utils.file_upload import save_upload_file, validate_product_image
from app.utils.response import success_response

router = APIRouter(prefix="/seller/products", tags=["Seller Products"])


@router.get("")
def get_my_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    products = list_seller_products(db, seller)
    return success_response(
        message="Seller products retrieved successfully",
        data={"items": [ProductResponse.model_validate(product) for product in products]},
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    product = create_seller_product(db, seller, payload)
    return success_response(
        message="Product created successfully",
        data={"product": ProductResponse.model_validate(product)},
    )


@router.put("/{product_id}")
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    product = update_seller_product(db, seller, product_id, payload)
    return success_response(
        message="Product updated successfully",
        data={"product": ProductResponse.model_validate(product)},
    )


@router.patch("/{product_id}/status")
def update_product_status(
    product_id: int,
    payload: ProductStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    product = update_seller_product_status(db, seller, product_id, payload)
    return success_response(
        message="Product status updated successfully",
        data={"product": ProductResponse.model_validate(product)},
    )


@router.post("/{product_id}/image")
def upload_product_image(
    product_id: int,
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    max_size_bytes = settings.PRODUCT_IMAGE_MAX_SIZE_MB * 1024 * 1024
    content = validate_product_image(image, max_size_bytes)
    image_url = save_upload_file(
        content=content,
        upload_dir=Path(settings.UPLOAD_DIR) / "products",
        url_prefix="/uploads/products",
        original_filename=image.filename,
        content_type=image.content_type,
    )
    update_product_image_url(db, seller, product_id, image_url)

    return success_response(
        message="Product image uploaded successfully",
        data={"image_url": image_url},
    )


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_seller),
) -> dict[str, object]:
    seller = get_seller_for_user(db, current_user)
    product = soft_delete_seller_product(db, seller, product_id)
    return success_response(
        message="Product deleted successfully",
        data={"product": ProductResponse.model_validate(product)},
    )
