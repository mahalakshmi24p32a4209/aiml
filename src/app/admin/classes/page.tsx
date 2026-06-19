"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Class } from "@/types/class";
import api from "@/lib/api";
import { useRole } from "@/hooks/useRole";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  School, 
  PlusCircle, 
  Trash2, 
  Loader2, 
  Users, 
  Calendar,
  Settings,
  AlertCircle
} from "lucide-react";

export default function AdminClassesPage() {
  const { role, loading: roleLoading } = useRole();
  const router = useRouter();

  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roleLoading && role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [role, roleLoading, router]);

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/classes");
      setClasses(res.data.items);
    } catch (err: unknown) {
      console.error("Error loading admin classes:", err);
      setError("Failed to fetch classes from the API server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role === "admin") {
      fetchClasses();
    }
  }, [role, fetchClasses]);

  const handleDeleteClass = async (id: string, name: string) => {
    if (!confirm(`CAUTION: Are you sure you want to permanently delete the class "${name}"? All associated student memberships, resources, and announcements will be decoupled/removed.`)) return;

    try {
      await api.delete(`/classes/${id}`);
      fetchClasses();
    } catch (err: unknown) {
      console.error("Delete class error:", err);
      alert("Failed to delete class. Please check your network connection.");
    }
  };

  if (roleLoading || role !== "admin") {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Authorizing Admin Console...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Class Registry Control Center</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Admin console to monitor class groups, update descriptors, manage enrollments, and configure classrooms.
            </p>
          </div>

          <Link
            href="/classes/create"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all self-start md:self-auto cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Create Class
          </Link>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 text-slate-400">
            <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
            <p className="mt-4 text-sm font-medium">Syncing class list...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 text-red-500 bg-red-50/20 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/40 p-8">
            <p className="text-sm font-semibold">{error}</p>
            <button
              onClick={fetchClasses}
              className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : classes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center">
            <div className="bg-indigo-50 dark:bg-indigo-950/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 mb-4">
              <School className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">No Classes Registered</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mt-2">
              Start by setting up class pathways for your students and faculty.
            </p>
            <Link
              href="/classes/create"
              className="mt-5 inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add First Class
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-slate-800 text-slate-550 dark:text-slate-450 text-2xs font-extrabold uppercase tracking-widest bg-slate-50/50 dark:bg-slate-950/20">
                    <th className="py-4 px-6">Class Name</th>
                    <th className="py-4 px-6">Description</th>
                    <th className="py-4 px-6">Enrollment</th>
                    <th className="py-4 px-6">Created On</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                  {classes.map((cls) => {
                    const formattedDate = new Date(cls.created_at).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    });

                    return (
                      <tr key={cls.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-800 dark:text-slate-150">
                          <div className="flex items-center gap-2.5">
                            <School className="h-4 w-4 text-indigo-500" />
                            {cls.class_name}
                          </div>
                        </td>
                        <td className="py-4 px-6 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                          {cls.description || "N/A"}
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350">
                            <Users className="h-3.5 w-3.5" />
                            {cls.member_count ?? 0}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {formattedDate}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/admin/classes/${cls.id}`}
                              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-450 hover:text-indigo-600 rounded-xl transition-colors cursor-pointer"
                              title="Class Settings"
                            >
                              <Settings className="h-4 w-4" />
                            </Link>
                            <button
                              onClick={() => handleDeleteClass(cls.id, cls.class_name)}
                              className="p-2 hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-450 hover:text-red-550 rounded-xl transition-colors cursor-pointer"
                              title="Delete Class"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
