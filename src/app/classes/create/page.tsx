"use client";

import React, { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import api from "@/lib/api";
import { useRole } from "@/hooks/useRole";
import { useRouter } from "next/navigation";
import { School, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

export default function CreateClassPage() {
  const { role, loading: roleLoading } = useRole();
  const router = useRouter();

  const [className, setClassName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!roleLoading && role === "student") {
      router.replace("/unauthorized");
    }
  }, [role, roleLoading, router]);

  if (roleLoading || role === "student") {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Checking authorizations...</p>
        </div>
      </DashboardLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      setError("Class Name is required");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api.post("/classes", {
        class_name: className.trim(),
        description: description.trim() || null,
      });
      router.push("/classes");
    } catch (err: unknown) {
      console.error("Create class error:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        setError(responseData?.detail || "Failed to create class.");
      } else {
        setError("An unexpected network error occurred.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Back Link */}
        <Link
          href="/classes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to classes
        </Link>

        {/* Heading */}
        <div className="flex items-center gap-4">
          <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-2xl border border-indigo-150 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400">
            <School className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Create New Class</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add a new class group registry to connect and distribute resources.
            </p>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-150 dark:border-red-900/35 text-red-600 dark:text-red-400 text-sm font-semibold rounded-xl">
                {error}
              </div>
            )}

            {/* Class Name */}
            <div className="space-y-2">
              <label htmlFor="className" className="text-sm font-semibold text-slate-700 dark:text-slate-300 block">
                Class Name <span className="text-red-500">*</span>
              </label>
              <input
                id="className"
                type="text"
                placeholder="e.g. AIML 3A, AIML 4B"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                disabled={saving}
                className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-semibold text-slate-700 dark:text-slate-300 block">
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                placeholder="Briefly describe this class, subjects, or academic year..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={saving}
                className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/60">
              <Link
                href="/classes"
                className="inline-flex items-center justify-center h-10 px-5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400 text-sm font-bold transition-all cursor-pointer"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 h-10 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-bold shadow-sm shadow-indigo-600/25 transition-all cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Class...
                  </>
                ) : (
                  "Create Class"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
