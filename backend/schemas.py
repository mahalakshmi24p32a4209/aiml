from pydantic import BaseModel, field_validator
from typing import Optional, List
from uuid import UUID
from datetime import datetime
import re


class ResourceCreate(BaseModel):
    """Schema for creating a new resource."""

    title: str
    subject: Optional[str] = ""
    unit: Optional[str] = ""
    tags: List[str] = []
    description: Optional[str] = None
    drive_url: str
    target_type: str = "all"  # all, class
    class_ids: List[UUID] = []  # Required if target_type='class'
    # Legacy support for backward compatibility
    share_to_all: Optional[bool] = None

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Title cannot be empty")
        return v.strip()

    @field_validator("target_type")
    @classmethod
    def validate_target_type(cls, v: str) -> str:
        if v not in ["all", "class"]:
            raise ValueError("target_type must be 'all' or 'class'")
        return v

    @field_validator("drive_url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        url_pattern = re.compile(
            r"^https?://"
            r"(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,6}\.?|"
            r"localhost|"
            r"\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})"
            r"(?::\d+)?"
            r"(?:/?|[/?]\S+)$",
            re.IGNORECASE,
        )
        if not url_pattern.match(v):
            raise ValueError("drive_url must be a valid URL")
        return v

    @field_validator("tags", mode="before")
    @classmethod
    def clean_tags(cls, v: List[str]) -> List[str]:
        return [tag.strip() for tag in v if tag.strip()]


class ResourceUpdate(BaseModel):
    """Schema for partial update of a resource."""

    title: Optional[str] = None
    subject: Optional[str] = None
    unit: Optional[str] = None
    tags: Optional[List[str]] = None
    description: Optional[str] = None
    drive_url: Optional[str] = None
    target_type: Optional[str] = None
    class_ids: Optional[List[UUID]] = None

    @field_validator("target_type")
    @classmethod
    def validate_target_type(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ["all", "class"]:
            raise ValueError("target_type must be 'all' or 'class'")
        return v


class ResourceOut(BaseModel):
    """Schema for resource response serialization."""

    id: UUID
    title: str
    subject: Optional[str] = None
    unit: Optional[str] = None
    tags: Optional[List[str]] = []
    description: Optional[str] = None
    drive_url: str
    uploaded_by: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ResourceListResponse(BaseModel):
    """Paginated list response."""

    items: List[ResourceOut]
    total: int
    skip: int
    limit: int


class UserCreate(BaseModel):
    """Schema for creating a user."""

    id: str  # Firebase UID
    name: Optional[str] = None
    email: str
    role: Optional[str] = "student"
    class_name: Optional[str] = None


class UserUpdate(BaseModel):
    """Schema for updating user details/role."""

    name: Optional[str] = None
    role: Optional[str] = None
    class_name: Optional[str] = None
    photo_url: Optional[str] = None
    phone_number: Optional[str] = None


class UserStatusUpdate(BaseModel):
    """Schema for updating user status."""
    is_active: bool


from typing import Optional, List, Dict, Any


class UserOut(BaseModel):
    """Schema for user responses."""

    id: str
    name: Optional[str]
    email: str
    role: str
    class_name: Optional[str]
    photo_url: Optional[str] = None
    phone_number: Optional[str] = None
    is_active: bool = True
    created_at: datetime
    updated_at: datetime
    stats: Optional[Dict[str, Any]] = None

    model_config = {"from_attributes": True}


class UserActivityOut(BaseModel):
    """Schema for user activities."""

    id: UUID
    user_id: str
    action: str
    created_at: datetime

    model_config = {"from_attributes": True}


class UserListResponse(BaseModel):
    """Paginated list response for users."""

    items: List[UserOut]
    total: int


class AnnouncementCreate(BaseModel):
    """Schema for creating an announcement."""

    title: str
    body: Optional[str] = ""
    description: Optional[str] = None
    priority: Optional[str] = "info"  # high, medium, info
    target_type: str = "all"  # all, class
    class_ids: List[UUID] = []  # Required if target_type='class'
    # Legacy support for backward compatibility
    share_to_all: Optional[bool] = None

    @field_validator("target_type")
    @classmethod
    def validate_target_type(cls, v: str) -> str:
        if v not in ["all", "class"]:
            raise ValueError("target_type must be 'all' or 'class'")
        return v

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ["high", "medium", "info"]:
            raise ValueError("priority must be 'high', 'medium', or 'info'")
        return v


class AnnouncementUpdate(BaseModel):
    """Schema for updating an announcement."""

    title: Optional[str] = None
    body: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    target_type: Optional[str] = None
    class_ids: Optional[List[UUID]] = None

    @field_validator("target_type")
    @classmethod
    def validate_target_type(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ["all", "class"]:
            raise ValueError("target_type must be 'all' or 'class'")
        return v

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ["high", "medium", "info"]:
            raise ValueError("priority must be 'high', 'medium', or 'info'")
        return v


class AnnouncementOut(BaseModel):
    """Schema for announcement responses."""

    id: UUID
    title: str
    body: Optional[str] = None
    description: Optional[str] = None
    author: str
    priority: str
    created_by: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AnnouncementListResponse(BaseModel):
    """Paginated list response for announcements."""

    items: List[AnnouncementOut]
    total: int
    skip: int
    limit: int


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    venue: str
    event_date: datetime


class EventOut(BaseModel):
    id: UUID
    title: str
    description: Optional[str] = None
    venue: str
    event_date: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class EventListResponse(BaseModel):
    items: List[EventOut]
    total: int
    skip: int
    limit: int


class TimetableCreate(BaseModel):
    subject: str
    faculty_name: str
    day_of_week: str
    time_slot: str
    class_name: Optional[str] = None


class TimetableOut(BaseModel):
    id: UUID
    subject: str
    faculty_name: str
    day_of_week: str
    time_slot: str
    class_name: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TimetableListResponse(BaseModel):
    items: List[TimetableOut]
    total: int
    skip: int
    limit: int


# Search Schemas
from typing import Literal, Union

class SearchResultItem(BaseModel):
    id: str
    type: Literal["resource", "announcement", "event", "timetable"]
    score: float
    title: str
    data: Union[ResourceOut, AnnouncementOut, EventOut, TimetableOut]

    model_config = {"from_attributes": True}


class SearchListResponse(BaseModel):
    items: List[SearchResultItem]
    total: int
    page: int
    limit: int
    has_more: bool


# Class Management System Schemas
class ClassCreate(BaseModel):
    class_name: str
    description: Optional[str] = None

    @field_validator("class_name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Class Name cannot be empty")
        return v.strip()


class ClassUpdate(BaseModel):
    class_name: Optional[str] = None
    description: Optional[str] = None


class ClassOut(BaseModel):
    id: UUID
    class_name: str
    description: Optional[str]
    created_by: str
    created_at: datetime
    member_count: Optional[int] = 0

    model_config = {"from_attributes": True}


class ClassListResponse(BaseModel):
    items: List[ClassOut]
    total: int


class ClassMemberCreate(BaseModel):
    email: str
    role_in_class: str  # student, faculty


class ClassMemberOut(BaseModel):
    id: UUID
    class_id: UUID
    user_id: Optional[str] = None
    role_in_class: str
    name: Optional[str] = None
    email: Optional[str] = None

    model_config = {"from_attributes": True}


class ClassMemberResponse(BaseModel):
    items: List[ClassMemberOut]
    total: int


