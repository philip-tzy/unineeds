from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import User
from app.schemas.notification import NotificationResponse
from app.services.notification_service import (
    list_user_notifications,
    mark_all_notifications_as_read,
    mark_notification_as_read,
)
from app.utils.response import success_response

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("")
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    notifications = list_user_notifications(db, current_user)
    return success_response(
        message="Notifications retrieved successfully",
        data={
            "items": [
                NotificationResponse.model_validate(notification)
                for notification in notifications
            ],
        },
    )


@router.patch("/read-all")
def read_all_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    updated_count = mark_all_notifications_as_read(db, current_user)
    return success_response(
        message="All notifications marked as read",
        data={"updated_count": updated_count},
    )


@router.patch("/{notification_id}/read")
def read_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    notification = mark_notification_as_read(db, current_user, notification_id)
    return success_response(
        message="Notification marked as read",
        data={"notification": NotificationResponse.model_validate(notification)},
    )
