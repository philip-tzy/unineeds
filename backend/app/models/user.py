from __future__ import annotations

from datetime import datetime

from sqlalchemy import ForeignKey, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


USER_ROLES = ("buyer", "seller")


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )
    email: Mapped[str] = mapped_column(mysql.VARCHAR(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(mysql.VARCHAR(255), nullable=False)
    role: Mapped[str] = mapped_column(
        mysql.ENUM(*USER_ROLES),
        nullable=False,
        default="buyer",
    )
    is_active: Mapped[bool] = mapped_column(mysql.BOOLEAN, nullable=False, default=True)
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

    profile: Mapped["UserProfile | None"] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
    )
    seller: Mapped["Seller | None"] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
    )
    cart_items: Mapped[list["CartItem"]] = relationship(back_populates="buyer")
    buyer_orders: Mapped[list["Order"]] = relationship(back_populates="buyer")
    payments: Mapped[list["Payment"]] = relationship(
        back_populates="buyer",
        foreign_keys="Payment.buyer_id",
    )
    verified_payments: Mapped[list["Payment"]] = relationship(
        back_populates="verifier",
        foreign_keys="Payment.verified_by",
    )
    status_changes: Mapped[list["OrderStatusHistory"]] = relationship(
        back_populates="changed_by_user",
    )
    notifications: Mapped[list["Notification"]] = relationship(back_populates="user")


class UserProfile(Base):
    __tablename__ = "user_profiles"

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
    full_name: Mapped[str] = mapped_column(mysql.VARCHAR(150), nullable=False)
    phone: Mapped[str | None] = mapped_column(mysql.VARCHAR(30))
    address: Mapped[str | None] = mapped_column(mysql.TEXT)
    avatar_url: Mapped[str | None] = mapped_column(mysql.VARCHAR(500))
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

    user: Mapped[User] = relationship(back_populates="profile")

