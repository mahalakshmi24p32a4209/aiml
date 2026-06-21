"use client";

import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { X } from "lucide-react";

interface ClassItem {
  id: string;
  class_name: string;
  description?: string;
}

interface ClassSelectorProps {
  value: string[];
  onChange: (classIds: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function ClassSelector({
  value,
  onChange,
  disabled = false,
  placeholder = "Select classes...",
}: ClassSelectorProps) {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log("[ClassSelector] Fetching classes...");
        const response = await api.get("/classes");
        console.log("[ClassSelector] API Response:", response.data);
        
        const fetchedClasses = response.data.items || [];
        console.log("[ClassSelector] Parsed classes:", fetchedClasses);
        
        setClasses(fetchedClasses);
        
        if (fetchedClasses.length === 0) {
          const errorMsg = "No classes available. You may not be enrolled in any classes yet.";
          setError(errorMsg);
          console.warn("[ClassSelector]", errorMsg);
        } else {
          console.log(`[ClassSelector] Successfully loaded ${fetchedClasses.length} class(es)`);
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        console.error("[ClassSelector] Failed to fetch classes:", err);
        setError(`Failed to load classes: ${errorMsg}`);
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchClasses();
  }, []);

  const selectedClasses = classes.filter((c) => value.includes(c.id));
  const availableClasses = classes.filter(
    (c) =>
      !value.includes(c.id) &&
      c.class_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleClass = (classId: string) => {
    if (value.includes(classId)) {
      onChange(value.filter((id) => id !== classId));
    } else {
      onChange([...value, classId]);
    }
  };

  const removeClass = (classId: string) => {
    onChange(value.filter((id) => id !== classId));
  };

  return (
    <div className="space-y-2">
      {/* Selected Classes - Display as Badges */}
      {selectedClasses.length > 0 && (
        <div className="flex flex-wrap gap-2 pb-2">
          {selectedClasses.map((cls) => (
            <div
              key={cls.id}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
            >
              <span>[{cls.class_name}]</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeClass(cls.id)}
                  className="ml-1 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Dropdown Trigger & Menu */}
      <div className="relative">
        <button
          type="button"
          disabled={disabled || loading}
          onClick={() => setIsOpen(!isOpen)}
          className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all text-left flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className={selectedClasses.length === 0 ? "text-slate-400" : ""}>
            {selectedClasses.length === 0 ? placeholder : `${selectedClasses.length} class(es) selected`}
          </span>
          <svg
            className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 z-50 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg">
            {/* Search Input */}
            <div className="p-2 border-b border-slate-150 dark:border-slate-800">
              <input
                type="text"
                placeholder="Search classes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Available Classes or Error/Loading State */}
            <div className="max-h-48 overflow-y-auto">
              {loading ? (
                <div className="p-3 text-xs text-slate-500 dark:text-slate-400 text-center">
                  Loading classes...
                </div>
              ) : error && availableClasses.length === 0 && selectedClasses.length === 0 ? (
                <div className="p-3 text-xs text-red-600 dark:text-red-400 text-center bg-red-50 dark:bg-red-950/20">
                  {error}
                </div>
              ) : availableClasses.length > 0 ? (
                availableClasses.map((cls) => (
                  <label
                    key={cls.id}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                  >
                    <input
                      type="checkbox"
                      checked={value.includes(cls.id)}
                      onChange={() => toggleClass(cls.id)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {cls.class_name}
                      </div>
                      {cls.description && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {cls.description}
                        </div>
                      )}
                    </div>
                  </label>
                ))
              ) : (
                <div className="p-3 text-xs text-slate-500 dark:text-slate-400 text-center">
                  No more classes to select
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Close dropdown when clicking outside */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
