from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class CartItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(ge=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1)


class CartSellerResponse(BaseModel):
    id: int
    store_name: str

    model_config = ConfigDict(from_attributes=True)


class CartProductResponse(BaseModel):
    id: int
    seller_id: int
    name: str
    price: Decimal
    stock: int
    category: str | None
    image_url: str | None
    status: str
    seller: CartSellerResponse

    model_config = ConfigDict(from_attributes=True)


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    product: CartProductResponse
    subtotal: Decimal
    created_at: datetime
    updated_at: datetime


class CartResponse(BaseModel):
    items: list[CartItemResponse]
    total_items: int
    total_amount: Decimal

