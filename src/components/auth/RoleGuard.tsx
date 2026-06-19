"use client";

import React from "react";
import { useRole, Role } from "@/hooks/useRole";

interface RoleGuardProps {
  roles: Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({ roles, children, fallback = null }: RoleGuardProps) {
  const { role, loading } = useRole();

  if (loading) {
    return null;
  }

  if (!roles.includes(role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

export default RoleGuard;
