"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { auth, googleProvider, signInWithPopup } from "@/lib/firebase";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextType {
  user: User | null;
  status: AuthStatus;
  loading: boolean;
  initialized: boolean; // Explicitly tracks when auth has completed initial setup
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [loading, setLoading] = useState<boolean>(true);
  const [initialized, setInitialized] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.debug("[Auth] Initializing Firebase auth state listener");
    
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        console.debug("[Auth] Auth state changed:", firebaseUser ? "user authenticated" : "user logged out");
        setUser(firebaseUser);
        setStatus(firebaseUser ? "authenticated" : "unauthenticated");
        setLoading(false);
        setInitialized(true);
      },
      (err) => {
        console.error("[Auth] Auth state change error:", err);
        setError(err.message);
        setStatus("unauthenticated");
        setLoading(false);
        setInitialized(true);
      }
    );

    return () => {
      console.debug("[Auth] Cleaning up auth state listener");
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = async () => {
    console.debug("[Auth] Starting Google sign in");
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      console.debug("[Auth] Google sign in successful");
    } catch (err: unknown) {
      console.error("[Auth] Google sign in error:", err);
      const isPopupClosed = 
        err && 
        typeof err === "object" && 
        "code" in err && 
        err.code === "auth/popup-closed-by-user";
      if (!isPopupClosed) {
        setError(err instanceof Error ? err.message : "An error occurred during Google sign in.");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    console.debug("[Auth] Starting logout");
    setLoading(true);
    setError(null);
    try {
      await signOut(auth);
      console.debug("[Auth] Logout successful");
    } catch (err: unknown) {
      console.error("[Auth] Logout error:", err);
      setError(err instanceof Error ? err.message : "An error occurred during logout.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        loading,
        initialized,
        loginWithGoogle,
        logout,
        error,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
