"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import { 
  Megaphone, 
  Trash2, 
  ShieldAlert, 
  Search, 
  RefreshCw,
  ShieldCheck,
  ExternalLink
} from "lucide-react";
import Link from "next/link";

interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  priority: string;
  created_at: string;
}

export default function AnnouncementModerationPage() {
  const { loading: roleLoading, isAdmin } = useRole();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/admin/announcements");
      setAnnouncements(res.data.items);
    } catch (err: unknown) {
      console.error("Error fetching announcements:", err);
      setError("Failed to retrieve announcements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin()) {
      fetchAnnouncements();
    }
  }, [isAdmin, fetchAnnouncements]);

  const handleDeleteAnnouncement = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete the announcement: "${title}"?`)) {
      return;
    }
    setDeletingId(id);
    try {
      await api.delete(`/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } catch (err: unknown) {
      console.error("Error deleting announcement:", err);
      alert("Failed to delete announcement.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredAnnouncements = announcements.filter((a) => {
    const searchLower = searchQuery.toLowerCase();
    return a.title.toLowerCase().includes(searchLower) || a.body.toLowerCase().includes(searchLower);
  });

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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Megaphone className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              Announcement Moderation
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Oversee and manage broadcasted messages across the platform.
            </p>
          </div>
          <button
            onClick={fetchAnnouncements}
            disabled={loading}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-50 transition-all cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search announcements by title or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center py-16 text-red-500 bg-red-50/20 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/40 p-8">
            <ShieldAlert className="h-10 w-10 text-red-500 mb-3" />
            <p className="text-sm font-semibold">{error}</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm gap-4">
            <RefreshCw className="h-8 w-8 text-indigo-550 dark:text-indigo-400 animate-spin" />
            <p className="text-sm text-slate-450">Loading announcements...</p>
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center p-6">
            <Megaphone className="h-12 w-12 text-slate-350 dark:text-slate-650 mb-3" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">No announcements found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Try adjusting your search criteria or wait for new announcements to be posted.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/20 text-xs font-bold text-slate-450 uppercase tracking-wider">
                    <th className="py-4 px-6">Announcement Info</th>
                    <th className="py-4 px-6">Posted Date</th>
                    <th className="py-4 px-6">Author</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-800/60 text-sm">
                  {filteredAnnouncements.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex flex-col">
                          <Link href={`/announcements/${item.id}`} className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1.5">
                            {item.title}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                          <span className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 max-w-xs mt-1">
                            {item.body || "No content provided."}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300 font-medium">
                        {new Date(item.created_at).toLocaleDateString(undefined, {
                          year: "numeric", month: "short", day: "numeric"
                        })}
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 text-xs font-mono">
                        {item.author}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDeleteAnnouncement(item.id, item.title)}
                          disabled={deletingId === item.id}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer inline-flex items-center justify-center"
                          title="Delete announcement"
                        >
                          <Trash2 className={`h-4.5 w-4.5 ${deletingId === item.id ? "animate-pulse" : ""}`} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
