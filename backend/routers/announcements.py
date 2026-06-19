from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
from database import get_db
import models
import schemas
from app.core.security import verify_firebase_token
from app.core.dependencies import get_current_user, require_faculty
from services.notification_triggers import NotificationTriggers

router = APIRouter(prefix="/announcements", tags=["announcements"])


@router.get("", response_model=schemas.AnnouncementListResponse)
def get_announcements(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    priority: Optional[str] = Query(None, description="Filter by priority: high, medium, info"),
    db: Session = Depends(get_db),
    # Any authenticated user can read announcements
    current_user: Dict[str, Any] = Depends(verify_firebase_token),
):
    """List all announcements with optional priority filter."""
    query = db.query(models.Announcement)

    if priority and priority in ["high", "medium", "info"]:
        query = query.filter(models.Announcement.priority == priority)

    total = query.count()
    items = query.order_by(models.Announcement.created_at.desc()).offset(skip).limit(limit).all()

    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/{id}", response_model=schemas.AnnouncementOut)
def get_announcement(
    id: str,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(verify_firebase_token),
):
    """Get a single announcement by ID."""
    announcement = db.query(models.Announcement).filter(models.Announcement.id == id).first()
    if not announcement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found")
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.get("uid"),
        action=f"Read Announcement: {announcement.title}"
    )
    db.add(activity)
    db.commit()
    
    return announcement


@router.post("", response_model=schemas.AnnouncementOut, status_code=status.HTTP_201_CREATED)
@require_faculty()
def create_announcement(
    announcement_in: schemas.AnnouncementCreate,
    db: Session = Depends(get_db),
    # Faculty and Admin only
    current_user: models.User = Depends(get_current_user),
):
    """Create a new announcement and map it to classes."""
    new_announcement = models.Announcement(
        title=announcement_in.title,
        body=announcement_in.body,
        description=announcement_in.description,
        priority=announcement_in.priority or "info",
        author=current_user.email,
        created_by=current_user.id,
    )
    db.add(new_announcement)
    db.commit()
    db.refresh(new_announcement)

    # Map to classes
    if announcement_in.share_to_all:
        classes = db.query(models.Class).all()
        class_ids = [c.id for c in classes]
    else:
        class_ids = announcement_in.class_ids

    for cid in class_ids:
        ac = models.AnnouncementClass(announcement_id=new_announcement.id, class_id=cid)
        db.add(ac)
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.id,
        action=f"Created Announcement: {new_announcement.title}"
    )
    db.add(activity)
    
    db.commit()
    db.refresh(new_announcement)
    
    # Send push notifications to subscribed users
    NotificationTriggers.on_announcement_posted(
        db=db,
        announcement_id=str(new_announcement.id),
        announcement_title=new_announcement.title,
        announcement_priority=new_announcement.priority,
        class_ids=class_ids
    )
    
    return new_announcement


@router.put("/{id}", response_model=schemas.AnnouncementOut)
@require_faculty()
def update_announcement(
    id: str,
    announcement_in: schemas.AnnouncementUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Update an announcement. Faculty can only edit their own; Admin can edit any."""
    announcement = db.query(models.Announcement).filter(models.Announcement.id == id).first()
    if not announcement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found")

    # Faculty can only update their own announcements
    is_admin = current_user.role == models.UserRole.admin
    if not is_admin and announcement.author != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own announcements",
        )

    update_data = announcement_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(announcement, field, value)

    db.commit()
    db.refresh(announcement)
    return announcement


@router.delete("/{id}", status_code=status.HTTP_200_OK)
@require_faculty()
def delete_announcement(
    id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Delete an announcement. Faculty can only delete their own; Admin can delete any."""
    announcement = db.query(models.Announcement).filter(models.Announcement.id == id).first()
    if not announcement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found")

    # Faculty can only delete their own announcements
    is_admin = current_user.role == models.UserRole.admin
    if not is_admin and announcement.author != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own announcements",
        )

    db.delete(announcement)
    db.commit()
    return {"message": "Announcement deleted successfully"}
