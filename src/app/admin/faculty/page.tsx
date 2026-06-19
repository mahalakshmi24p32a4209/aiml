"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import { 
  GraduationCap, 
  Trash2, 
  ShieldAlert, 
  Search, 
  RefreshCw,
  ShieldCheck
} from "lucide-react";

interface DBUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
  class_name: string | null;
  is_active: boolean;
  created_at: string;
}

export default function FacultyManagementPage() {
  const { loading: roleLoading, isAdmin } = useRole();
  const [faculty, setFaculty] = useState<DBUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const fetchFaculty = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch only users with faculty role
      const res = await api.get("/admin/users", { params: { role: "faculty" } });
      setFaculty(res.data.items);
    } catch (err: unknown) {
      console.error("Error fetching faculty:", err);
      setError("Failed to retrieve faculty registry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin()) {
      fetchFaculty();
    }
  }, [isAdmin, fetchFaculty]);

  const handleDeleteFaculty = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to remove faculty member: ${email}?`)) {
      return;
    }
    setDeletingUserId(userId);
    try {
      await api.delete(`/admin/users/${userId}`);
      setFaculty((prev) => prev.filter((u) => u.id !== userId));
    } catch (err: unknown) {
      console.error("Error deleting faculty:", err);
      alert("Failed to delete faculty account.");
    } finally {
      setDeletingUserId(null);
    }
  };

  const filteredFaculty = faculty.filter((f) => {
    const searchLower = searchQuery.toLowerCase();
    const nameMatch = f.name?.toLowerCase().includes(searchLower) ?? false;
    const emailMatch = f.email.toLowerCase().includes(searchLower);
    return nameMatch || emailMatch;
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
              <GraduationCap className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              Faculty Management
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Manage faculty accounts, departments, and roles.
            </p>
          </div>
          <button
            onClick={fetchFaculty}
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
              placeholder="Search faculty by name or email..."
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
            <p className="text-sm text-slate-450">Loading faculty data...</p>
          </div>
        ) : filteredFaculty.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center p-6">
            <GraduationCap className="h-12 w-12 text-slate-350 dark:text-slate-650 mb-3" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">No faculty found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Try adjusting your search criteria or add new faculty from the User Registry.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/20 text-xs font-bold text-slate-450 uppercase tracking-wider">
                    <th className="py-4 px-6">Faculty Profile</th>
                    <th className="py-4 px-6">Department</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-800/60 text-sm">
                  {filteredFaculty.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-bold">
                            {item.name ? item.name.charAt(0).toUpperCase() : item.email.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="block font-bold text-slate-800 dark:text-slate-150">
                              {item.name || "Faculty Member"}
                            </span>
                            <span className="block text-xs text-slate-450 dark:text-slate-500 font-medium">
                              {item.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300 font-medium">
                        {item.class_name || <span className="text-slate-400 italic">Not Assigned</span>}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${item.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800' : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800'}`}>
                          {item.is_active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDeleteFaculty(item.id, item.email)}
                          disabled={deletingUserId === item.id}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer inline-flex items-center justify-center"
                          title="Remove faculty"
                        >
                          <Trash2 className={`h-4.5 w-4.5 ${deletingUserId === item.id ? "animate-pulse" : ""}`} />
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
