"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, Loader2, X } from "lucide-react";
import api from "@/lib/api";

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
}

export default function SearchBar({ value, onChange }: SearchBarProps) {
  const [input, setInput] = useState(value);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync with prop value
  useEffect(() => {
    setInput(value);
  }, [value]);

  // Debounced suggestion fetch
  useEffect(() => {
    if (!input.trim() || input.length < 2) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get("/search/suggestions", {
          params: { q: input },
        });
        setSuggestions(res.data);
      } catch (err) {
        console.error("Suggestions fetch failed:", err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [input]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleSearchSubmit = (val: string) => {
    onChange(val);
    setShowDropdown(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        setInput(suggestions[activeIndex]);
        handleSearchSubmit(suggestions[activeIndex]);
      } else {
        handleSearchSubmit(input);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setShowDropdown(true);
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Escape") {
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  const handleClear = () => {
    setInput("");
    onChange("");
    setSuggestions([]);
    setShowDropdown(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="absolute left-4 h-5 w-5 text-slate-400 dark:text-slate-500 pointer-events-none" />
        <input
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setShowDropdown(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search resources, events, timetables..."
          className="w-full h-12 pl-12 pr-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all"
        />

        {/* Action icons (clear/loading) */}
        <div className="absolute right-3 flex items-center gap-1.5">
          {loading && <Loader2 className="h-4 w-4 text-slate-400 animate-spin" />}
          {input && (
            <button
              onClick={handleClear}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => handleSearchSubmit(input)}
            className="hidden sm:inline-flex h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold items-center justify-center transition-all cursor-pointer"
          >
            Search
          </button>
        </div>
      </div>

      {/* Autocomplete suggestions dropdown */}
      {showDropdown && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden py-1 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-3.5 py-1 text-2xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-slate-50 dark:border-slate-800/80 mb-1">
            Suggestions
          </div>
          <ul>
            {suggestions.map((suggestion, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li key={suggestion}>
                  <button
                    onClick={() => {
                      setInput(suggestion);
                      handleSearchSubmit(suggestion);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex w-full items-center px-4 py-2.5 text-sm font-medium text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400"
                        : "text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <Search className="h-4 w-4 mr-3 text-slate-400 dark:text-slate-550 shrink-0" />
                    <span className="truncate">{suggestion}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
