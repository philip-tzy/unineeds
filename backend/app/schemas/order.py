from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


OrderStatus = Literal[
    "pending_payment",
    "waiting_confirmation",
    "processing",
    "shipped",
    "completed",
    "cancelled",
]
PaymentStatus = Literal["unpaid", "waiting_verification", "paid", "rejected", "refunded"]


class CheckoutRequest(BaseModel):
    shipping_address: str = Field(min_length=1)
    buyer_note: str | None = None


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    price_at_purchase: Decimal
    quantity: int
    subtotal: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderSellerResponse(BaseModel):
    id: int
    store_name: str

    model_config = ConfigDict(from_attributes=True)


class BuyerProfileResponse(BaseModel):
    full_name: str
    phone: str | None
    address: str | None

    model_config = ConfigDict(from_attributes=True)


class OrderBuyerResponse(BaseModel):
    id: int
    email: str
    profile: BuyerProfileResponse | None

    model_config = ConfigDict(from_attributes=True)


class PaymentResponse(BaseModel):
    id: int
    payment_method: str | None
    proof_image_url: str | None
    status: str
    rejection_reason: str | None
    uploaded_at: datetime
    verified_at: datetime | None
    verified_by: int | None

    model_config = ConfigDict(from_attributes=True)


class OrderStatusHistoryResponse(BaseModel):
    id: int
    old_status: OrderStatus | None
    new_status: OrderStatus
    changed_by: int | None
    note: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BuyerOrderListItem(BaseModel):
    id: int
    order_code: str
    seller_id: int
    seller: OrderSellerResponse
    total_amount: Decimal
    order_status: OrderStatus
    payment_status: PaymentStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderResponse(BaseModel):
    id: int
    order_code: str
    buyer_id: int
    seller_id: int
    total_amount: Decimal
    order_status: OrderStatus
    payment_status: PaymentStatus
    shipping_address: str
    buyer_note: str | None
    seller_note: str | None
    shipped_at: datetime | None
    completed_at: datetime | None
    cancelled_at: datetime | None
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemResponse]

    model_config = ConfigDict(from_attributes=True)


class BuyerOrderDetailResponse(OrderResponse):
    seller: OrderSellerResponse
    payments: list[PaymentResponse]
    status_history: list[OrderStatusHistoryResponse]


class SellerOrderListItem(BaseModel):
    id: int
    order_code: str
    buyer_id: int
    buyer: OrderBuyerResponse
    total_amount: Decimal
    order_status: OrderStatus
    payment_status: PaymentStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SellerOrderDetailResponse(OrderResponse):
    buyer: OrderBuyerResponse
    payments: list[PaymentResponse]
    status_history: list[OrderStatusHistoryResponse]


class RejectPaymentRequest(BaseModel):
    rejection_reason: str = Field(min_length=1)
