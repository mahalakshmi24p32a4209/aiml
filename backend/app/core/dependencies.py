import functools
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Callable, Optional

from fastapi import Depends, HTTPException, Security, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from database import get_db
import models
from app.core.security import verify_firebase_token
from app.core.permissions import has_permission, Permissions

logger = logging.getLogger(__name__)


def activate_pre_enrolled_user(
    db: Session,
    firebase_uid: str,
    email: str,
    name: Optional[str] = None
) -> models.User:
    """
    Activate a pre-enrolled user by migrating from pending ID to Firebase UID.
    
    Approach:
    1. Find pending user by email
    2. Extract class memberships before deletion
    3. Delete pending user (CASCADE handles related records)
    4. Create new user with Firebase UID
    5. Re-create class memberships
    
    Args:
        db: Database session
        firebase_uid: Firebase authentication UID
        email: User email
        name: User display name
    
    Returns:
        Activated User object
    
    Raises:
        HTTPException: If migration fails or user not found
    """
    try:
        pending_user = db.query(models.User).filter(
            models.User.email == email
        ).first()
        
        if not pending_user:
            logger.warning(f"Pre-enrolled user not found for email: {email}")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Pre-enrolled user not found"
            )
        
        pending_id = pending_user.id
        
        if not pending_id.startswith("pending-"):
            logger.info(f"User {email} already activated with ID: {pending_id}")
            return pending_user
        
        logger.info(
            f"Activating pre-enrolled user: {email} "
            f"(pending: {pending_id} -> firebase: {firebase_uid})"
        )
        
        existing_firebase_user = db.query(models.User).filter(
            models.User.id == firebase_uid
        ).first()
        
        if existing_firebase_user:
            logger.warning(f"Firebase UID already in database: {firebase_uid}")
            if existing_firebase_user.email == email:
                logger.info(f"User already activated: {email}")
                return existing_firebase_user
            else:
                logger.error(f"Email mismatch: {email} != {existing_firebase_user.email}")
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Email conflict: Firebase UID already associated with different email"
                )
        
        logger.info(f"Extracting class memberships for pending user: {pending_id}")
        
        class_memberships = db.query(models.ClassMember).filter(
            models.ClassMember.user_id == pending_id
        ).all()
        
        class_member_data = [
            {
                'class_id': cm.class_id,
                'email': cm.email,
                'role_in_class': cm.role_in_class
            }
            for cm in class_memberships
        ]
        
        logger.info(f"Found {len(class_member_data)} class memberships")
        
        logger.info(f"Deleting pending user record: {pending_id}")
        
        db.delete(pending_user)
        db.commit()
        
        logger.info(f"Pending user deleted. Creating new user with Firebase UID: {firebase_uid}")
        
        new_user = models.User(
            id=firebase_uid,
            email=email,
            name=name or pending_user.name or email.split("@")[0].title(),
            role=pending_user.role,
            class_name=pending_user.class_name,
            phone_number=pending_user.phone_number,
            photo_url=pending_user.photo_url,
            is_active=True,
            created_at=pending_user.created_at,
            updated_at=datetime.now(timezone.utc)
        )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        logger.info(f"New user created: {firebase_uid}")
        
        verified_user = db.query(models.User).filter(
            models.User.id == firebase_uid
        ).first()
        
        if not verified_user:
            logger.error(f"User verification failed: {firebase_uid}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="User creation failed: verification error"
            )
        
        logger.info(f"Re-creating {len(class_member_data)} class memberships")
        
        for data in class_member_data:
            new_membership = models.ClassMember(
                class_id=data['class_id'],
                user_id=firebase_uid,
                email=data['email'],
                role_in_class=data['role_in_class']
            )
            db.add(new_membership)
        
        if class_member_data:
            db.commit()
            logger.info(f"Class memberships restored: {len(class_member_data)}")
        
        logger.info(
            f"User activation complete: {email} "
            f"(pending: {pending_id} -> firebase: {firebase_uid})"
        )
        
        return new_user
        
    except HTTPException:
        raise
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(
            f"Database error during activation for {email}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="User activation failed: database error"
        )
    except Exception as e:
        db.rollback()
        logger.error(
            f"Unexpected error during activation for {email}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="User activation failed: unexpected error"
        )


