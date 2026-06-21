from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List, Optional
from database import get_db
import models
import schemas
from app.core.dependencies import get_current_user, require_faculty, require_admin
import uuid

router = APIRouter(prefix="/classes", tags=["classes"])


@router.get("", response_model=schemas.ClassListResponse)
def get_classes(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    List all classes. Admins see all classes. 
    Faculty and Students see classes they are members of.
    """
    if current_user.role == models.UserRole.admin:
        classes = db.query(models.Class).all()
    else:
        # Non-admin: only see classes they're members of
        classes = db.query(models.Class).join(
            models.ClassMember, models.Class.id == models.ClassMember.class_id
        ).filter(models.ClassMember.user_id == current_user.id).all()
        
    res_items = []
    for c in classes:
        m_count = db.query(models.ClassMember).filter(models.ClassMember.class_id == c.id).count()
        c_out = schemas.ClassOut.model_validate(c)
        c_out.member_count = m_count
        res_items.append(c_out)
    
    print(f"[DEBUG] User {current_user.email} ({current_user.role}): fetched {len(res_items)} classes")
    return {"items": res_items, "total": len(res_items)}


@router.get("/debug/my-memberships", response_model=dict)
def get_my_class_memberships(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Debug endpoint: Show which classes the current user is enrolled in
    """
    memberships = db.query(models.ClassMember).filter(
        models.ClassMember.user_id == current_user.id
    ).all()
    
    membership_data = []
    for m in memberships:
        cls = db.query(models.Class).filter(models.Class.id == m.class_id).first()
        membership_data.append({
            "class_id": str(m.class_id),
            "class_name": cls.class_name if cls else "N/A",
            "role": m.role_in_class,
        })
    
    return {
        "user_id": current_user.id,
        "user_email": current_user.email,
        "user_role": str(current_user.role),
        "total_memberships": len(memberships),
        "memberships": membership_data,
    }


@router.post("", response_model=schemas.ClassOut, status_code=status.HTTP_201_CREATED)
@require_faculty()
def create_class(
    class_in: schemas.ClassCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Create a new class (Admin or Faculty only).
    Creator is automatically enrolled as the class faculty member.
    """
    new_class = models.Class(
        class_name=class_in.class_name,
        description=class_in.description,
        created_by=current_user.id
    )
    db.add(new_class)
    db.commit()
    db.refresh(new_class)
    
    # Auto-add creator as faculty member
    class_member = models.ClassMember(
        class_id=new_class.id,
        user_id=current_user.id,
        email=current_user.email,
        role_in_class="faculty"
    )
    db.add(class_member)
    
    # Log activity
    activity = models.UserActivity(
        user_id=current_user.id,
        action=f"Created Class: {new_class.class_name}"
    )
    db.add(activity)
    db.commit()
    
    res_class = schemas.ClassOut.model_validate(new_class)
    res_class.member_count = 1
    return res_class


@router.get("/{id}", response_model=schemas.ClassOut)
def get_class(
    id: UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Retrieve class details.
    Must be Admin or class member.
    """
    db_class = db.query(models.Class).filter(models.Class.id == id).first()
    if not db_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
        
    if current_user.role != models.UserRole.admin:
        is_member = db.query(models.ClassMember).filter(
            models.ClassMember.class_id == id,
            models.ClassMember.user_id == current_user.id
        ).first()
        if not is_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You are not a member of this class"
            )
            
    m_count = db.query(models.ClassMember).filter(models.ClassMember.class_id == db_class.id).count()
    res_class = schemas.ClassOut.model_validate(db_class)
    res_class.member_count = m_count
    return res_class


@router.put("/{id}", response_model=schemas.ClassOut)
@require_faculty()
def update_class(
    id: UUID,
    class_in: schemas.ClassUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Update class details (Admin or creator Faculty only).
    """
    db_class = db.query(models.Class).filter(models.Class.id == id).first()
    if not db_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
        
    if current_user.role != models.UserRole.admin and db_class.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Only class creator or admin can update this class"
        )
        
    update_data = class_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_class, field, value)
        
    db.commit()
    db.refresh(db_class)
    
    m_count = db.query(models.ClassMember).filter(models.ClassMember.class_id == db_class.id).count()
    res_class = schemas.ClassOut.model_validate(db_class)
    res_class.member_count = m_count
    return res_class


@router.delete("/{id}", status_code=status.HTTP_200_OK)
@require_admin()
def delete_class(
    id: UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Delete a class (Admin only).
    """
    db_class = db.query(models.Class).filter(models.Class.id == id).first()
    if not db_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
        
    db.delete(db_class)
    db.commit()
    return {"message": "Class deleted successfully"}


@router.get("/{id}/members", response_model=schemas.ClassMemberResponse)
def get_class_members(
    id: UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    List class members (Admins or class members).
    """
    db_class = db.query(models.Class).filter(models.Class.id == id).first()
    if not db_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
        
    if current_user.role != models.UserRole.admin:
        is_member = db.query(models.ClassMember).filter(
            models.ClassMember.class_id == id,
            models.ClassMember.user_id == current_user.id
        ).first()
        if not is_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You are not a member of this class"
            )
            
    members = db.query(
        models.ClassMember.id,
        models.ClassMember.class_id,
        models.ClassMember.user_id,
        models.ClassMember.role_in_class,
        models.User.name,
        models.User.email
    ).join(models.User, models.ClassMember.user_id == models.User.id).filter(
        models.ClassMember.class_id == id
    ).all()
    
    items = [
        schemas.ClassMemberOut(
            id=m.id,
            class_id=m.class_id,
            user_id=m.user_id,
            role_in_class=m.role_in_class,
            name=m.name,
            email=m.email
        )
        for m in members
    ]
        
    return {"items": items, "total": len(items)}


@router.post("/{id}/members", response_model=schemas.ClassMemberOut)
@require_faculty()
def add_class_member(
    id: UUID,
    member_in: schemas.ClassMemberCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Add a user to a class by their email (Admin or class Faculty only).
    """
    db_class = db.query(models.Class).filter(models.Class.id == id).first()
    if not db_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
        
    if current_user.role != models.UserRole.admin:
        is_faculty_member = db.query(models.ClassMember).filter(
            models.ClassMember.class_id == id,
            models.ClassMember.user_id == current_user.id,
            models.ClassMember.role_in_class == "faculty"
        ).first()
        if not is_faculty_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Only class faculty or admin can manage members"
            )
            
    target_user = db.query(models.User).filter(models.User.email == member_in.email).first()
    
    # If user doesn't exist, create them with a pending UUID
    if not target_user:
        print(f"Creating new pending user {member_in.email} with role {member_in.role_in_class}...")
        pending_uid = f"pending-{uuid.uuid4()}"
        new_user = models.User(
            id=pending_uid,  # Unique pending ID
            email=member_in.email,
            name=member_in.email.split("@")[0].title() if "@" in member_in.email else "User",
            role=models.UserRole.student if member_in.role_in_class == "student" else models.UserRole.faculty,
            class_name=None,
            is_active=True
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        target_user = new_user
        
    existing_member = db.query(models.ClassMember).filter(
        models.ClassMember.class_id == id,
        models.ClassMember.user_id == target_user.id
    ).first()
    if existing_member:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of this class"
        )
        
    new_member = models.ClassMember(
        class_id=id,
        user_id=target_user.id,
        email=target_user.email,
        role_in_class=member_in.role_in_class
    )
    db.add(new_member)
    db.commit()
    db.refresh(new_member)
    
    return schemas.ClassMemberOut(
        id=new_member.id,
        class_id=new_member.class_id,
        user_id=new_member.user_id,
        role_in_class=new_member.role_in_class,
        name=target_user.name,
        email=target_user.email
    )


@router.delete("/{id}/members/{member_id}", status_code=status.HTTP_200_OK)
@require_faculty()
def remove_class_member(
    id: UUID,
    member_id: UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Remove a member from a class (Admin or class Faculty only).
    """
    db_class = db.query(models.Class).filter(models.Class.id == id).first()
    if not db_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")
        
    if current_user.role != models.UserRole.admin:
        is_faculty_member = db.query(models.ClassMember).filter(
            models.ClassMember.class_id == id,
            models.ClassMember.user_id == current_user.id,
            models.ClassMember.role_in_class == "faculty"
        ).first()
        if not is_faculty_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Only class faculty or admin can manage members"
            )
            
    member = db.query(models.ClassMember).filter(
        models.ClassMember.class_id == id,
        models.ClassMember.id == member_id
    ).first()
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class member record not found"
        )
        
    db.delete(member)
    db.commit()
    return {"message": "Member removed from class successfully"}


@router.get("/{id}/resources", response_model=schemas.ResourceListResponse)
def get_class_resources(
    id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    List resources shared with this class (checked: must be a member or Admin).
    """
    if current_user.role != models.UserRole.admin:
        is_member = db.query(models.ClassMember).filter(
            models.ClassMember.class_id == id,
            models.ClassMember.user_id == current_user.id
        ).first()
        if not is_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You are not a member of this class"
            )
            
    query = db.query(models.Resource).join(
        models.ResourceClass, models.Resource.id == models.ResourceClass.resource_id
    ).filter(models.ResourceClass.class_id == id)
    
    total = query.count()
    items = query.order_by(models.Resource.created_at.desc()).offset(skip).limit(limit).all()
    
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/{id}/announcements", response_model=schemas.AnnouncementListResponse)
def get_class_announcements(
    id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    List announcements shared with this class (checked: must be a member or Admin).
    """
    if current_user.role != models.UserRole.admin:
        is_member = db.query(models.ClassMember).filter(
            models.ClassMember.class_id == id,
            models.ClassMember.user_id == current_user.id
        ).first()
        if not is_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You are not a member of this class"
            )
            
    query = db.query(models.Announcement).join(
        models.AnnouncementClass, models.Announcement.id == models.AnnouncementClass.announcement_id
    ).filter(models.AnnouncementClass.class_id == id)
    
    total = query.count()
    items = query.order_by(models.Announcement.created_at.desc()).offset(skip).limit(limit).all()
    
    return {"items": items, "total": total, "skip": skip, "limit": limit}
