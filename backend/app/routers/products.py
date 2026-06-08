from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.product import ProductDetailResponse, ProductResponse
from app.services.product_service import get_public_product_detail, list_public_products
from app.utils.response import success_response

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("")
def get_products(
    search: str | None = Query(default=None, min_length=1),
    category: str | None = Query(default=None, min_length=1),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    products, total = list_public_products(
        db=db,
        search=search,
        category=category,
        page=page,
        per_page=per_page,
    )

    return success_response(
        message="Products retrieved successfully",
        data={
            "items": [ProductResponse.model_validate(product) for product in products],
            "meta": {
                "page": page,
                "per_page": per_page,
                "total": total,
            },
        },
    )


@router.get("/{product_id}")
def get_product_detail(
    product_id: int,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    product = get_public_product_detail(db, product_id)
    return success_response(
        message="Product detail retrieved successfully",
        data={"product": ProductDetailResponse.model_validate(product)},
    )

