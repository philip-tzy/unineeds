from __future__ import annotations

from datetime import datetime

from sqlalchemy import ForeignKey, Index, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.order import ORDER_STATUSES


class OrderStatusHistory(Base):
    __tablename__ = "order_status_history"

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
    old_status: Mapped[str | None] = mapped_column(mysql.ENUM(*ORDER_STATUSES))
    new_status: Mapped[str] = mapped_column(mysql.ENUM(*ORDER_STATUSES), nullable=False)
    changed_by: Mapped[int | None] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("users.id"),
    )
    note: Mapped[str | None] = mapped_column(mysql.TEXT)
    created_at: Mapped[datetime] = mapped_column(
        mysql.TIMESTAMP,
        nullable=False,
        server_default=func.now(),
    )

    order: Mapped["Order"] = relationship(back_populates="status_history")
    changed_by_user: Mapped["User | None"] = relationship(back_populates="status_changes")


Index("idx_status_history_order", OrderStatusHistory.order_id)

