from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from uuid import UUID
from typing import Optional, List, Any, Dict
from database import get_db
import models
import schemas
from app.core.security import verify_firebase_token
from app.core.dependencies import get_current_user, require_faculty
from services.notification_triggers import NotificationTriggers

router = APIRouter(prefix="/resources", tags=["resources"])


@router.get("", response_model=schemas.ResourceListResponse)
def get_resources(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1),
    q: Optional[str] = Query(None, description="Search term for title, subject, or tags"),
    subject: Optional[str] = Query(None, description="Filter by subject"),
    unit: Optional[str] = Query(None, description="Filter by unit"),
    db: Session = Depends(get_db),
    # Any authenticated user (including student) can read resources
    current_user: Dict[str, Any] = Depends(verify_firebase_token),
):
    """List resources with search, filtering, and pagination."""
    query = db.query(models.Resource)

    # Apply search filter
    if q:
        search_term = f"%{q}%"
        query = query.filter(
            or_(
                models.Resource.title.ilike(search_term),
                models.Resource.subject.ilike(search_term),
                models.Resource.tags.like(search_term)
            )
        )

    # Apply subject filter
    if subject:
        query = query.filter(models.Resource.subject == subject)

    # Apply unit filter
    if unit:
        query = query.filter(models.Resource.unit == unit)

    total = query.count()
    items = query.order_by(models.Resource.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }


@router.get("/{id}", response_model=schemas.ResourceOut)
def get_resource(
    id: str,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(verify_firebase_token),
):
    """Retrieve details of a single resource by ID."""
    resource = db.query(models.Resource).filter(models.Resource.id == id).first()
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found"
        )
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.get("uid"),
        action=f"Viewed Resource: {resource.title}"
    )
    db.add(activity)
    db.commit()
    
    return resource


@router.post("", response_model=schemas.ResourceOut, status_code=status.HTTP_201_CREATED)
@require_faculty()
def create_resource(
    resource_in: schemas.ResourceCreate,
    db: Session = Depends(get_db),
    # Faculty/Admin only (validated by @require_faculty() decorator on current_user)
    current_user: models.User = Depends(get_current_user),
):
    """Create a new study resource and map it to classes."""
    new_resource = models.Resource(
        title=resource_in.title,
        subject=resource_in.subject,
        unit=resource_in.unit,
        tags=resource_in.tags,
        description=resource_in.description,
        drive_url=resource_in.drive_url,
        uploaded_by=current_user.email,  # Associate with faculty email
    )
    db.add(new_resource)
    db.commit()
    db.refresh(new_resource)
    
    # Map to classes
    if resource_in.share_to_all:
        classes = db.query(models.Class).all()
        class_ids = [c.id for c in classes]
    else:
        class_ids = resource_in.class_ids

    for cid in class_ids:
        rc = models.ResourceClass(resource_id=new_resource.id, class_id=cid)
        db.add(rc)
        
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.id,
        action=f"Uploaded Resource: {new_resource.title}"
    )
    db.add(activity)
    
    db.commit()
    db.refresh(new_resource)
    
    # Send push notifications to subscribed users
    NotificationTriggers.on_resource_uploaded(
        db=db,
        resource_id=str(new_resource.id),
        resource_title=new_resource.title,
        resource_subject=new_resource.subject,
        resource_unit=new_resource.unit,
        class_ids=class_ids
    )
    
    return new_resource


@router.put("/{id}", response_model=schemas.ResourceOut)
@require_faculty()
def update_resource(
    id: str,
    resource_in: schemas.ResourceUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Update an existing resource (Faculty can only update their own; Admins can update any)."""
    resource = db.query(models.Resource).filter(models.Resource.id == id).first()
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found"
        )

    # Check permission ownership (Faculty can only update their own)
    is_admin = current_user.role == models.UserRole.admin
    if not is_admin and resource.uploaded_by != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are only authorized to update resources you uploaded"
        )

    # Apply partial updates
    update_data = resource_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(resource, field, value)

    db.commit()
    db.refresh(resource)
    return resource


@router.delete("/{id}", status_code=status.HTTP_200_OK)
@require_faculty()
def delete_resource(
    id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Delete a resource (Faculty can only delete their own; Admins can delete any)."""
    resource = db.query(models.Resource).filter(models.Resource.id == id).first()
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found"
        )

    # Check permission ownership (Faculty can only delete their own)
    is_admin = current_user.role == models.UserRole.admin
    if not is_admin and resource.uploaded_by != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are only authorized to delete resources you uploaded"
        )

    db.delete(resource)
    db.commit()
    return {"message": "Resource deleted successfully"}
