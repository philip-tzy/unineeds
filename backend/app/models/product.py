from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, Index, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


PRODUCT_STATUSES = ("active", "inactive", "deleted", "sold_out")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )
    seller_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("sellers.id"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(mysql.VARCHAR(180), nullable=False)
    description: Mapped[str | None] = mapped_column(mysql.TEXT)
    price: Mapped[Decimal] = mapped_column(mysql.DECIMAL(12, 2), nullable=False)
    stock: Mapped[int] = mapped_column(mysql.INTEGER, nullable=False, default=0)
    category: Mapped[str | None] = mapped_column(mysql.VARCHAR(100))
    image_url: Mapped[str | None] = mapped_column(mysql.VARCHAR(500))
    status: Mapped[str] = mapped_column(
        mysql.ENUM(*PRODUCT_STATUSES),
        nullable=False,
        default="active",
    )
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

    seller: Mapped["Seller"] = relationship(back_populates="products")
    cart_items: Mapped[list["CartItem"]] = relationship(back_populates="product")
    order_items: Mapped[list["OrderItem"]] = relationship(back_populates="product")


Index("idx_products_seller", Product.seller_id)
Index("idx_products_status", Product.status)
Index("idx_products_category", Product.category)

