"""
Notification triggers for various AIML Connect events
Integrates push notifications with existing features
"""

from sqlalchemy.orm import Session
from services.push_notification_service import PushNotificationService
import logging

logger = logging.getLogger(__name__)

push_service = PushNotificationService()


class NotificationTriggers:
    """Centralized notification triggers for application events"""

    @staticmethod
    def on_resource_uploaded(
        db: Session,
        resource_id: str,
        resource_title: str,
        resource_subject: str,
        resource_unit: str,
        target_type: str = "all",
        class_ids: list = None,
    ) -> int:
        """Send notification when a new resource is uploaded"""
        title = f"📚 New {resource_subject} Resource"
        body = f"{resource_title} (Unit {resource_unit})"
        action_url = f"/resources/{resource_id}"

        try:
            if target_type == "class" and class_ids:
                # Notify only members of targeted classes
                total_sent = 0
                for class_id in class_ids:
                    sent = push_service.notify_class_members(
                        db=db,
                        class_id=str(class_id),
                        title=title,
                        body=body,
                        action_url=action_url,
                        tag="resource-uploaded",
                    )
                    total_sent += sent
                return total_sent
            else:
                # Notify all users (target_type='all')
                return push_service.notify_all_users(
                    db=db,
                    title=title,
                    body=body,
                    action_url=action_url,
                    tag="resource-uploaded",
                )
        except Exception as e:
            logger.error(f"[TRIGGERS] Error sending resource notification: {str(e)}")
            return 0

    @staticmethod
    def on_announcement_posted(
        db: Session,
        announcement_id: str,
        announcement_title: str,
        announcement_priority: str,
        target_type: str = "all",
        class_ids: list = None,
    ) -> int:
        """Send notification when a new announcement is posted"""
        priority_emoji = {
            "high": "🔴",
            "medium": "🟡",
            "info": "ℹ️",
        }.get(announcement_priority, "📢")

        title = f"{priority_emoji} {announcement_title}"
        body = f"New announcement: {announcement_priority.capitalize()} Priority"
        action_url = f"/announcements/{announcement_id}"

        try:
            if target_type == "class" and class_ids:
                # Notify only members of targeted classes
                total_sent = 0
                for class_id in class_ids:
                    sent = push_service.notify_class_members(
                        db=db,
                        class_id=str(class_id),
                        title=title,
                        body=body,
                        action_url=action_url,
                        tag="announcement-posted",
                    )
                    total_sent += sent
                return total_sent
            else:
                # Notify all users (target_type='all')
                return push_service.notify_all_users(
                    db=db,
                    title=title,
                    body=body,
                    action_url=action_url,
                    tag="announcement-posted",
                )
        except Exception as e:
            logger.error(f"[TRIGGERS] Error sending announcement notification: {str(e)}")
            return 0

    @staticmethod
    def on_user_added_to_class(
        db: Session,
        user_id: str,
        class_name: str,
        class_id: str,
    ) -> int:
        """Send notification when user is added to a class"""
        title = f"👥 Added to Class"
        body = f"You've been added to {class_name}"
        action_url = f"/classes/{class_id}"

        try:
            return push_service.notify_user(
                db=db,
                user_id=user_id,
                title=title,
                body=body,
                action_url=action_url,
                tag="class-membership",
            )
        except Exception as e:
            logger.error(f"[TRIGGERS] Error sending class membership notification: {str(e)}")
            return 0

    @staticmethod
    def on_event_created(
        db: Session,
        event_id: str,
        event_title: str,
        event_date: str,
        class_ids: list = None,
    ) -> int:
        """Send notification when a new event is created"""
        title = f"📅 New Event: {event_title}"
        body = f"Event scheduled for {event_date}"
        action_url = f"/events/{event_id}"

        try:
            if class_ids:
                # Notify only class members
                total_sent = 0
                for class_id in class_ids:
                    sent = push_service.notify_class_members(
                        db=db,
                        class_id=str(class_id),
                        title=title,
                        body=body,
                        action_url=action_url,
                        tag="event-created",
                    )
                    total_sent += sent
                return total_sent
            else:
                # Notify all users
                return push_service.notify_all_users(
                    db=db,
                    title=title,
                    body=body,
                    action_url=action_url,
                    tag="event-created",
                )
        except Exception as e:
            logger.error(f"[TRIGGERS] Error sending event notification: {str(e)}")
            return 0

    @staticmethod
    def on_placement_drive_posted(
        db: Session,
        drive_id: str,
        company_name: str,
        application_deadline: str,
    ) -> int:
        """Send notification when a placement drive is posted"""
        title = f"💼 Placement Opportunity"
        body = f"{company_name} - Deadline: {application_deadline}"
        action_url = f"/placements/{drive_id}"

        try:
            # Notify all students
            return push_service.notify_all_users(
                db=db,
                title=title,
                body=body,
                action_url=action_url,
                role_filter="student",
                tag="placement-drive",
            )
        except Exception as e:
            logger.error(f"[TRIGGERS] Error sending placement notification: {str(e)}")
            return 0
