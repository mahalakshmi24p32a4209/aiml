"use client";

import React from "react";
import { FilterX } from "lucide-react";

interface ResourceFiltersProps {
  subject: string;
  setSubject: (val: string) => void;
  unit: string;
  setUnit: (val: string) => void;
  onClear: () => void;
}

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

export default function ResourceFilters({
  subject,
  setSubject,
  unit,
  setUnit,
  onClear,
}: ResourceFiltersProps) {
  const hasFilters = subject !== "" || unit !== "";

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
      {/* Subject Filter */}
      <select
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
      >
        <option value="">All Subjects</option>
        {SUBJECTS.map((sub) => (
          <option key={sub} value={sub}>
            {sub}
          </option>
        ))}
      </select>

      {/* Unit Filter */}
      <select
        value={unit}
        onChange={(e) => setUnit(e.target.value)}
        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
      >
        <option value="">All Units</option>
        {UNITS.map((u) => (
          <option key={u} value={u}>
            {u}
          </option>
        ))}
      </select>

      {/* Clear Button */}
      {hasFilters && (
        <button
          onClick={onClear}
          className="flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-dashed border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/10 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
        >
          <FilterX className="h-4 w-4" />
          Clear
        </button>
      )}
    </div>
  );
}
