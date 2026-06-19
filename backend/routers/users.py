from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Dict, Any, List
from auth import verify_firebase_token, firebase_initialized
from firebase_admin import auth as firebase_auth
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from app.core.dependencies import get_current_user
import re
import datetime

router = APIRouter(prefix="/users", tags=["users"])

PHONE_REGEX = re.compile(r"^\+?[\d\s\-()]{7,20}$")

def get_user_stats(db: Session, user: models.User) -> Dict[str, Any]:
    stats = {}
    if user.role == models.UserRole.student:
        resources_viewed = db.query(models.UserActivity).filter(
            models.UserActivity.user_id == user.id,
            models.UserActivity.action.like("Viewed Resource:%")
        ).count()
        announcements_read = db.query(models.UserActivity).filter(
            models.UserActivity.user_id == user.id,
            models.UserActivity.action.like("Read Announcement:%")
        ).count()
        stats = {
            "resources_viewed": resources_viewed,
            "announcements_read": announcements_read
        }
    elif user.role == models.UserRole.faculty:
        resources_uploaded = db.query(models.Resource).filter(
            models.Resource.uploaded_by == user.email
        ).count()
        announcements_created = db.query(models.Announcement).filter(
            models.Announcement.author == user.email
        ).count()
        stats = {
            "resources_uploaded": resources_uploaded,
            "announcements_created": announcements_created
        }
    elif user.role == models.UserRole.admin:
        total_users = db.query(models.User).count()
        total_resources = db.query(models.Resource).count()
        total_announcements = db.query(models.Announcement).count()
        stats = {
            "total_users": total_users,
            "total_resources": total_resources,
            "total_announcements": total_announcements
        }
    return stats

@router.get("/me", response_model=schemas.UserOut)
def get_profile(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get the authenticated user's profile with stats."""
    user_data = schemas.UserOut.model_validate(current_user)
    user_data.stats = get_user_stats(db, current_user)
    return user_data

@router.put("/me", response_model=schemas.UserOut)
def update_profile(
    profile_data: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update user profile details and log activity."""
    if profile_data.name is not None:
        if not profile_data.name.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Name cannot be empty"
            )
        current_user.name = profile_data.name.strip()

    if profile_data.phone_number is not None:
        phone = profile_data.phone_number.strip()
        if phone:
            if not PHONE_REGEX.match(phone):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid phone number format"
                )
            current_user.phone_number = phone
        else:
            current_user.phone_number = None

    if profile_data.photo_url is not None:
        photo = profile_data.photo_url.strip()
        if photo:
            if not (photo.startswith("http://") or photo.startswith("https://")):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="photo_url must be a valid URL"
                )
            current_user.photo_url = photo
        else:
            current_user.photo_url = None

    current_user.updated_at = datetime.datetime.now(datetime.timezone.utc)
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.id,
        action="Updated Profile details"
    )
    db.add(activity)
    db.commit()
    db.refresh(current_user)
    
    user_data = schemas.UserOut.model_validate(current_user)
    user_data.stats = get_user_stats(db, current_user)
    return user_data

@router.get("/activity", response_model=List[schemas.UserActivityOut])
def get_user_activity(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Retrieve user's activity timeline, seeding default logs if empty."""
    activities = db.query(models.UserActivity).filter(
        models.UserActivity.user_id == current_user.id
    ).order_by(models.UserActivity.created_at.desc()).limit(10).all()
    
    if not activities:
        seed_actions = [
            "Account registered successfully",
            f"Logged in from {current_user.email}",
            "Viewed workspace dashboard",
            "Updated profile preferences"
        ]
        for action in reversed(seed_actions):
            act = models.UserActivity(
                user_id=current_user.id,
                action=action,
                created_at=datetime.datetime.now(datetime.timezone.utc)
            )
            db.add(act)
        db.commit()
        activities = db.query(models.UserActivity).filter(
            models.UserActivity.user_id == current_user.id
        ).order_by(models.UserActivity.created_at.desc()).limit(10).all()
        
    return activities

class RoleUpdateRequest(BaseModel):
    role: str

@router.put("/role")
async def update_user_role(
    request: RoleUpdateRequest,
    current_user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """
    Set custom user claims (role) on the Firebase Auth user account.
    """
    if not firebase_initialized:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase Admin SDK is not initialized on the backend. Cannot set custom claims."
        )

    role = request.role.lower()
    if role not in ["student", "faculty", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role. Supported roles: student, faculty, admin."
        )

    try:
        # Set custom claims in Firebase Auth using the user's UID
        firebase_auth.set_custom_user_claims(current_user["uid"], {"role": role})
        return {"message": f"Role updated to {role} successfully in Firebase."}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update Firebase custom claims: {str(e)}"
        )
