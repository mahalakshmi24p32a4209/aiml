"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AuthGuard from "@/components/auth/AuthGuard";
import ResourceGrid from "@/components/resources/ResourceGrid";
import ResourceSearch from "@/components/resources/ResourceSearch";
import ResourceFilters from "@/components/resources/ResourceFilters";
import { Resource } from "@/types/resource";
import api from "@/lib/api";
import { useRole } from "@/hooks/useRole";
import Link from "next/link";
import { PlusCircle, Loader2, AlertCircle } from "lucide-react";

function ResourcesContent() {
  const { role } = useRole();
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [unit, setUnit] = useState("");

  // Pagination
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 9;

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset page on search
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page when filter changes
  useEffect(() => {
    setPage(1);
  }, [subject, unit]);

  const fetchResources = useCallback(async () => {
    console.debug("[Resources] Starting fetch");
    setLoading(true);
    setError(null);
    try {
      const skip = (page - 1) * limit;
      const params: Record<string, string | number> = {
        skip,
        limit,
      };
      if (debouncedSearch) params.q = debouncedSearch;
      if (subject) params.subject = subject;
      if (unit) params.unit = unit;

      const res = await api.get("/resources", { params });
      console.debug("[Resources] Fetch successful:", res.data.items?.length || 0, "resources");
      setResources(res.data.items || []);
      setTotal(res.data.total);
    } catch (err: unknown) {
      console.error("[Resources] Fetch failed:", err);
      setError("Failed to fetch study resources from the API server.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, subject, unit, page]);

  useEffect(() => {
    console.debug("[Resources] Component mounted or dependencies changed, fetching");
    fetchResources();
  }, [fetchResources]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this resource?")) return;
    try {
      console.debug("[Resources] Deleting resource:", id);
      await api.delete(`/resources/${id}`);
      fetchResources();
    } catch (err: unknown) {
      console.error("[Resources] Delete failed:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        alert(responseData?.detail || "Failed to delete resource.");
      } else {
        alert("An unexpected error occurred.");
      }
    }
  };

  const handleClearFilters = () => {
    setSubject("");
    setUnit("");
    setSearch("");
  };

  const totalPages = Math.ceil(total / limit);
  const showCreateBtn = role === "admin" || role === "faculty";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Study Resources</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Curated notes, question banks, slides, and syllabus files for AIML courses.
          </p>
        </div>

        {showCreateBtn && (
          <Link
            href="/resources/create"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm shadow-indigo-600/20 transition-all self-start md:self-auto cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            Upload Resource
          </Link>
        )}
      </div>
      
      {/* Loading State */}
      {loading && resources.length === 0 && (
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Loading resources...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex flex-col items-center justify-center py-16 text-red-500 bg-red-50/20 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/40 p-8">
          <AlertCircle className="h-8 w-8 mb-2" />
          <p className="text-sm font-semibold text-center">{error}</p>
          <p className="text-xs text-red-400 mt-2">Please check your connection and try again.</p>
          <button
            onClick={fetchResources}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      {!loading && !error && resources.length > 0 && (
        <>


        {/* Search & Filters Controls */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
          <ResourceSearch value={search} onChange={setSearch} />
          <ResourceFilters
            subject={subject}
            setSubject={setSubject}
            unit={unit}
            setUnit={setUnit}
            onClear={handleClearFilters}
          />
        </div>

        {/* Resource Grid */}
        <ResourceGrid
          resources={resources}
          loading={loading}
          onDelete={handleDelete}
        />

        {/* Pagination Footer */}
        {!loading && !error && totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
            <span className="text-xs">
              Showing {resources.length} of {total} items
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none transition-all"
              >
                Previous
              </button>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 px-2">
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none transition-all"
              >
                Next
              </button>
            </div>
          </div>
        )}
        </>
      )}

      {/* Empty State */}
      {!loading && !error && resources.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center">
          <div className="bg-indigo-50 dark:bg-indigo-950/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 mb-4">
            <PlusCircle className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">No Resources Found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mt-2">
            {showCreateBtn
              ? "No study resources available yet. Start by uploading your first resource."
              : "No study resources are available yet. Check back later!"}
          </p>
          {showCreateBtn && (
            <Link
              href="/resources/create"
              className="mt-5 inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Upload First Resource
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <DashboardLayout>
      <AuthGuard>
        <ResourcesContent />
      </AuthGuard>
    </DashboardLayout>
  );
}
