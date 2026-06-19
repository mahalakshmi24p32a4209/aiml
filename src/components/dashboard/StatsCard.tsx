import React from "react";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  subtext: string;
  icon: LucideIcon;
  gradient: string;
  iconColor: string;
}

export default function StatsCard({
  title,
  value,
  subtext,
  icon: Icon,
  gradient,
  iconColor,
}: StatsCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm hover:shadow-md transition-all duration-200 group">
      {/* Gradient top accent bar */}
      <div className={`absolute inset-x-0 top-0 h-1 rounded-t-2xl ${gradient}`} />

      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {title}
          </p>
          <p className="text-4xl font-extrabold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {value}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500">{subtext}</p>
        </div>

        <div className={`p-3 rounded-xl ${gradient} bg-opacity-10 flex items-center justify-center`}>
          <Icon className={`h-6 w-6 ${iconColor}`} />
        </div>
      </div>
    </div>
  );
}
