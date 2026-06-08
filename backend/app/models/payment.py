from __future__ import annotations

from datetime import datetime

from sqlalchemy import ForeignKey, Index, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


PAYMENT_RECORD_STATUSES = ("waiting_verification", "paid", "rejected")


class Payment(Base):
    __tablename__ = "payments"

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
    buyer_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("users.id"),
        nullable=False,
    )
    payment_method: Mapped[str | None] = mapped_column(
        mysql.VARCHAR(80),
        default="manual_transfer",
    )
    proof_image_url: Mapped[str | None] = mapped_column(mysql.VARCHAR(500))
    status: Mapped[str] = mapped_column(
        mysql.ENUM(*PAYMENT_RECORD_STATUSES),
        nullable=False,
        default="waiting_verification",
    )
    rejection_reason: Mapped[str | None] = mapped_column(mysql.TEXT)
    uploaded_at: Mapped[datetime] = mapped_column(
        mysql.TIMESTAMP,
        nullable=False,
        server_default=func.now(),
    )
    verified_at: Mapped[datetime | None] = mapped_column(mysql.DATETIME)
    verified_by: Mapped[int | None] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("users.id"),
    )

    order: Mapped["Order"] = relationship(back_populates="payments")
    buyer: Mapped["User"] = relationship(
        back_populates="payments",
        foreign_keys=[buyer_id],
    )
    verifier: Mapped["User | None"] = relationship(
        back_populates="verified_payments",
        foreign_keys=[verified_by],
    )


Index("idx_payments_order", Payment.order_id)
Index("idx_payments_status", Payment.status)