def get_current_user(
    db: Session = Depends(get_db),
    token_payload: Dict[str, Any] = Depends(verify_firebase_token),
) -> models.User:
    """
    Authenticate and retrieve current user from database.
    
    Scenarios:
    Case A: Pending user exists (email match, pending ID) -> activate
    Case B: User already activated (Firebase UID match) -> return
    Case C: Brand new user (no match) -> auto-register
    Case D: Multiple class memberships -> all migrated
    
    Args:
        db: Database session
        token_payload: Firebase token claims
    
    Returns:
        Authenticated User object
    
    Raises:
        HTTPException: If authentication fails
    """
    try:
        firebase_uid = token_payload.get("uid")
        email = token_payload.get("email")
        name = token_payload.get("name")
        role_str = token_payload.get("role", "student")
        
        if not firebase_uid or not email:
            logger.error("Invalid token: missing uid or email")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing required claims"
            )
        
        try:
            user_role = models.UserRole(role_str.lower())
        except ValueError:
            logger.warning(f"Invalid role in token: {role_str}. Defaulting to student.")
            user_role = models.UserRole.student
        
        # Case B: User exists by Firebase UID - already activated
        existing_user = db.query(models.User).filter(
            models.User.id == firebase_uid
        ).first()
        
        if existing_user:
            logger.debug(f"Case B - User already activated: {email} (uid: {firebase_uid})")
            return existing_user
        
        # Case A: Find pending user by email - needs activation
        pending_user = db.query(models.User).filter(
            models.User.email == email
        ).first()
        
        if pending_user:
            logger.info(f"Case A - Pending user found: {email}, initiating activation")
            activated_user = activate_pre_enrolled_user(
                db=db,
                firebase_uid=firebase_uid,
                email=email,
                name=name
            )
            return activated_user
        
        # Case C: Brand new user - auto-register
        logger.info(f"Case C - Auto-registering new user: {email} (role: {user_role})")
        
        new_user = models.User(
            id=firebase_uid,
            email=email,
            name=name or email.split("@")[0].title() if "@" in email else "User",
            role=user_role,
            is_active=True,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        logger.info(f"Case C - New user registered: {email} (uid: {firebase_uid})")
        
        return new_user
        
    except HTTPException:
        raise
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(
            f"Database error during authentication for {token_payload.get('email', 'unknown')}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication failed: database error"
        )
    except Exception as e:
        db.rollback()
        logger.error(
            f"Unexpected error during authentication: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication failed"
        )


def require_roles(*allowed_roles: str):
    """
    FastAPI dependency that enforces the user possesses one of the allowed roles.
    Returns the user dict from token verification.
    """
    async def dependency(current_user: Dict[str, Any] = Depends(verify_firebase_token)):
        user_role = current_user.get("role", "student")
        if user_role not in allowed_roles:
            logger.warning(
                f"Access denied: role {user_role} not in {allowed_roles}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Insufficient permissions"
            )
        return current_user
    return dependency


def require_permission(permission: str):
    """
    FastAPI dependency that checks if the authenticated user has a specific permission.
    """
    async def dependency(current_user: Dict[str, Any] = Depends(verify_firebase_token)):
        role = current_user.get("role", "student")
        if not has_permission(role, permission):
            logger.warning(
                f"Access denied: role {role} lacks permission {permission}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Insufficient permissions"
            )
        return current_user
    return dependency


def require_roles_decorator(*roles: str):
    """
    Decorator for route endpoints. Validates that the current_user keyword argument
    contains one of the specified roles.
    """
    def decorator(func: Callable[..., Any]):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            current_user = kwargs.get("current_user")
            
            if current_user is None:
                for val in kwargs.values():
                    if (isinstance(val, dict) and "role" in val) or (hasattr(val, "role")):
                        current_user = val
                        break
            
            if current_user is None:
                logger.warning("Authentication credentials not found in request")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authentication credentials not found in request parameters"
                )

            role = None
            if isinstance(current_user, dict):
                role = current_user.get("role")
            elif hasattr(current_user, "role"):
                role = current_user.role
                if hasattr(role, "value"):
                    role = role.value

            if not role or str(role).lower() not in [r.lower() for r in roles]:
                logger.warning(f"Access denied: role {role} not in {roles}")
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: Insufficient permissions"
                )
            return func(*args, **kwargs)
        return wrapper
    return decorator


def require_student():
    """Decorator to require student role."""
    return require_roles_decorator("student", "faculty", "admin")


def require_faculty():
    """Decorator to require faculty role."""
    return require_roles_decorator("faculty", "admin")


def require_admin():
    """Decorator to require admin role."""
    return require_roles_decorator("admin")


def require_permission(permission: str):
    """
    FastAPI dependency that checks if the authenticated user has a specific permission.
    """
    async def dependency(current_user: Dict[str, Any] = Depends(verify_firebase_token)):
        role = current_user.get("role", "student")
        if not has_permission(role, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Insufficient permissions"
            )
        return current_user
    return dependency


# Python Decorator implementations
def require_roles_decorator(*roles: str):
    """
    Decorator for route endpoints. Validates that the current_user keyword argument
    contains one of the specified roles.
    """
    def decorator(func: Callable[..., Any]):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            current_user = kwargs.get("current_user")
            
            # Fallback check in kwargs values
            if current_user is None:
                for val in kwargs.values():
                    if (isinstance(val, dict) and "role" in val) or (hasattr(val, "role")):
                        current_user = val
                        break
            
            if current_user is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authentication credentials not found in request parameters"
                )

            # Extract role string
            role = None
            if isinstance(current_user, dict):
                role = current_user.get("role")
            elif hasattr(current_user, "role"):
                # Handle SQLAlchemy enum or string
                role = current_user.role
                if hasattr(role, "value"):
                    role = role.value

            if not role or str(role).lower() not in [r.lower() for r in roles]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: Insufficient permissions"
                )
            return func(*args, **kwargs)
        return wrapper
    return decorator


def require_student():
    """Decorator to require student role."""
    return require_roles_decorator("student", "faculty", "admin")


def require_faculty():
    """Decorator to require faculty role."""
    return require_roles_decorator("faculty", "admin")


def require_admin():
    """Decorator to require admin role."""
    return require_roles_decorator("admin")
