from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, Index, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )
    order_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("orders.id"),
        nullable=False,
    )
    product_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("products.id"),
        nullable=False,
    )
    product_name: Mapped[str] = mapped_column(mysql.VARCHAR(180), nullable=False)
    price_at_purchase: Mapped[Decimal] = mapped_column(
        mysql.DECIMAL(12, 2),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(mysql.INTEGER, nullable=False)
    subtotal: Mapped[Decimal] = mapped_column(mysql.DECIMAL(12, 2), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        mysql.TIMESTAMP,
        nullable=False,
        server_default=func.now(),
    )

    order: Mapped["Order"] = relationship(back_populates="items")
    product: Mapped["Product"] = relationship(back_populates="order_items")


Index("idx_order_items_order", OrderItem.order_id)

