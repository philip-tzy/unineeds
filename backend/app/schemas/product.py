from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


ProductStatus = Literal["active", "inactive", "deleted", "sold_out"]
SellerEditableProductStatus = Literal["active", "inactive", "deleted"]


class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=180)
    description: str | None = None
    price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    stock: int = Field(ge=0)
    category: str | None = Field(default=None, max_length=100)
    image_url: str | None = Field(default=None, max_length=500)


class ProductCreate(ProductBase):
    status: SellerEditableProductStatus = "active"


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=180)
    description: str | None = None
    price: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    stock: int | None = Field(default=None, ge=0)
    category: str | None = Field(default=None, max_length=100)
    image_url: str | None = Field(default=None, max_length=500)
    status: SellerEditableProductStatus | None = None


class ProductStatusUpdate(BaseModel):
    status: SellerEditableProductStatus


class ProductSellerInfo(BaseModel):
    id: int
    store_name: str

    model_config = ConfigDict(from_attributes=True)


class ProductResponse(BaseModel):
    id: int
    seller_id: int
    name: str
    description: str | None
    price: Decimal
    stock: int
    category: str | None
    image_url: str | None
    status: ProductStatus
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProductDetailResponse(ProductResponse):
    seller: ProductSellerInfo


class ProductListMeta(BaseModel):
    page: int
    per_page: int
    total: int


class ProductListData(BaseModel):
    items: list[ProductResponse | ProductDetailResponse]
    meta: ProductListMeta

