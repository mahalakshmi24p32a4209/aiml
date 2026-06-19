"use client";

import React from "react";
import { SearchResponse } from "@/types/search";
import SearchResultCard from "./SearchResultCard";
import { Inbox, AlertCircle, HelpCircle, Loader2 } from "lucide-react";

interface SearchResultsProps {
  loading: boolean;
  error: string | null;
  response: SearchResponse | null;
  page: number;
  onPageChange: (page: number) => void;
  onRetry: () => void;
}

const COMMON_SUGGESTIONS = [
  "Machine Learning Notes",
  "Python Pandas",
  "AIML Hackathon",
  "Deep Learning Bootcamp",
  "NLP Lab",
  "Midterm Schedule",
];

export default function SearchResults({
  loading,
  error,
  response,
  page,
  onPageChange,
  onRetry,
}: SearchResultsProps) {
  // 1. Loading Skeleton Loader State
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 animate-pulse"
            >
              <div className="flex justify-between items-center">
                <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-md" />
              </div>
              <div className="space-y-2">
                <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-md" />
                <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded-md" />
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
                <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded-md" />
                <div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Error State
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center bg-red-50/20 dark:bg-red-950/10 border border-red-100 dark:border-red-900/40 rounded-2xl p-8 max-w-2xl mx-auto space-y-3">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Search Error Occurred</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{error}</p>
        <button
          onClick={onRetry}
          className="inline-flex h-9 px-4 items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm shadow-indigo-600/10"
        >
          Try Again
        </button>
      </div>
    );
  }

  // If no search is executed yet or response is empty
  if (!response) return null;

  const { items, total, has_more } = response;
  const totalPages = Math.ceil(total / 10);

  // 3. Empty State
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-2xl mx-auto space-y-4">
        <div className="bg-slate-100 dark:bg-slate-800/50 p-4 rounded-full">
          <Inbox className="h-10 w-10 text-slate-400 dark:text-slate-500" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">No results found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md">
            We couldn't find matches for your search. Try checking spelling, making keywords more general, or pick one of these popular terms:
          </p>
        </div>

        {/* Popular Suggestions Clickable Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-md pt-2">
          {COMMON_SUGGESTIONS.map((term) => (
            <button
              key={term}
              onClick={() => {
                // Find search bar and trigger input update
                const searchInput = document.querySelector("input[placeholder*='Search resources']") as HTMLInputElement;
                if (searchInput) {
                  // Simulate typing and submit
                  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
                    HTMLInputElement.prototype,
                    "value"
                  )?.set;
                  if (nativeInputValueSetter) {
                    nativeInputValueSetter.call(searchInput, term);
                    searchInput.dispatchEvent(new Event("input", { bubbles: true }));
                    // Trigger search submit by redirecting
                    const nextParams = new URLSearchParams(window.location.search);
                    nextParams.set("q", term);
                    nextParams.set("page", "1");
                    window.location.search = nextParams.toString();
                  }
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {term}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 4. Success State (List + Pagination)
  return (
    <div className="space-y-6">
      {/* Search statistics */}
      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
        Found {total} matching {total === 1 ? "item" : "items"}
      </div>

      {/* Grid items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((item) => (
          <SearchResultCard key={`${item.type}-${item.id}`} result={item} />
        ))}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-6 border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
          <span className="text-xs font-semibold">
            Showing {(page - 1) * 10 + 1} - {Math.min(page * 10, total)} of {total} items
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs font-bold text-slate-850 dark:text-slate-200 px-2">
              {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
