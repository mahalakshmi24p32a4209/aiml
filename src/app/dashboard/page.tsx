"use client";

import React from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import WelcomeCard from "@/components/dashboard/WelcomeCard";
import StatsCard from "@/components/dashboard/StatsCard";
import QuickSearch from "@/components/dashboard/QuickSearch";
import RecentActivity from "@/components/dashboard/RecentActivity";
import { BookOpen, Megaphone, CalendarCheck } from "lucide-react";

const STATS = [
  {
    title: "Total Resources",
    value: 142,
    subtext: "+8 added this week",
    icon: BookOpen,
    gradient: "bg-gradient-to-br from-indigo-500 to-blue-500",
    iconColor: "text-indigo-600 dark:text-indigo-400",
  },
  {
    title: "Announcements",
    value: 37,
    subtext: "3 new today",
    icon: Megaphone,
    gradient: "bg-gradient-to-br from-purple-500 to-pink-500",
    iconColor: "text-purple-600 dark:text-purple-400",
  },
  {
    title: "Upcoming Events",
    value: 5,
    subtext: "Next event in 3 days",
    icon: CalendarCheck,
    gradient: "bg-gradient-to-br from-emerald-500 to-teal-500",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
];

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Banner */}
        <WelcomeCard />

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {STATS.map((stat) => (
            <StatsCard key={stat.title} {...stat} />
          ))}
        </div>

        {/* Quick Search */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <QuickSearch />
        </div>

        {/* Recent Activity */}
        <RecentActivity />
      </div>
    </DashboardLayout>
  );
}
