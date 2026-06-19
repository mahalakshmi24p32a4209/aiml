from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
from database import get_db
import models
import schemas
from app.core.security import firebase_initialized
from app.core.dependencies import get_current_user, require_admin
from firebase_admin import auth as firebase_auth

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=schemas.UserListResponse)
@require_admin()
def list_all_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    role: Optional[str] = Query(None, description="Filter by role: student, faculty, admin"),
    db: Session = Depends(get_db),
    # Admin only (validated by @require_admin())
    current_user: models.User = Depends(get_current_user),
):
    """List all users in the system. Admin only."""
    query = db.query(models.User)

    if role and role in ["student", "faculty", "admin"]:
        query = query.filter(models.User.role == role)

    total = query.count()
    items = query.order_by(models.User.created_at.desc()).offset(skip).limit(limit).all()

    return {"items": items, "total": total}


@router.get("/users/{user_id}", response_model=schemas.UserOut)
@require_admin()
def get_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Get a specific user by Firebase UID. Admin only."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.put("/users/{user_id}/role", response_model=schemas.UserOut)
@require_admin()
def update_user_role(
    user_id: str,
    role_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Update a user's role. Admin only.
    Updates both the PostgreSQL users table and Firebase custom claims.
    """
    if not role_update.role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="role field is required"
        )

    new_role_str = role_update.role.lower()
    if new_role_str not in ["student", "faculty", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role. Supported roles: student, faculty, admin",
        )

    # Convert string to UserRole Enum
    try:
        new_role = models.UserRole(new_role_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role enum value"
        )

    # Update in DB
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    user.role = new_role
    db.commit()
    db.refresh(user)

    # Sync role to Firebase custom claims
    if firebase_initialized:
        try:
            firebase_auth.set_custom_user_claims(user_id, {"role": new_role_str})
        except Exception as e:
            print(f"Warning: Failed to update Firebase custom claims for {user_id}: {e}")

    return user


@router.delete("/users/{user_id}", status_code=status.HTTP_200_OK)
@require_admin()
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Delete a user from the system. Admin only."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Prevent self-deletion
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own account",
        )

    db.delete(user)
    db.commit()
    return {"message": f"User {user.email} deleted successfully"}


@router.get("/stats")
@require_admin()
def get_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Get system statistics. Admin only."""
    total_users = db.query(models.User).count()
    total_resources = db.query(models.Resource).count()
    total_announcements = db.query(models.Announcement).count()
    total_events = db.query(models.Event).count()
    students = db.query(models.User).filter(models.User.role == "student").count()
    faculty = db.query(models.User).filter(models.User.role == "faculty").count()
    admins = db.query(models.User).filter(models.User.role == "admin").count()

    return {
        "total_users": total_users,
        "total_resources": total_resources,
        "total_announcements": total_announcements,
        "total_events": total_events,
        "role_breakdown": {
            "students": students,
            "faculty": faculty,
            "admins": admins,
        },
    }


@router.put("/users/{user_id}/status", response_model=schemas.UserOut)
@require_admin()
def update_user_status(
    user_id: str,
    status_update: schemas.UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Enable or disable a user. Admin only.
    Updates PostgreSQL and Firebase Auth status.
    """
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if user_id == current_user.id and not status_update.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot disable your own account",
        )

    user.is_active = status_update.is_active
    db.commit()
    db.refresh(user)

    if firebase_initialized:
        try:
            # Disable user in Firebase
            firebase_auth.update_user(user_id, disabled=not status_update.is_active)
        except Exception as e:
            print(f"Warning: Failed to update Firebase disabled status for {user_id}: {e}")

    return user


@router.get("/analytics")
@require_admin()
def get_analytics(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Get sample analytics data for charts. Admin only."""
    # Since there might not be enough real historical data, we generate some mock data 
    # to show the charts properly in the admin dashboard, as requested.
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    
    # Mock some data trends
    resource_uploads = [{"name": m, "value": (i * 5) + 12} for i, m in enumerate(months)]
    announcements_data = [{"name": m, "value": (i * 2) + 5} for i, m in enumerate(months)]
    user_growth = [{"name": m, "value": (i * 15) + 100} for i, m in enumerate(months)]
    active_users = [{"name": m, "value": (i * 12) + 80} for i, m in enumerate(months)]

    return {
        "resource_uploads": resource_uploads,
        "announcements": announcements_data,
        "user_growth": user_growth,
        "active_users": active_users,
    }


@router.get("/resources", response_model=schemas.ResourceListResponse)
@require_admin()
def list_all_resources(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """List all resources for admin moderation."""
    query = db.query(models.Resource)
    total = query.count()
    items = query.order_by(models.Resource.created_at.desc()).offset(skip).limit(limit).all()
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/announcements", response_model=schemas.AnnouncementListResponse)
@require_admin()
def list_all_announcements(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """List all announcements for admin moderation."""
    query = db.query(models.Announcement)
    total = query.count()
    items = query.order_by(models.Announcement.created_at.desc()).offset(skip).limit(limit).all()
    return {"items": items, "total": total, "skip": skip, "limit": limit}
