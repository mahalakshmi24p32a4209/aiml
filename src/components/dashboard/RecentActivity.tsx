import React from "react";
import { BookOpen, Megaphone, Clock } from "lucide-react";

interface ActivityItem {
  id: number;
  type: "resource" | "announcement";
  title: string;
  description: string;
  time: string;
  tag: string;
}

const ACTIVITY_ITEMS: ActivityItem[] = [
  {
    id: 1,
    type: "announcement",
    title: "Mid-Semester Exam Schedule Released",
    description: "The exam timetable for November 2025 has been published. Check the portal for room allocations.",
    time: "2 hours ago",
    tag: "Urgent",
  },
  {
    id: 2,
    type: "resource",
    title: "Machine Learning - Unit 4 Notes",
    description: "PDF notes on Neural Networks and Deep Learning uploaded by Dr. Prasad.",
    time: "5 hours ago",
    tag: "ML",
  },
  {
    id: 3,
    type: "announcement",
    title: "Workshop on Generative AI",
    description: "A hands-on workshop by the AIML Department on Prompt Engineering and LLMs on Dec 10.",
    time: "Yesterday",
    tag: "Event",
  },
  {
    id: 4,
    type: "resource",
    title: "Data Structures – Assignment 3",
    description: "Assignment 3 on Graph Algorithms is now available. Submission deadline: Dec 15.",
    time: "2 days ago",
    tag: "DS",
  },
  {
    id: 5,
    type: "announcement",
    title: "Library Extended Hours",
    description: "The department library will remain open until 10 PM during exam week.",
    time: "3 days ago",
    tag: "Info",
  },
];

const tagColors: Record<string, string> = {
  Urgent: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  Event:  "bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
  Info:   "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  ML:     "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  DS:     "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
};

export default function RecentActivity() {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Recent Activity</h3>
        <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold cursor-pointer hover:underline">
          View all
        </span>
      </div>

      {/* Activity List */}
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {ACTIVITY_ITEMS.map((item) => (
          <li key={item.id} className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
            {/* Icon bubble */}
            <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              item.type === "resource"
                ? "bg-emerald-100 dark:bg-emerald-950/40"
                : "bg-indigo-100 dark:bg-indigo-950/40"
            }`}>
              {item.type === "resource" ? (
                <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Megaphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {item.title}
                </p>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${tagColors[item.tag] ?? "bg-slate-100 text-slate-600"}`}>
                  {item.tag}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Timestamp */}
            <div className="shrink-0 flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              <Clock className="h-3 w-3" />
              {item.time}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
