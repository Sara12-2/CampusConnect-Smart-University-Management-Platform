from typing import Optional, Literal
from datetime import datetime

from pydantic import BaseModel, Field


# ============================================================
# Status Literal — single source of truth
# ============================================================
ComplaintStatusLiteral = Literal[
    "submitted",
    "assigned",
    "in-progress",
    "resolved",
    "rejected", 
]


# ============================================================
# Base
# ============================================================
class ComplaintBase(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=10)
    category: Literal[
        "classroom", "lab", "electricity", "wifi", "furniture", "other",
    ]
    location: Optional[str] = Field(default=None, max_length=255)
    images: list[str] = []


# ============================================================
# Create
# ============================================================
class ComplaintCreate(ComplaintBase):
    pass


# ============================================================
# Update
# ============================================================
class ComplaintUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=5, max_length=200)
    description: Optional[str] = Field(default=None, min_length=10)
    category: Optional[
        Literal["classroom", "lab", "electricity", "wifi", "furniture", "other"]
    ] = None
    status: Optional[ComplaintStatusLiteral] = None
    location: Optional[str] = Field(default=None, max_length=255)
    images: Optional[list[str]] = None
    assignedTo: Optional[str] = None


# ============================================================
# Response
# ============================================================
class ComplaintResponse(ComplaintBase):
    id: int
    status: ComplaintStatusLiteral 
    priority: str # 👈 YEH ADD KAREIN (Frontend par badge ke liye zaroori hai)
    studentId: int
    studentName: str
    assignedTo: Optional[str] = None
    createdAt: datetime
    updatedAt: Optional[datetime] = None # 👈 Optional kar dein agar purani complaints mein null ho