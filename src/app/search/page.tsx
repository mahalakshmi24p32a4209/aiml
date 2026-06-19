"use client";

import React, { Suspense } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Search, BrainCircuit } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { SearchResponse, SearchType } from "@/types/search";
import SearchBar from "@/components/search/SearchBar";
import SearchFilters from "@/components/search/SearchFilters";
import SearchTabs from "@/components/search/SearchTabs";
import SearchResults from "@/components/search/SearchResults";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Extract query parameters
  const qParam = searchParams.get("q") || "";
  const typeParam = (searchParams.get("type") as SearchType) || "all";
  const sortParam = searchParams.get("sort") || "relevance";
  const pageParam = parseInt(searchParams.get("page") || "1", 10);

  const [response, setResponse] = React.useState<SearchResponse | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const executeSearch = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/search", {
        params: {
          q: qParam,
          type: typeParam,
          sort: sortParam,
          page: pageParam,
          limit: 10,
        },
      });
      setResponse(res.data);
    } catch (err: unknown) {
      console.error("Search API failed:", err);
      setError("Failed to retrieve search results. Check your connection or try again.");
    } finally {
      setLoading(false);
    }
  }, [qParam, typeParam, sortParam, pageParam]);

  React.useEffect(() => {
    executeSearch();
  }, [executeSearch]);

  const updateParams = (newParams: Record<string, string | number>) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, val]) => {
      if (val === "" || val === undefined || val === null) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, String(val));
      }
    });

    // Reset pagination to page 1 on search parameter edits
    if (newParams.q !== undefined || newParams.type !== undefined || newParams.sort !== undefined) {
      nextParams.set("page", "1");
    }

    router.push(`/search?${nextParams.toString()}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Desc */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Search className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            Universal Search
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Search across resources, announcements, events, and timetables with full-text search rankings.
          </p>
        </div>
      </div>

      {/* Search Bar & Filters Section */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="flex-1 max-w-2xl">
            <SearchBar
              value={qParam}
              onChange={(val) => updateParams({ q: val })}
            />
          </div>
          <div className="w-full md:w-auto">
            <SearchFilters
              value={sortParam}
              onChange={(val) => updateParams({ sort: val })}
            />
          </div>
        </div>

        {/* Tab Controls */}
        <SearchTabs
          activeTab={typeParam}
          onChange={(tab) => updateParams({ type: tab })}
        />
      </div>

      {/* Results Section */}
      <SearchResults
        loading={loading}
        error={error}
        response={response}
        page={pageParam}
        onPageChange={(page) => updateParams({ page })}
        onRetry={executeSearch}
      />
    </div>
  );
}

export default function SearchPage() {
  return (
    <DashboardLayout>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
            <BrainCircuit className="h-10 w-10 animate-pulse text-indigo-600 dark:text-indigo-400" />
            <p className="text-sm text-slate-500 dark:text-slate-400 animate-pulse">
              Setting up search context...
            </p>
          </div>
        }
      >
        <SearchContent />
      </Suspense>
    </DashboardLayout>
  );
}
