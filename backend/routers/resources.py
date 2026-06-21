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
from services.visibility_service import VisibilityService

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
    current_user: models.User = Depends(get_current_user),
):
    """List resources with visibility filtering, search, and pagination."""
    # Start with visibility-filtered query
    query = VisibilityService.get_visible_resources_query(db, current_user)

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
    current_user: models.User = Depends(get_current_user),
):
    """Retrieve details of a single resource by ID (with visibility check)."""
    resource = db.query(models.Resource).filter(models.Resource.id == id).first()
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found"
        )
    
    # Check visibility
    visible_query = VisibilityService.get_visible_resources_query(db, current_user)
    visible_resource = visible_query.filter(models.Resource.id == id).first()
    if not visible_resource:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this resource"
        )
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.id,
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
    """Create a new study resource with audience targeting."""
    # Determine target_type (handle legacy share_to_all parameter)
    target_type = resource_in.target_type
    if resource_in.share_to_all is not None:
        target_type = "all" if resource_in.share_to_all else "class"
    
    # Validate that if target_type is 'class', class_ids must not be empty
    if target_type == "class" and not resource_in.class_ids:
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
                detail="Only admins can share resources to all classes"
            )
        class_ids = []
    else:
        # Targeting specific classes
        class_ids = resource_in.class_ids
        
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
                        detail=f"You can only share resources to your own classes"
                    )
    
    new_resource = models.Resource(
        title=resource_in.title,
        subject=resource_in.subject,
        unit=resource_in.unit,
        tags=resource_in.tags,
        description=resource_in.description,
        drive_url=resource_in.drive_url,
        uploaded_by=current_user.email,
        target_type=target_type,
    )
    db.add(new_resource)
    db.commit()
    db.refresh(new_resource)
    
    # Create ResourceTarget entries for specific classes (if target_type='class')
    if target_type == "class":
        for class_id in class_ids:
            target = models.ResourceTarget(
                resource_id=new_resource.id,
                class_id=class_id,
            )
            db.add(target)
    
    # Legacy: also create ResourceClass entries for backward compatibility
    for cid in (class_ids if target_type == "class" else []):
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
        target_type=target_type,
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

    # Handle target_type and class_ids updates
    if resource_in.target_type is not None:
        # Validate target_type change
        if resource_in.target_type == "class" and not resource_in.class_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="class_ids must be provided when target_type is 'class'"
            )
        
        # Check permissions for target_type='all'
        if resource_in.target_type == "all" and not is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can change target_type to 'all'"
            )
        
        resource.target_type = resource_in.target_type
    
    # Handle class_ids updates
    if resource_in.class_ids is not None:
        # Verify permissions if faculty
        if not is_admin:
            faculty_classes = db.query(models.Class).filter(
                models.Class.faculty_name == current_user.name
            ).all()
            faculty_class_ids = {str(c.id) for c in faculty_classes}
            
            for class_id in resource_in.class_ids:
                if str(class_id) not in faculty_class_ids:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"You can only update resources to your own classes"
                    )
        
        # Delete existing targets
        db.query(models.ResourceTarget).filter(
            models.ResourceTarget.resource_id == resource.id
        ).delete()
        
        # Create new targets
        for class_id in resource_in.class_ids:
            target = models.ResourceTarget(
                resource_id=resource.id,
                class_id=class_id,
            )
            db.add(target)
    
    # Apply other partial updates
    update_data = resource_in.model_dump(exclude_unset=True, exclude={"target_type", "class_ids"})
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
