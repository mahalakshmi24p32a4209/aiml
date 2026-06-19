"use client";

import React, { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

interface AuthGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * AuthGuard component ensures authentication is fully initialized before rendering children.
 * This prevents race conditions between auth state and API calls.
 */
export default function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { user, status, loading } = useAuth();

  // Still loading Firebase auth
  if (status === "loading" || loading) {
    return (
      fallback || (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Initializing authentication...</p>
        </div>
      )
    );
  }

  // Not authenticated
  if (status === "unauthenticated" || !user) {
    return null;
  }

  // Auth ready - render children
  return <>{children}</>;
}
