"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import Link from "next/link";
import { ArrowLeft, Megaphone } from "lucide-react";
import ClassSelector from "@/components/ClassSelector";

export default function CreateAnnouncementPage() {
  const { role, loading: roleLoading, isFaculty, isAdmin } = useRole();
  const router = useRouter();

  // Redirect student roles away to unauthorized page
  useEffect(() => {
    if (!roleLoading) {
      const isAuthorized = isFaculty() || isAdmin();
      if (!isAuthorized) {
        router.replace("/unauthorized");
      }
    }
  }, [roleLoading, isFaculty, isAdmin, router]);

  // Form State
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState("info");
  const [targetType, setTargetType] = useState<"all" | "class">("all");
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !body.trim() || !priority) {
      setError("Please fill in all required fields.");
      return;
    }

    // Validate audience selection
    if (targetType === "class" && selectedClasses.length === 0) {
      setError("Please select at least one class for targeted announcement.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        priority,
        target_type: targetType,
        class_ids: targetType === "class" ? selectedClasses : [],
      };

      await api.post("/announcements", payload);
      router.push("/announcements");
    } catch (err: unknown) {
      console.error("Error creating announcement:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        setError(responseData?.detail || "Failed to issue announcement. Please try again.");
      } else {
        setError("An unexpected network error occurred.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isAuthorized = isFaculty() || isAdmin();
  if (roleLoading || !isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <Megaphone className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-550 dark:text-slate-400">Verifying authorization context...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Back Link */}
        <Link
          href="/announcements"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Announcements
        </Link>

        {/* Title */}
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Post Announcement</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Broadcast a department-wide announcement or alert.
          </p>
        </div>

        {/* Form Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-150 dark:border-red-900/40 p-4 text-xs font-semibold text-red-600 dark:text-red-400 leading-relaxed">
                {error}
              </div>
            )}

            {/* Announcement Title */}
            <div className="space-y-1.5">
              <label htmlFor="title" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Schedule for Mid-Semester Exam"
                required
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-855 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Priority Option */}
            <div className="space-y-1.5">
              <label htmlFor="priority" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Priority Class <span className="text-red-500">*</span>
              </label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
              >
                <option value="info">Info (Default notices)</option>
                <option value="medium">Event (Workshops/Seminars)</option>
                <option value="high">Urgent (Deadlines/Exams)</option>
              </select>
            </div>

            {/* Announcement Message Body */}
            <div className="space-y-1.5">
              <label htmlFor="body" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Notice Body <span className="text-red-500">*</span>
              </label>
              <textarea
                id="body"
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write detail notice details here..."
                required
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-855 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all resize-y"
              />
            </div>

            {/* Audience Selection */}
            <div className="space-y-3">
              <label htmlFor="audience" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Who should receive this announcement? <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetType("all");
                      setSelectedClasses([]);
                    }}
                    className={`flex-1 h-10 px-4 rounded-xl border-2 text-sm font-semibold transition-all ${
                      targetType === "all"
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    All Classes
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetType("class")}
                    className={`flex-1 h-10 px-4 rounded-xl border-2 text-sm font-semibold transition-all ${
                      targetType === "class"
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    Select Classes
                  </button>
                </div>

                {/* Class Selector - Only show when "Select Classes" is chosen */}
                {targetType === "class" && (
                  <div className="pt-2">
                    <ClassSelector
                      value={selectedClasses}
                      onChange={setSelectedClasses}
                      placeholder="Choose classes to notify..."
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-150 dark:border-slate-800">
              <Link
                href="/announcements"
                className="inline-flex items-center justify-center h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center h-10 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-600/10 disabled:opacity-50 transition-all cursor-pointer"
              >
                {submitting ? "Posting..." : "Publish Announcement"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
