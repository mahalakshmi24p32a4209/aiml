"""
Visibility filtering service for Resources and Announcements
Handles role-based visibility logic for content access
"""

from sqlalchemy.orm import Session
from uuid import UUID
import models


class VisibilityService:
    """Service for handling visibility filtering based on user roles and class membership"""

    @staticmethod
    def get_visible_resources_query(db: Session, user: models.User):
        """
        Get a query filtered to show only visible resources for the user.
        
        Visibility rules:
        - Admin: can see all resources
        - Faculty: can see resources with target_type='all' OR resources in classes they teach
        - Student: can see resources with target_type='all' OR resources in classes they're members of
        """
        query = db.query(models.Resource)

        # Admins can see everything
        if user.role == models.UserRole.admin:
            return query

        # For non-admins, filter by visibility
        if user.role == models.UserRole.faculty:
            # Faculty see:
            # 1. All resources with target_type='all'
            # 2. Resources targeted to their classes
            faculty_classes = db.query(models.Class).filter(
                models.Class.faculty_name == user.name
            ).all()
            faculty_class_ids = [c.id for c in faculty_classes]

            from sqlalchemy import or_
            query = query.filter(
                or_(
                    models.Resource.target_type == 'all',
                    models.Resource.id.in_(
                        db.query(models.ResourceTarget.resource_id).filter(
                            models.ResourceTarget.class_id.in_(faculty_class_ids)
                        )
                    )
                )
            )
        elif user.role == models.UserRole.student:
            # Students see:
            # 1. All resources with target_type='all'
            # 2. Resources targeted to their classes
            student_classes = db.query(models.ClassMember).filter(
                models.ClassMember.user_id == user.id
            ).with_entities(models.ClassMember.class_id).all()
            student_class_ids = [c.class_id for c in student_classes]

            from sqlalchemy import or_
            query = query.filter(
                or_(
                    models.Resource.target_type == 'all',
                    models.Resource.id.in_(
                        db.query(models.ResourceTarget.resource_id).filter(
                            models.ResourceTarget.class_id.in_(student_class_ids)
                        )
                    )
                )
            )

        return query

    @staticmethod
    def get_visible_announcements_query(db: Session, user: models.User):
        """
        Get a query filtered to show only visible announcements for the user.
        
        Visibility rules:
        - Admin: can see all announcements
        - Faculty: can see announcements with target_type='all' OR announcements in classes they teach
        - Student: can see announcements with target_type='all' OR announcements in classes they're members of
        """
        query = db.query(models.Announcement)

        # Admins can see everything
        if user.role == models.UserRole.admin:
            return query

        # For non-admins, filter by visibility
        if user.role == models.UserRole.faculty:
            # Faculty see:
            # 1. All announcements with target_type='all'
            # 2. Announcements targeted to their classes
            faculty_classes = db.query(models.Class).filter(
                models.Class.faculty_name == user.name
            ).all()
            faculty_class_ids = [c.id for c in faculty_classes]

            from sqlalchemy import or_
            query = query.filter(
                or_(
                    models.Announcement.target_type == 'all',
                    models.Announcement.id.in_(
                        db.query(models.AnnouncementTarget.announcement_id).filter(
                            models.AnnouncementTarget.class_id.in_(faculty_class_ids)
                        )
                    )
                )
            )
        elif user.role == models.UserRole.student:
            # Students see:
            # 1. All announcements with target_type='all'
            # 2. Announcements targeted to their classes
            student_classes = db.query(models.ClassMember).filter(
                models.ClassMember.user_id == user.id
            ).with_entities(models.ClassMember.class_id).all()
            student_class_ids = [c.class_id for c in student_classes]

            from sqlalchemy import or_
            query = query.filter(
                or_(
                    models.Announcement.target_type == 'all',
                    models.Announcement.id.in_(
                        db.query(models.AnnouncementTarget.announcement_id).filter(
                            models.AnnouncementTarget.class_id.in_(student_class_ids)
                        )
                    )
                )
            )

        return query

    @staticmethod
    def get_resource_targets(db: Session, resource_id: UUID) -> list:
        """Get list of class IDs that a resource is targeted to."""
        targets = db.query(models.ResourceTarget).filter(
            models.ResourceTarget.resource_id == resource_id
        ).all()
        return [target.class_id for target in targets]

    @staticmethod
    def get_announcement_targets(db: Session, announcement_id: UUID) -> list:
        """Get list of class IDs that an announcement is targeted to."""
        targets = db.query(models.AnnouncementTarget).filter(
            models.AnnouncementTarget.announcement_id == announcement_id
        ).all()
        return [target.class_id for target in targets]
