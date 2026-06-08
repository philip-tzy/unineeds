from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, Index, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


ORDER_STATUSES = (
    "pending_payment",
    "waiting_confirmation",
    "processing",
    "shipped",
    "completed",
    "cancelled",
)

PAYMENT_STATUSES = (
    "unpaid",
    "waiting_verification",
    "paid",
    "rejected",
    "refunded",
)


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )
    order_code: Mapped[str] = mapped_column(mysql.VARCHAR(50), unique=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("users.id"),
        nullable=False,
    )
    seller_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("sellers.id"),
        nullable=False,
    )
    total_amount: Mapped[Decimal] = mapped_column(
        mysql.DECIMAL(12, 2),
        nullable=False,
        default=0,
    )
    order_status: Mapped[str] = mapped_column(
        mysql.ENUM(*ORDER_STATUSES),
        nullable=False,
        default="pending_payment",
    )
    payment_status: Mapped[str] = mapped_column(
        mysql.ENUM(*PAYMENT_STATUSES),
        nullable=False,
        default="unpaid",
    )
    shipping_address: Mapped[str] = mapped_column(mysql.TEXT, nullable=False)
    buyer_note: Mapped[str | None] = mapped_column(mysql.TEXT)
    seller_note: Mapped[str | None] = mapped_column(mysql.TEXT)
    shipped_at: Mapped[datetime | None] = mapped_column(mysql.DATETIME)
    completed_at: Mapped[datetime | None] = mapped_column(mysql.DATETIME)
    cancelled_at: Mapped[datetime | None] = mapped_column(mysql.DATETIME)
    created_at: Mapped[datetime] = mapped_column(
        mysql.TIMESTAMP,
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        mysql.TIMESTAMP,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    buyer: Mapped["User"] = relationship(back_populates="buyer_orders")
    seller: Mapped["Seller"] = relationship(back_populates="orders")
    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
    )
    payments: Mapped[list["Payment"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
    )
    status_history: Mapped[list["OrderStatusHistory"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
    )


Index("idx_orders_buyer", Order.buyer_id)
Index("idx_orders_seller", Order.seller_id)
Index("idx_orders_status", Order.order_status)
Index("idx_orders_payment_status", Order.payment_status)

