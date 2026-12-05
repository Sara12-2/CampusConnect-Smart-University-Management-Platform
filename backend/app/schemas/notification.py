from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field


class NotificationCreate(BaseModel):
    # ✅ FIX: user_id now required (no default to admin)
    user_id: int = Field(..., description="Target user ID (required)")
    title: str = Field(..., min_length=1, max_length=255)
    message: str = Field(..., min_length=1)
    link: Optional[str] = None


class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    isRead: bool
    link: Optional[str] = None
    userId: int
    createdAt: datetime

    class Config:
        from_attributes = True