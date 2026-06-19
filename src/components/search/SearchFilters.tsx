"use client";

import React from "react";
import { SlidersHorizontal, ArrowUpDown } from "lucide-react";

interface SearchFiltersProps {
  value: string;
  onChange: (val: string) => void;
}

export default function SearchFilters({ value, onChange }: SearchFiltersProps) {
  return (
    <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
      <div className="flex items-center gap-2 shrink-0">
        <SlidersHorizontal className="h-4 w-4 text-slate-400 dark:text-slate-500" />
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Sort By:</span>
      </div>

      <div className="relative flex items-center w-full sm:w-auto">
        <ArrowUpDown className="absolute left-3.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full sm:w-40 h-10 pl-9 pr-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all cursor-pointer appearance-none"
        >
          <option value="relevance">Relevance Rank</option>
          <option value="newest">Newest Added</option>
          <option value="oldest">Oldest Added</option>
        </select>
        <div className="absolute right-3.5 pointer-events-none flex items-center">
          <svg
            className="h-3 w-3 text-slate-400 dark:text-slate-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </div>
  );
}
