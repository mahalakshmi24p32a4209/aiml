"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import Link from "next/link";
import { ArrowLeft, BrainCircuit } from "lucide-react";
import ClassSelector from "@/components/ClassSelector";

const SUBJECTS = [
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "Python",
  "Research Papers"
];

const UNITS = [
  "Unit 1",
  "Unit 2",
  "Unit 3",
  "Unit 4",
  "Unit 5"
];

export default function CreateResourcePage() {
  const { role, loading: roleLoading } = useRole();
  const router = useRouter();

  // Redirect student roles away
  useEffect(() => {
    if (!roleLoading && role === "student") {
      router.replace("/resources");
    }
  }, [role, roleLoading, router]);

  // Form State
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [unit, setUnit] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [description, setDescription] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [targetType, setTargetType] = useState<"all" | "class">("all");
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Simple validation
    if (!title.trim() || !subject || !unit || !driveUrl.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    // Validate audience selection
    if (targetType === "class" && selectedClasses.length === 0) {
      setError("Please select at least one class for targeted sharing.");
      return;
    }

    // URL validation
    try {
      new URL(driveUrl);
    } catch {
      setError("Please enter a valid Google Drive URL (starting with http:// or https://).");
      return;
    }

    setSubmitting(true);
    try {
      // Process tags
      const tags = tagsInput
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const payload = {
        title: title.trim(),
        subject,
        unit,
        tags,
        description: description.trim() || undefined,
        drive_url: driveUrl.trim(),
        target_type: targetType,
        class_ids: targetType === "class" ? selectedClasses : [],
      };

      await api.post("/resources", payload);
      router.push("/resources");
    } catch (err: unknown) {
      console.error("Error creating resource:", err);
      // Type-safe Axios check
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        setError(responseData?.detail || "Failed to create resource. Please try again.");
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (roleLoading || role === "student") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <BrainCircuit className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-500">Checking authorization context...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Back Link */}
        <Link
          href="/resources"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resource Library
        </Link>

        {/* Title */}
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Upload Study Resource</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Provide the document metadata and files URL.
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

            {/* Title */}
            <div className="space-y-1.5">
              <label htmlFor="title" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Backpropagation Math Guide"
                required
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Subject and Unit row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="subject" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                  Subject <span className="text-red-500">*</span>
                </label>
                <select
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
                >
                  <option value="">Select Subject</option>
                  {SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="unit" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                  Unit <span className="text-red-500">*</span>
                </label>
                <select
                  id="unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
                >
                  <option value="">Select Unit</option>
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Google Drive URL */}
            <div className="space-y-1.5">
              <label htmlFor="drive-url" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Google Drive URL <span className="text-red-500">*</span>
              </label>
              <input
                id="drive-url"
                type="url"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/.../view"
                required
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Tags */}
            <div className="space-y-1.5">
              <label htmlFor="tags" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Tags (comma separated)
              </label>
              <input
                id="tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="e.g. Calculus, Math, Backpropagation"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label htmlFor="description" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Description
              </label>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detail what students will learn from this study file..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all resize-y"
              />
            </div>

            {/* Audience Selection */}
            <div className="space-y-3">
              <label htmlFor="audience" className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                Who can see this resource? <span className="text-red-500">*</span>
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
                      placeholder="Choose classes that can see this resource..."
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-150 dark:border-slate-800">
              <Link
                href="/resources"
                className="inline-flex items-center justify-center h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center h-10 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-600/10 disabled:opacity-50 transition-all cursor-pointer"
              >
                {submitting ? "Uploading..." : "Save Resource"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
