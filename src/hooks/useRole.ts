"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "./useAuth";
import api from "@/lib/api";

export type Role = "student" | "faculty" | "admin";

export function useRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<Role>("student");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRole = async () => {
      if (!user) {
        setRole("student");
        setLoading(false);
        return;
      }

      try {
        // 1. Try to read from Firebase Custom Claims
        const tokenResult = await user.getIdTokenResult(true);
        const claimRole = tokenResult.claims.role as Role;

        if (claimRole && ["student", "faculty", "admin"].includes(claimRole)) {
          setRole(claimRole);
          localStorage.setItem("aiml_user_role", claimRole);
        } else {
          // 2. Fallback to localStorage for easy role-testing in the profile UI
          const localRole = localStorage.getItem("aiml_user_role") as Role;
          if (localRole && ["student", "faculty", "admin"].includes(localRole)) {
            setRole(localRole);
          } else {
            setRole("student");
            localStorage.setItem("aiml_user_role", "student");
          }
        }
      } catch (err) {
        console.error("Error reading token claims:", err);
        setRole("student");
      } finally {
        setLoading(false);
      }
    };

    fetchRole();
  }, [user]);

  const updateRole = async (newRole: Role) => {
    setLoading(true);
    try {
      if (user) {
        // Call the backend to update Firebase Custom Claims
        await api.put("/users/role", { role: newRole });
        // Force refresh the Firebase ID token to obtain new claims
        await user.getIdToken(true);
      }
      
      // Update local state and local storage
      setRole(newRole);
      if (typeof window !== "undefined") {
        localStorage.setItem("aiml_user_role", newRole);
      }
    } catch (err) {
      console.error("Error updating user role in Firebase:", err);
      // Fallback update to local storage to keep the demo mode responsive
      setRole(newRole);
      if (typeof window !== "undefined") {
        localStorage.setItem("aiml_user_role", newRole);
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshClaims = async () => {
    if (user) {
      try {
        const tokenResult = await user.getIdTokenResult(true);
        const claimRole = tokenResult.claims.role as Role;
        if (claimRole && ["student", "faculty", "admin"].includes(claimRole)) {
          setRole(claimRole);
          if (typeof window !== "undefined") {
            localStorage.setItem("aiml_user_role", claimRole);
          }
        }
      } catch (err) {
        console.error("Error refreshing claims:", err);
      }
    }
  };

  const isAdmin = useCallback(() => role === "admin", [role]);
  const isFaculty = useCallback(() => role === "faculty", [role]);
  const isStudent = useCallback(() => role === "student", [role]);

  const canCreateResources = useCallback(() => role === "faculty" || role === "admin", [role]);
  const canDeleteResources = useCallback(() => role === "faculty" || role === "admin", [role]);
  const canCreateAnnouncements = useCallback(() => role === "faculty" || role === "admin", [role]);

  const canEditResource = useCallback((ownerEmail: string) => {
    if (role === "admin") return true;
    if (role === "faculty") return ownerEmail === user?.email;
    return false;
  }, [role, user]);

  const canDeleteResource = useCallback((ownerEmail: string) => {
    if (role === "admin") return true;
    if (role === "faculty") return ownerEmail === user?.email;
    return false;
  }, [role, user]);

  const canEditAnnouncement = useCallback((ownerEmail: string) => {
    if (role === "admin") return true;
    if (role === "faculty") return ownerEmail === user?.email;
    return false;
  }, [role, user]);

  const canDeleteAnnouncement = useCallback((ownerEmail: string) => {
    if (role === "admin") return true;
    if (role === "faculty") return ownerEmail === user?.email;
    return false;
  }, [role, user]);

  return {
    role,
    updateRole,
    refreshClaims,
    loading,
    isAdmin,
    isFaculty,
    isStudent,
    canCreateResources,
    canDeleteResources,
    canCreateAnnouncements,
    canEditResource,
    canDeleteResource,
    canEditAnnouncement,
    canDeleteAnnouncement,
  };
}
