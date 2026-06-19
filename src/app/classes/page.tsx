"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AuthGuard from "@/components/auth/AuthGuard";
import { Class } from "@/types/class";
import api from "@/lib/api";
import { useRole } from "@/hooks/useRole";
import Link from "next/link";
import { PlusCircle, School, Users, ArrowRight, Loader2, AlertCircle } from "lucide-react";

function ClassesContent() {
  const { role } = useRole();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClasses = useCallback(async () => {
    console.debug("[Classes] Starting fetch");
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/classes");
      console.debug("[Classes] Fetch successful:", res.data.items?.length || 0, "classes");
      setClasses(res.data.items || []);
    } catch (err: unknown) {
      console.error("[Classes] Fetch failed:", err);
      setError("Failed to fetch classes from the API server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    console.debug("[Classes] Component mounted, fetching classes");
    fetchClasses();
  }, [fetchClasses]);

  const showCreateBtn = role === "admin" || role === "faculty";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold bg-linear-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-350 bg-clip-text text-transparent">
            Class Rooms & Channels
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select a class room to view shared resources, academic announcements, and student/faculty members.
          </p>
        </div>

        {showCreateBtn && (
          <Link
            href="/classes/create"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all self-start md:self-auto cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Create Class
          </Link>
        )}
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Loading classes...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-16 text-red-500 bg-red-50/20 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/40 p-8">
          <AlertCircle className="h-8 w-8 mb-2" />
          <p className="text-sm font-semibold text-center">{error}</p>
          <p className="text-xs text-red-400 mt-2">Please check your connection and try again.</p>
          <button
            onClick={fetchClasses}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center">
          <div className="bg-indigo-50 dark:bg-indigo-950/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 mb-4">
            <School className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">No Classes Found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mt-2">
            {role === "student"
              ? "You haven't been enrolled in any classes yet. Please ask your Faculty or Admin to add you."
              : "No academic class groups have been created yet. Start by creating a new class."}
          </p>
          {showCreateBtn && (
            <Link
              href="/classes/create"
              className="mt-5 inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Create First Class
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((cls) => (
            <div
              key={cls.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/80 p-6 transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-600/5 hover:border-indigo-500/30 dark:hover:border-indigo-500/20"
            >
              {/* Visual Accent */}
              <div className="absolute top-0 right-0 h-24 w-24 bg-linear-to-br from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/5 dark:to-purple-500/5 rounded-bl-full group-hover:scale-110 transition-all duration-300" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="bg-indigo-50 dark:bg-indigo-950/40 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                    <School className="h-6 w-6" />
                  </div>
                  {cls.hasOwnProperty("member_count") && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/50 dark:border-slate-700/50">
                      <Users className="h-3 w-3" />
                      {cls.member_count} {(cls.member_count ?? 0) === 1 ? "member" : "members"}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {cls.class_name}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 min-h-10">
                    {cls.description || "No description provided."}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/60">
                <Link
                  href={`/classes/${cls.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 h-9 rounded-xl bg-slate-50 dark:bg-slate-800/30 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 border border-slate-200/50 dark:border-slate-800/80 text-slate-700 dark:text-slate-350 text-xs font-bold group-hover:border-indigo-500/20 transition-all cursor-pointer"
                >
                  Enter Portal
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ClassesPage() {
  return (
    <DashboardLayout>
      <AuthGuard>
        <ClassesContent />
      </AuthGuard>
    </DashboardLayout>
  );
}
