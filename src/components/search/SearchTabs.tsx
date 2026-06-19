"use client";

import React from "react";
import { SearchType } from "@/types/search";
import { Layers, BookOpen, Megaphone, Calendar, Clock } from "lucide-react";

interface SearchTabsProps {
  activeTab: SearchType;
  onChange: (tab: SearchType) => void;
}

const TABS = [
  { id: "all", label: "All Items", icon: Layers },
  { id: "resources", label: "Resources", icon: BookOpen },
  { id: "announcements", label: "Announcements", icon: Megaphone },
  { id: "events", label: "Events", icon: Calendar },
  { id: "timetables", label: "Timetables", icon: Clock },
] as const;

export default function SearchTabs({ activeTab, onChange }: SearchTabsProps) {
  return (
    <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar scroll-smooth">
      <div className="flex gap-2 min-w-full pb-0.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:border-slate-200 dark:hover:border-slate-800"
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500"}`} />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
