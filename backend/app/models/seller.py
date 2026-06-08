from __future__ import annotations

from datetime import datetime

from sqlalchemy import ForeignKey, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


SELLER_STATUSES = ("active", "inactive", "suspended")


class Seller(Base):
    __tablename__ = "sellers"

    id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )
    user_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
    )
    store_name: Mapped[str] = mapped_column(mysql.VARCHAR(150), nullable=False)
    store_description: Mapped[str | None] = mapped_column(mysql.TEXT)
    store_status: Mapped[str] = mapped_column(
        mysql.ENUM(*SELLER_STATUSES),
        nullable=False,
        default="active",
    )
    payment_instructions: Mapped[str | None] = mapped_column(mysql.TEXT)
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

    user: Mapped["User"] = relationship(back_populates="seller")
    products: Mapped[list["Product"]] = relationship(back_populates="seller")
    orders: Mapped[list["Order"]] = relationship(back_populates="seller")

