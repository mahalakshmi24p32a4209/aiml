"""
Push Notification API endpoints
Manages push subscriptions and sends notifications
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from app.core.security import verify_firebase_token
from typing import Optional, Dict, Any
from pydantic import BaseModel
from models import PushSubscription, User
from services.push_notification_service import PushNotificationService
import logging

logger = logging.getLogger(__name__)

router = APIRouter(tags=["notifications"])
push_service = PushNotificationService()


class PushSubscriptionRequest(BaseModel):
    """Push subscription request payload"""

    endpoint: str
    p256dh_key: str
    auth_key: str


class NotificationRequest(BaseModel):
    """Notification send request"""

    title: str
    body: str
    action_url: Optional[str] = None


class BroadcastNotificationRequest(BaseModel):
    """Broadcast notification request"""

    title: str
    body: str
    action_url: Optional[str] = None
    role_filter: Optional[str] = None


class PushSubscriptionResponse(BaseModel):
    """Push subscription response"""

    id: str
    endpoint: str
    is_active: bool
    created_at: str


@router.get("/notifications/vapid-public-key")
async def get_vapid_public_key():
    """
    Get VAPID public key for frontend Service Worker registration.
    Public endpoint - no authentication needed.
    """
    public_key = push_service.get_vapid_public_key()
    if not public_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Push notifications not configured",
        )
    return {"vapid_public_key": public_key}


@router.post("/notifications/subscribe")
async def subscribe_to_push(
    request: PushSubscriptionRequest,
    user_info: Dict[str, Any] = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    """
    Subscribe to push notifications.
    Stores push subscription details for the authenticated user.
    """
    user_id = user_info.get("uid")

    try:
        # Check if subscription already exists for this endpoint
        existing = (
            db.query(PushSubscription)
            .filter(PushSubscription.endpoint == request.endpoint)
            .first()
        )

        if existing:
            # Update existing subscription
            existing.p256dh_key = request.p256dh_key
            existing.auth_key = request.auth_key
            existing.is_active = True
            db.add(existing)
            logger.info(f"[PUSH] Updated subscription for user {user_id}")
        else:
            # Create new subscription
            subscription = PushSubscription(
                user_id=user_id,
                endpoint=request.endpoint,
                p256dh_key=request.p256dh_key,
                auth_key=request.auth_key,
                is_active=True,
            )
            db.add(subscription)
            logger.info(f"[PUSH] New subscription created for user {user_id}")

        db.commit()

        return {
            "status": "subscribed",
            "message": "Push notification subscription successful",
        }

    except Exception as e:
        db.rollback()
        logger.error(f"[PUSH] Subscription error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to subscribe to notifications",
        )


@router.post("/notifications/unsubscribe")
async def unsubscribe_from_push(
    request: PushSubscriptionRequest,
    user_info: Dict[str, Any] = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    """
    Unsubscribe from push notifications.
    Marks subscription as inactive and removes it from sending.
    """
    user_id = user_info.get("uid")

    try:
        subscription = (
            db.query(PushSubscription)
            .filter(
                PushSubscription.endpoint == request.endpoint,
                PushSubscription.user_id == user_id,
            )
            .first()
        )

        if not subscription:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subscription not found",
            )

        db.delete(subscription)
        db.commit()
        logger.info(f"[PUSH] Unsubscribed user {user_id}")

        return {"status": "unsubscribed", "message": "Successfully unsubscribed"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"[PUSH] Unsubscribe error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to unsubscribe",
        )


@router.get("/notifications/subscriptions")
async def get_user_subscriptions(
    user_info: Dict[str, Any] = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    """
    Get all push subscriptions for the authenticated user.
    """
    user_id = user_info.get("uid")

    try:
        subscriptions = (
            db.query(PushSubscription)
            .filter(PushSubscription.user_id == user_id)
            .all()
        )

        return {
            "count": len(subscriptions),
            "subscriptions": [
                {
                    "id": str(sub.id),
                    "endpoint": sub.endpoint[:50] + "...",  # Truncate for security
                    "is_active": sub.is_active,
                    "created_at": sub.created_at.isoformat(),
                }
                for sub in subscriptions
            ],
        }

    except Exception as e:
        logger.error(f"[PUSH] Error fetching subscriptions: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch subscriptions",
        )


@router.post("/notifications/send-test")
async def send_test_notification(
    user_info: Dict[str, Any] = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    """
    Send a test push notification to the authenticated user.
    Useful for verifying notification setup.
    """
    user_id = user_info.get("uid")
    user_email = user_info.get("email", "user")

    try:
        sent = push_service.notify_user(
            db=db,
            user_id=user_id,
            title="🎉 Test Notification",
            body=f"Hello {user_email}! Push notifications are working correctly.",
            action_url="/dashboard",
            tag="test-notification",
        )

        if sent == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No active subscriptions found. Enable notifications in your browser.",
            )

        return {
            "status": "sent",
            "message": f"Test notification sent to {sent} device(s)",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[PUSH] Test notification error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send test notification",
        )


@router.post("/notifications/send-user")
async def send_user_notification(
    request: NotificationRequest,
    user_info: Dict[str, Any] = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    """
    Send a notification to a specific user (admin only).
    """
    sender_id = user_info.get("uid")

    # Check if sender is admin
    sender = db.query(User).filter(User.id == sender_id).first()
    if not sender or sender.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can send notifications",
        )

    try:
        # In a real implementation, you'd get target_user_id from the request
        # For now, this is a placeholder
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="This endpoint requires target user specification",
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[PUSH] User notification error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send notification",
        )


@router.post("/notifications/cleanup")
async def cleanup_subscriptions(
    user_info: Dict[str, Any] = Depends(verify_firebase_token),
    db: Session = Depends(get_db),
):
    """
    Clean up inactive/expired subscriptions (admin only).
    """
    sender_id = user_info.get("uid")

    # Check if sender is admin
    sender = db.query(User).filter(User.id == sender_id).first()
    if not sender or sender.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can cleanup subscriptions",
        )

    try:
        deleted_count = push_service.cleanup_inactive_subscriptions(db)
        return {
            "status": "cleaned",
            "deleted_subscriptions": deleted_count,
        }

    except Exception as e:
        logger.error(f"[PUSH] Cleanup error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to cleanup subscriptions",
        )
