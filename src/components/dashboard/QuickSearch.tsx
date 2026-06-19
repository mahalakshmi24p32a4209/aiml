"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";

export default function QuickSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full max-w-xl">
      <label htmlFor="quick-search" className="block text-sm font-bold text-slate-755 dark:text-slate-300 mb-2">
        Quick Search
      </label>
      <div className="relative flex items-center">
        <Search className="absolute left-3.5 h-5 w-5 text-slate-400 dark:text-slate-550 pointer-events-none" />
        <input
          id="quick-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search resources, announcements, events..."
          className="w-full h-11 pl-10 pr-24 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 dark:focus:border-indigo-500 transition-all"
        />
        <button
          type="submit"
          className="absolute right-2.5 h-7 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer"
        >
          Go
        </button>
      </div>
    </form>
  );
}
