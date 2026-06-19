"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AuthGuard from "@/components/auth/AuthGuard";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import Link from "next/link";
import { 
  Megaphone, 
  Clock, 
  AlertCircle, 
  Info, 
  Calendar,
  PlusCircle,
  Trash2,
  RefreshCw,
  Search,
  Loader2
} from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  priority: "high" | "medium" | "info";
  created_at: string;
}

const priorityConfig = {
  high: {
    label: "Urgent",
    icon: AlertCircle,
    badge: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    border: "border-l-red-500",
    icon_color: "text-red-500",
  },
  medium: {
    label: "Event",
    icon: Calendar,
    badge: "bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
    border: "border-l-purple-500",
    icon_color: "text-purple-500",
  },
  info: {
    label: "Info",
    icon: Info,
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
    border: "border-l-sky-500",
    icon_color: "text-sky-500",
  },
};

function AnnouncementsContent() {
  const { canCreateAnnouncements, canDeleteAnnouncement } = useRole();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Search states
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const fetchAnnouncements = useCallback(async () => {
    console.debug("[Announcements] Starting fetch");
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (priorityFilter) params.priority = priorityFilter;

      const res = await api.get("/announcements", { params });
      console.debug("[Announcements] Fetch successful:", res.data.items?.length || 0, "announcements");
      setAnnouncements(res.data.items || []);
    } catch (err: unknown) {
      console.error("[Announcements] Fetch failed:", err);
      setError("Failed to fetch notices from the department bulletin database.");
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  useEffect(() => {
    console.debug("[Announcements] Component mounted, fetching");
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this notice? This cannot be undone.")) return;
    try {
      console.debug("[Announcements] Deleting announcement:", id);
      await api.delete(`/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      console.error("[Announcements] Delete failed:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        alert(responseData?.detail || "Failed to delete notice.");
      } else {
        alert("An unexpected network error occurred.");
      }
    }
  };

  const filteredAnnouncements = announcements.filter((item) => {
    const searchLower = search.toLowerCase();
    return (
      item.title.toLowerCase().includes(searchLower) ||
      item.body.toLowerCase().includes(searchLower) ||
      item.author.toLowerCase().includes(searchLower)
    );
  });

  const showCreateBtn = canCreateAnnouncements();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Announcements</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Department notices, academic alerts, and important event briefs.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          {showCreateBtn && (
            <Link
              href="/announcements/create"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              Post Notice
            </Link>
          )}
          <button
            onClick={fetchAnnouncements}
            className="inline-flex items-center justify-center h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all cursor-pointer"
            title="Refresh announcements"
          >
            <RefreshCw className={`h-4.5 w-4.5 text-slate-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && announcements.length === 0 && (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Loading announcements...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex flex-col items-center justify-center py-16 text-red-500 bg-red-50/20 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/40 p-8">
          <AlertCircle className="h-8 w-8 mb-2" />
          <p className="text-sm font-semibold text-center">{error}</p>
          <p className="text-xs text-red-400 mt-2">Please check your connection and try again.</p>
          <button
            onClick={fetchAnnouncements}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search and Filters */}
      {!error && (
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search announcements..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-805 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
          <div className="w-full sm:w-48 shrink-0">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
            >
              <option value="">All Priorities</option>
              <option value="high">Urgent</option>
              <option value="medium">Event</option>
              <option value="info">Info</option>
            </select>
          </div>
        </div>
      )}

      {/* Content Area */}
      {!error && (
        <>
          {loading && announcements.length === 0 ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-32 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filteredAnnouncements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center p-6">
              <Megaphone className="h-12 w-12 text-slate-350 dark:text-slate-655 mb-3" />
              <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">No notices posted</h3>
              <p className="text-sm text-slate-505 dark:text-slate-500 mt-1 max-w-xs">
                There are no announcements currently published matching your criteria.
              </p>
            </div>
          ) : (
            /* Cards Grid */
            <div className="space-y-4">
              {filteredAnnouncements.map((item) => {
                const cfg = priorityConfig[item.priority] || priorityConfig.info;
                const PriorityIcon = cfg.icon;
                const allowedDelete = canDeleteAnnouncement(item.author);

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 ${cfg.border} shadow-sm p-6 hover:shadow-md transition-all duration-200 relative group`}
                  >
                    {/* Delete option */}
                    {allowedDelete && (
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="absolute top-4 right-4 p-2 text-slate-400 hover:text-red-500 dark:hover:text-red-400 bg-slate-50 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                        title="Delete notice"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}

                    <div className="flex items-start gap-4">
                      <div className="shrink-0 mt-0.5">
                        <PriorityIcon className={`h-5 w-5 ${cfg.icon_color}`} />
                      </div>
                      <div className="flex-1 min-w-0 pr-8 space-y-2">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100">{item.title}</h3>
                          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${cfg.badge}`}>
                            {cfg.label}
                          </span>
                        </div>
                        <p className="text-sm text-slate-605 dark:text-slate-400 leading-relaxed whitespace-pre-line">{item.body}</p>
                        
                        <div className="flex items-center gap-4 text-xs text-slate-400 dark:text-slate-500 pt-1">
                          <span className="font-semibold">{item.author}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(item.created_at).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function AnnouncementsPage() {
  return (
    <DashboardLayout>
      <AuthGuard>
        <AnnouncementsContent />
      </AuthGuard>
    </DashboardLayout>
  );
}
