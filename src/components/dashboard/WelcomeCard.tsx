"use client";

import React from "react";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles, CalendarDays } from "lucide-react";

export default function WelcomeCard() {
  const { user } = useAuth();

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const firstName = user?.displayName?.split(" ")[0] ?? "Member";

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-700 p-8 text-white shadow-xl shadow-indigo-500/20">
      {/* Decorative blobs */}
      <div className="absolute -top-10 -right-10 h-56 w-56 rounded-full bg-white/5" />
      <div className="absolute -bottom-16 -left-8 h-64 w-64 rounded-full bg-white/5" />

      {/* Floating badge */}
      <div className="relative z-10 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm border border-white/20 mb-4">
        <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
        AIML Department Portal
      </div>

      <div className="relative z-10 space-y-2">
        <h2 className="text-3xl font-extrabold tracking-tight">
          Welcome back, {firstName}! 👋
        </h2>
        <p className="text-indigo-100 text-sm leading-relaxed max-w-lg">
          Access your study resources, stay updated with department announcements, and collaborate with your peers — all in one place.
        </p>
      </div>

      <div className="relative z-10 mt-6 flex items-center gap-2 text-indigo-200 text-xs font-medium">
        <CalendarDays className="h-4 w-4" />
        {today}
      </div>
    </div>
  );
}
