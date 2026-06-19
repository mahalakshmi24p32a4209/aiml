"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import { 
  Users, 
  BookOpen, 
  Megaphone, 
  CalendarDays,
  ShieldCheck,
  RefreshCw,
  GraduationCap,
  UserCheck
} from "lucide-react";

interface AdminStats {
  total_users: number;
  total_resources: number;
  total_announcements: number;
  total_events: number;
  role_breakdown: {
    students: number;
    faculty: number;
    admins: number;
  };
}

export default function AdminDashboardPage() {
  const { loading: roleLoading, isAdmin } = useRole();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/stats");
      setStats(res.data);
    } catch (err: unknown) {
      console.error("Error fetching admin stats:", err);
      setError("Failed to retrieve system statistics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin()) {
      fetchStats();
    }
  }, [isAdmin, fetchStats]);

  if (roleLoading || !isAdmin()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <ShieldCheck className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-550 dark:text-slate-400">Verifying administrator rights...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Students",
      value: stats?.role_breakdown?.students ?? 0,
      icon: GraduationCap,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-900/20",
    },
    {
      title: "Total Faculty",
      value: stats?.role_breakdown?.faculty ?? 0,
      icon: UserCheck,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-900/20",
    },
    {
      title: "Total Resources",
      value: stats?.total_resources ?? 0,
      icon: BookOpen,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-50 dark:bg-indigo-900/20",
    },
    {
      title: "Announcements",
      value: stats?.total_announcements ?? 0,
      icon: Megaphone,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-900/20",
    },
    {
      title: "Total Events",
      value: stats?.total_events ?? 0,
      icon: CalendarDays,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-900/20",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Admin Dashboard</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Overview of AIML Connect platform statistics and activity.
            </p>
          </div>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-50 transition-all cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {error ? (
          <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-200 dark:bg-red-900/20 dark:border-red-900/40 text-sm font-medium">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {statCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div 
                  key={idx} 
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 rounded-xl ${card.bg}`}>
                      <Icon className={`h-6 w-6 ${card.color}`} />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      {card.title}
                    </h3>
                    <div className="text-3xl font-black text-slate-800 dark:text-slate-100">
                      {loading ? (
                        <div className="h-8 w-16 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                      ) : (
                        card.value.toLocaleString()
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
