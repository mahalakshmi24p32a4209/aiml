"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, BrainCircuit, School, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const { status, loginWithGoogle, error: authError, clearError } = useAuth();
  const [localLoading, setLocalLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();

  // Handle auth error state changes
  useEffect(() => {
    if (authError) {
      setErrorMsg(authError);
    }
  }, [authError]);

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (status === "authenticated") {
      router.push("/dashboard");
    }
  }, [status, router]);

  const handleLogin = async () => {
    setLocalLoading(true);
    setErrorMsg(null);
    clearError();
    try {
      await loginWithGoogle();
      // Redirect is handled by the useEffect above
    } catch (err: unknown) {
      console.error("Login failed:", err);
      const isPopupClosed = 
        err && 
        typeof err === "object" && 
        "code" in err && 
        err.code === "auth/popup-closed-by-user";
      if (!isPopupClosed) {
        setErrorMsg(err instanceof Error ? err.message : "Authentication failed. Please try again.");
      }
    } finally {
      setLocalLoading(false);
    }
  };

  // Initial loading state while checking onAuthStateChanged
  if (status === "loading" && !localLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <BrainCircuit className="h-12 w-12 animate-pulse text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400 animate-pulse">
            Loading AIML Connect...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row bg-slate-900">
      {/* Left Section - Desktop Branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-slate-950 text-white relative overflow-hidden">
        {/* Grid Background Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20"></div>

        {/* Ambient Glow Orbs */}
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>

        {/* Logo and Department Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-indigo-600/20 p-2.5 rounded-xl border border-indigo-500/30 backdrop-blur-md">
            <BrainCircuit className="h-6 w-6 text-indigo-400" />
          </div>
          <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-200 to-slate-100 bg-clip-text text-transparent">
            AIML Connect
          </span>
        </div>

        {/* Main Pitch */}
        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-indigo-400" />
            University Portal
          </div>
          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-tight">
            Empowering the Future of{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Intelligence & Learning
            </span>
          </h1>
          <p className="text-lg text-slate-300 font-light leading-relaxed">
            One Platform for Resources, Announcements and Collaboration.
          </p>
        </div>

        {/* Footer Organization */}
        <div className="relative z-10 flex items-center gap-2 text-sm text-slate-400">
          <School className="h-4 w-4" />
          <span>Department of Artificial Intelligence & Machine Learning</span>
        </div>
      </div>

      {/* Right Section - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Branding (shows logo on mobile only) */}
          <div className="flex flex-col items-center lg:hidden text-center space-y-4">
            <div className="bg-indigo-600/10 p-3 rounded-2xl border border-indigo-500/20">
              <BrainCircuit className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">AIML Connect</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                One Platform for Resources, Announcements and Collaboration
              </p>
            </div>
          </div>

          {/* Login card */}
          <Card className="border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 shadow-xl dark:shadow-2xl/40 backdrop-blur-md rounded-2xl overflow-hidden transition-all duration-300">
            <CardHeader className="space-y-2 pb-6 pt-8 text-center sm:text-left">
              <CardTitle className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Welcome back
              </CardTitle>
              <CardDescription className="text-sm text-slate-500 dark:text-slate-400">
                Sign in to access study materials, departmental announcements, and connect with peers.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6 pb-8">
              {errorMsg && (
                <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl text-red-700 dark:text-red-300 text-sm animate-pulse">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-semibold">Sign in failed</span>
                    <p className="text-xs opacity-90">{errorMsg}</p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <GoogleLoginButton
                  onClick={handleLogin}
                  isLoading={localLoading || status === "loading"}
                />
              </div>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                <span className="flex-shrink mx-4 text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest font-semibold">
                  Authorized Access
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
              </div>

              <div className="text-xs text-center text-slate-400 dark:text-slate-500 leading-relaxed max-w-[280px] mx-auto">
                Please use your registered university email account to authenticate.
              </div>
            </CardContent>
          </Card>

          {/* Footer link */}
          <div className="text-center text-xs text-slate-400 dark:text-slate-500">
            Need help signing in?{" "}
            <a href="#" className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold">
              Contact Department Admin
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
