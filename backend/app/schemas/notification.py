from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str | None
    reference_type: str | None
    reference_id: int | None
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

