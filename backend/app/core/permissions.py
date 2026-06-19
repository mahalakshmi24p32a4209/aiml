from typing import Dict, Set

# Permissions definitions
class Permissions:
    VIEW_DASHBOARD = "view_dashboard"
    VIEW_RESOURCES = "view_resources"
    CREATE_RESOURCES = "create_resources"
    EDIT_OWN_RESOURCES = "edit_own_resources"
    DELETE_OWN_RESOURCES = "delete_own_resources"
    EDIT_ALL_RESOURCES = "edit_all_resources"
    DELETE_ALL_RESOURCES = "delete_all_resources"
    
    VIEW_ANNOUNCEMENTS = "view_announcements"
    CREATE_ANNOUNCEMENTS = "create_announcements"
    EDIT_OWN_ANNOUNCEMENTS = "edit_own_announcements"
    DELETE_OWN_ANNOUNCEMENTS = "delete_own_announcements"
    EDIT_ALL_ANNOUNCEMENTS = "edit_all_announcements"
    DELETE_ALL_ANNOUNCEMENTS = "delete_all_announcements"
    
    VIEW_PROFILE = "view_profile"
    MANAGE_USERS = "manage_users"
    ACCESS_ADMIN_PANEL = "access_admin_panel"


# Roles to permissions mapping
ROLE_PERMISSIONS: Dict[str, Set[str]] = {
    "student": {
        Permissions.VIEW_DASHBOARD,
        Permissions.VIEW_RESOURCES,
        Permissions.VIEW_ANNOUNCEMENTS,
        Permissions.VIEW_PROFILE,
    },
    "faculty": {
        Permissions.VIEW_DASHBOARD,
        Permissions.VIEW_RESOURCES,
        Permissions.VIEW_ANNOUNCEMENTS,
        Permissions.VIEW_PROFILE,
        Permissions.CREATE_RESOURCES,
        Permissions.EDIT_OWN_RESOURCES,
        Permissions.DELETE_OWN_RESOURCES,
        Permissions.CREATE_ANNOUNCEMENTS,
        Permissions.EDIT_OWN_ANNOUNCEMENTS,
        Permissions.DELETE_OWN_ANNOUNCEMENTS,
    },
    "admin": {
        # Admin can do everything
        Permissions.VIEW_DASHBOARD,
        Permissions.VIEW_RESOURCES,
        Permissions.CREATE_RESOURCES,
        Permissions.EDIT_OWN_RESOURCES,
        Permissions.DELETE_OWN_RESOURCES,
        Permissions.EDIT_ALL_RESOURCES,
        Permissions.DELETE_ALL_RESOURCES,
        Permissions.VIEW_ANNOUNCEMENTS,
        Permissions.CREATE_ANNOUNCEMENTS,
        Permissions.EDIT_OWN_ANNOUNCEMENTS,
        Permissions.DELETE_OWN_ANNOUNCEMENTS,
        Permissions.EDIT_ALL_ANNOUNCEMENTS,
        Permissions.DELETE_ALL_ANNOUNCEMENTS,
        Permissions.VIEW_PROFILE,
        Permissions.MANAGE_USERS,
        Permissions.ACCESS_ADMIN_PANEL,
    }
}


def has_permission(role: str, permission: str) -> bool:
    """Check if a given role possesses a specific permission."""
    role_lower = role.lower() if role else "student"
    permissions = ROLE_PERMISSIONS.get(role_lower, ROLE_PERMISSIONS["student"])
    return permission in permissions
