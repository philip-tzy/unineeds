from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models import Notification, User
from app.utils.exceptions import forbidden, not_found


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notification_type: str | None = None,
    reference_type: str | None = None,
    reference_id: int | None = None,
) -> Notification:
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notification_type,
        reference_type=reference_type,
        reference_id=reference_id,
    )
    db.add(notification)
    return notification


def list_user_notifications(db: Session, user: User) -> list[Notification]:
    return list(
        db.query(Notification)
        .filter(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )


def mark_notification_as_read(
    db: Session,
    user: User,
    notification_id: int,
) -> Notification:
    notification = db.get(Notification, notification_id)

    if not notification:
        raise not_found("Notification not found", "NOTIFICATION_NOT_FOUND")

    if notification.user_id != user.id:
        raise forbidden(
            "User cannot access notification owned by another user",
            "NOTIFICATION_OWNERSHIP_FORBIDDEN",
        )

    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


def mark_all_notifications_as_read(db: Session, user: User) -> int:
    result = db.execute(
        update(Notification)
        .where(Notification.user_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    db.commit()
    return result.rowcount or 0

