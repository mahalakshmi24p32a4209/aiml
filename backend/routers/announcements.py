from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
from database import get_db
import models
import schemas
from app.core.security import verify_firebase_token
from app.core.dependencies import get_current_user, require_faculty
from services.notification_triggers import NotificationTriggers
from services.visibility_service import VisibilityService

router = APIRouter(prefix="/announcements", tags=["announcements"])


@router.get("", response_model=schemas.AnnouncementListResponse)
def get_announcements(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    priority: Optional[str] = Query(None, description="Filter by priority: high, medium, info"),
    db: Session = Depends(get_db),
    # Any authenticated user can read announcements
    current_user: models.User = Depends(get_current_user),
):
    """List announcements with visibility filtering and optional priority filter."""
    # Start with visibility-filtered query
    query = VisibilityService.get_visible_announcements_query(db, current_user)

    if priority and priority in ["high", "medium", "info"]:
        query = query.filter(models.Announcement.priority == priority)

    total = query.count()
    items = query.order_by(models.Announcement.created_at.desc()).offset(skip).limit(limit).all()

    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/{id}", response_model=schemas.AnnouncementOut)
def get_announcement(
    id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Get a single announcement by ID (with visibility check)."""
    announcement = db.query(models.Announcement).filter(models.Announcement.id == id).first()
    if not announcement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Announcement not found")
    
    # Check visibility
    visible_query = VisibilityService.get_visible_announcements_query(db, current_user)
    visible_announcement = visible_query.filter(models.Announcement.id == id).first()
    if not visible_announcement:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this announcement"
        )
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.id,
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
    """Create a new announcement with audience targeting."""
    # Determine target_type (handle legacy share_to_all parameter)
    target_type = announcement_in.target_type
    if announcement_in.share_to_all is not None:
        target_type = "all" if announcement_in.share_to_all else "class"
    
    # Validate that if target_type is 'class', class_ids must not be empty
    if target_type == "class" and not announcement_in.class_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="class_ids must be provided when target_type is 'class'"
        )
    
    # Determine which classes to target
    if target_type == "all":
        # If targeting all, verify they have permission (admin can, faculty cannot)
        if current_user.role != models.UserRole.admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can send announcements to all classes"
            )
        class_ids = []
    else:
        # Targeting specific classes
        class_ids = announcement_in.class_ids
        
        # If faculty (not admin), verify they can only select their own classes
        if current_user.role != models.UserRole.admin:
            # Get faculty's classes
            faculty_classes = db.query(models.Class).filter(
                models.Class.faculty_name == current_user.name
            ).all()
            faculty_class_ids = {str(c.id) for c in faculty_classes}
            
            # Verify all requested class_ids are in faculty's classes
            for class_id in class_ids:
                if str(class_id) not in faculty_class_ids:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"You can only send announcements to your own classes"
                    )
    
    new_announcement = models.Announcement(
        title=announcement_in.title,
        body=announcement_in.body,
        description=announcement_in.description,
        priority=announcement_in.priority or "info",
        author=current_user.email,
        created_by=current_user.id,
        target_type=target_type,
    )
    db.add(new_announcement)
    db.commit()
    db.refresh(new_announcement)

    # Create AnnouncementTarget entries for specific classes (if target_type='class')
    if target_type == "class":
        for class_id in class_ids:
            target = models.AnnouncementTarget(
                announcement_id=new_announcement.id,
                class_id=class_id,
            )
            db.add(target)
    
    # Legacy: also create AnnouncementClass entries for backward compatibility
    for cid in (class_ids if target_type == "class" else []):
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
        target_type=target_type,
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

    # Handle target_type and class_ids updates
    if announcement_in.target_type is not None:
        # Validate target_type change
        if announcement_in.target_type == "class" and not announcement_in.class_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="class_ids must be provided when target_type is 'class'"
            )
        
        # Check permissions for target_type='all'
        if announcement_in.target_type == "all" and not is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can change target_type to 'all'"
            )
        
        announcement.target_type = announcement_in.target_type
    
    # Handle class_ids updates
    if announcement_in.class_ids is not None:
        # Verify permissions if faculty
        if not is_admin:
            faculty_classes = db.query(models.Class).filter(
                models.Class.faculty_name == current_user.name
            ).all()
            faculty_class_ids = {str(c.id) for c in faculty_classes}
            
            for class_id in announcement_in.class_ids:
                if str(class_id) not in faculty_class_ids:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"You can only update announcements to your own classes"
                    )
        
        # Delete existing targets
        db.query(models.AnnouncementTarget).filter(
            models.AnnouncementTarget.announcement_id == announcement.id
        ).delete()
        
        # Create new targets
        for class_id in announcement_in.class_ids:
            target = models.AnnouncementTarget(
                announcement_id=announcement.id,
                class_id=class_id,
            )
            db.add(target)
    
    # Apply other partial updates
    update_data = announcement_in.model_dump(exclude_unset=True, exclude={"target_type", "class_ids"})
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
