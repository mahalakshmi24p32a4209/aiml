"""
Push Notification Service for Web Push Protocol (VAPID)
Handles sending browser push notifications to subscribed users
"""

from pywebpush import webpush, WebPushException
import json
import os
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from models import PushSubscription, User, ClassMember, Class
import logging

logger = logging.getLogger(__name__)


class PushNotificationService:
    """Service for managing and sending push notifications via Web Push Protocol"""

    def __init__(self):
        """Initialize with VAPID keys from environment variables"""
        self.vapid_public_key = os.getenv("VAPID_PUBLIC_KEY")
        self.vapid_private_key = os.getenv("VAPID_PRIVATE_KEY")
        self.vapid_claims = {
            "sub": os.getenv("VAPID_SUBJECT", "mailto:notifications@aiml-connect.edu")
        }

        if not self.vapid_private_key or not self.vapid_public_key:
            logger.warning(
                "[PUSH] VAPID keys not configured. "
                "Generate them with: python -m pywebpush --generate-key"
            )

    def send_push_notification(
        self,
        subscription: PushSubscription,
        title: str,
        body: str,
        icon: str = "/icon-192x192.png",
        badge: str = "/badge-72x72.png",
        tag: str = "notification",
        data: Optional[Dict[str, Any]] = None,
        action_url: Optional[str] = None,
    ) -> bool:
        """
        Send a single push notification to a subscribed user

        Args:
            subscription: PushSubscription object containing endpoint and keys
            title: Notification title
            body: Notification body/message
            icon: Icon URL
            badge: Badge icon URL
            tag: Notification tag for grouping
            data: Additional data to send
            action_url: URL to open on notification click

        Returns:
            True if successful, False otherwise
        """
        if not subscription.is_active or not self.vapid_private_key:
            return False

        try:
            payload = {
                "title": title,
                "body": body,
                "icon": icon,
                "badge": badge,
                "tag": tag,
                "data": data or {},
            }

            if action_url:
                payload["data"]["action_url"] = action_url

            # Send via Web Push Protocol
            webpush(
                subscription_info={
                    "endpoint": subscription.endpoint,
                    "keys": {
                        "p256dh": subscription.p256dh_key,
                        "auth": subscription.auth_key,
                    },
                },
                data=json.dumps(payload),
                vapid_private_key=self.vapid_private_key,
                vapid_claims=self.vapid_claims,
                timeout=10,
            )

            logger.info(
                f"[PUSH] Notification sent to user: {subscription.user_id} | {title}"
            )
            return True

        except WebPushException as e:
            # Handle subscription expiration or invalid endpoints
            if e.response.status_code == 410:
                logger.warning(
                    f"[PUSH] Subscription expired for user {subscription.user_id}. Marking inactive."
                )
                # Mark subscription as inactive in calling code
                return False
            elif e.response.status_code == 401:
                logger.error("[PUSH] Invalid VAPID credentials")
                return False
            else:
                logger.error(f"[PUSH] WebPush error: {e}")
                return False

        except Exception as e:
            logger.error(f"[PUSH] Failed to send notification: {str(e)}")
            return False

    def notify_user(
        self,
        db: Session,
        user_id: str,
        title: str,
        body: str,
        action_url: Optional[str] = None,
        tag: str = "notification",
    ) -> int:
        """
        Send push notification to a specific user

        Args:
            db: Database session
            user_id: Firebase UID of recipient
            title: Notification title
            body: Notification body
            action_url: URL to open on click
            tag: Notification tag

        Returns:
            Number of successfully sent notifications
        """
        subscriptions = (
            db.query(PushSubscription)
            .filter(
                PushSubscription.user_id == user_id,
                PushSubscription.is_active == True,
            )
            .all()
        )

        sent_count = 0
        for subscription in subscriptions:
            if self.send_push_notification(
                subscription=subscription,
                title=title,
                body=body,
                tag=tag,
                action_url=action_url,
            ):
                sent_count += 1
            else:
                # Mark as inactive if send failed
                subscription.is_active = False
                db.add(subscription)

        if sent_count < len(subscriptions):
            db.commit()

        return sent_count

    def notify_class_members(
        self,
        db: Session,
        class_id: str,
        title: str,
        body: str,
        action_url: Optional[str] = None,
        exclude_user_id: Optional[str] = None,
        tag: str = "notification",
    ) -> int:
        """
        Send push notification to all members of a class

        Args:
            db: Database session
            class_id: UUID of the class
            title: Notification title
            body: Notification body
            action_url: URL to open on click
            exclude_user_id: User ID to exclude (e.g., the one who triggered the notification)
            tag: Notification tag

        Returns:
            Number of successfully sent notifications
        """
        # Get all class members
        class_members = (
            db.query(ClassMember).filter(ClassMember.class_id == class_id).all()
        )

        sent_count = 0
        for member in class_members:
            if member.user_id and (not exclude_user_id or member.user_id != exclude_user_id):
                sent_count += self.notify_user(
                    db=db,
                    user_id=member.user_id,
                    title=title,
                    body=body,
                    action_url=action_url,
                    tag=tag,
                )

        return sent_count

    def notify_all_users(
        self,
        db: Session,
        title: str,
        body: str,
        action_url: Optional[str] = None,
        role_filter: Optional[str] = None,
        tag: str = "notification",
    ) -> int:
        """
        Send push notification to all users (or filtered by role)

        Args:
            db: Database session
            title: Notification title
            body: Notification body
            action_url: URL to open on click
            role_filter: Optional role to filter (e.g., 'admin', 'faculty', 'student')
            tag: Notification tag

        Returns:
            Number of successfully sent notifications
        """
        query = db.query(PushSubscription).filter(
            PushSubscription.is_active == True
        )

        if role_filter:
            # Filter by user role
            query = query.join(User).filter(User.role == role_filter)

        subscriptions = query.all()

        sent_count = 0
        for subscription in subscriptions:
            if self.send_push_notification(
                subscription=subscription,
                title=title,
                body=body,
                tag=tag,
                action_url=action_url,
            ):
                sent_count += 1
            else:
                subscription.is_active = False
                db.add(subscription)

        if sent_count < len(subscriptions):
            db.commit()

        return sent_count

    def cleanup_inactive_subscriptions(self, db: Session) -> int:
        """
        Remove subscriptions marked as inactive (expired endpoints, etc.)

        Args:
            db: Database session

        Returns:
            Number of subscriptions deleted
        """
        inactive = db.query(PushSubscription).filter(
            PushSubscription.is_active == False
        ).all()

        count = len(inactive)
        for sub in inactive:
            db.delete(sub)

        if count > 0:
            db.commit()
            logger.info(f"[PUSH] Cleaned up {count} inactive subscriptions")

        return count

    def get_vapid_public_key(self) -> Optional[str]:
        """Get VAPID public key for frontend registration.
        
        Returns the base64-encoded raw public key bytes (no PEM headers).
        """
        return self.vapid_public_key
