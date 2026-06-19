"use client";

import React from "react";
import { Search } from "lucide-react";

interface ResourceSearchProps {
  value: string;
  onChange: (val: string) => void;
}

export default function ResourceSearch({ value, onChange }: ResourceSearchProps) {
  return (
    <div className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search className="absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search by title, subject, tags..."
          className="w-full h-10 pl-10 pr-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
        />
        <kbd className="absolute right-3 hidden sm:inline-flex items-center rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
          /
        </kbd>
      </div>
    </div>
  );
}
