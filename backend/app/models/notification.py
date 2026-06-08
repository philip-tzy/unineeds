from __future__ import annotations

from datetime import datetime

from sqlalchemy import ForeignKey, Index, func
from sqlalchemy.dialects import mysql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )
    user_id: Mapped[int] = mapped_column(
        mysql.BIGINT(unsigned=True),
        ForeignKey("users.id"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(mysql.VARCHAR(150), nullable=False)
    message: Mapped[str] = mapped_column(mysql.TEXT, nullable=False)
    type: Mapped[str | None] = mapped_column(mysql.VARCHAR(50))
    reference_type: Mapped[str | None] = mapped_column(mysql.VARCHAR(50))
    reference_id: Mapped[int | None] = mapped_column(mysql.BIGINT(unsigned=True))
    is_read: Mapped[bool] = mapped_column(mysql.BOOLEAN, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        mysql.TIMESTAMP,
        nullable=False,
        server_default=func.now(),
    )

    user: Mapped["User"] = relationship(back_populates="notifications")


Index("idx_notifications_user_read", Notification.user_id, Notification.is_read)

