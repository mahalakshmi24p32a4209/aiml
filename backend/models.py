import enum
from sqlalchemy import Column, String, Text, DateTime, Integer, Boolean, Enum as SQLEnum, Index, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, ARRAY, TSVECTOR
from database import Base
from datetime import datetime, timezone
import uuid


class UserRole(str, enum.Enum):
    student = "student"
    faculty = "faculty"
    admin = "admin"


class Resource(Base):
    """SQLAlchemy ORM model for the resources table."""

    __tablename__ = "resources"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    title = Column(String(255), nullable=False, index=True)
    subject = Column(String(100), nullable=False, index=True)
    unit = Column(String(100), nullable=False)
    tags = Column(ARRAY(String), nullable=False, default=list)
    description = Column(Text, nullable=True)
    drive_url = Column(Text, nullable=False)
    uploaded_by = Column(String(255), nullable=False)  # Firebase UID or email
    target_type = Column(String(50), nullable=False, default="all")  # all, class
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    search_vector = Column(TSVECTOR, nullable=True)

    __table_args__ = (
        Index("idx_resources_search_vector", "search_vector", postgresql_using="gin"),
        Index("idx_resources_target_type", "target_type"),
    )


class User(Base):
    """SQLAlchemy ORM model for the users table."""

    __tablename__ = "users"

    id = Column(String(255), primary_key=True, index=True)  # Firebase UID
    name = Column(String(255), nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    role = Column(
        SQLEnum(UserRole, name="user_role"),
        nullable=False,
        default=UserRole.student,
    )  # student, faculty, admin
    class_name = Column(String(100), nullable=True)
    photo_url = Column(String(500), nullable=True)
    phone_number = Column(String(50), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    is_active = Column(
        Boolean,
        nullable=False,
        default=True,
    )


class Announcement(Base):
    """SQLAlchemy ORM model for the announcements table."""

    __tablename__ = "announcements"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    author = Column(String(255), nullable=False)  # Author email or name
    priority = Column(String(50), nullable=False, default="info")  # high, medium, info
    description = Column(Text, nullable=True)  # New class redesign field
    created_by = Column(String(255), ForeignKey("users.id", ondelete="CASCADE"), nullable=True)  # New class redesign field
    target_type = Column(String(50), nullable=False, default="all")  # all, class
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    search_vector = Column(TSVECTOR, nullable=True)

    __table_args__ = (
        Index("idx_announcements_search_vector", "search_vector", postgresql_using="gin"),
        Index("idx_announcements_target_type", "target_type"),
    )


class UserActivity(Base):
    """SQLAlchemy ORM model for user activities."""

    __tablename__ = "user_activities"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    user_id = Column(String(255), nullable=False, index=True)
    action = Column(String(255), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class Event(Base):
    """SQLAlchemy ORM model for the events table."""

    __tablename__ = "events"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    venue = Column(String(255), nullable=False)
    event_date = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    search_vector = Column(TSVECTOR, nullable=True)

    __table_args__ = (
        Index("idx_events_search_vector", "search_vector", postgresql_using="gin"),
    )


class Timetable(Base):
    """SQLAlchemy ORM model for the timetables table."""

    __tablename__ = "timetables"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    subject = Column(String(255), nullable=False)
    faculty_name = Column(String(255), nullable=False)
    day_of_week = Column(String(50), nullable=False)
    time_slot = Column(String(100), nullable=False)
    class_name = Column(String(100), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    search_vector = Column(TSVECTOR, nullable=True)

    __table_args__ = (
        Index("idx_timetables_search_vector", "search_vector", postgresql_using="gin"),
    )


class Class(Base):
    """SQLAlchemy ORM model for the classes table."""

    __tablename__ = "classes"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    class_name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_by = Column(String(255), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )


class ClassMember(Base):
    """SQLAlchemy ORM model for the class_members table."""

    __tablename__ = "class_members"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    class_id = Column(UUID(as_uuid=True), ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(255), ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    email = Column(String(255), nullable=False)
    role_in_class = Column(String(50), nullable=False)  # student, faculty


class ResourceClass(Base):
    """SQLAlchemy ORM model for resource sharing class mapping."""

    __tablename__ = "resource_classes"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    resource_id = Column(UUID(as_uuid=True), ForeignKey("resources.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(UUID(as_uuid=True), ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)


class AnnouncementClass(Base):
    """SQLAlchemy ORM model for announcement sharing class mapping."""

    __tablename__ = "announcement_classes"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    announcement_id = Column(UUID(as_uuid=True), ForeignKey("announcements.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(UUID(as_uuid=True), ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)


class PushSubscription(Base):
    """SQLAlchemy ORM model for browser push notification subscriptions."""

    __tablename__ = "push_subscriptions"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    user_id = Column(String(255), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    endpoint = Column(Text, nullable=False, unique=True)
    p256dh_key = Column(Text, nullable=False)
    auth_key = Column(Text, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class ResourceTarget(Base):
    """SQLAlchemy ORM model for resource targeting by class."""

    __tablename__ = "resource_targets"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    resource_id = Column(UUID(as_uuid=True), ForeignKey("resources.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(UUID(as_uuid=True), ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        Index("idx_resource_targets_resource", "resource_id"),
        Index("idx_resource_targets_class", "class_id"),
    )


class AnnouncementTarget(Base):
    """SQLAlchemy ORM model for announcement targeting by class."""

    __tablename__ = "announcement_targets"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    announcement_id = Column(UUID(as_uuid=True), ForeignKey("announcements.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(UUID(as_uuid=True), ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        Index("idx_announcement_targets_announcement", "announcement_id"),
        Index("idx_announcement_targets_class", "class_id"),
    )

