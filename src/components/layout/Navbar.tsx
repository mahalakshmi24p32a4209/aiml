"use client";

import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Menu, LogOut, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { NotificationBell } from "@/components/notifications/NotificationBell";

interface NavbarProps {
  onMenuClick: () => void;
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [searchVal, setSearchVal] = useState("");

  // Convert pathname to descriptive title
  const getPageTitle = () => {
    switch (pathname) {
      case "/dashboard":
        return "Dashboard";
      case "/resources":
        return "Study Resources";
      case "/announcements":
        return "Announcements";
      case "/profile":
        return "User Profile";
      case "/search":
        return "Search System";
      default:
        return "AIML Connect";
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchVal.trim())}`);
      setSearchVal(""); // Clear value after navigation
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 px-6 backdrop-blur-md">
      {/* Left side: Hamburger (mobile) and title */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-500 dark:text-slate-400 lg:hidden cursor-pointer"
        >
          <Menu className="h-6 w-6" />
        </button>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 truncate">
          {getPageTitle()}
        </h1>
      </div>

      {/* Global Search Bar (middle) */}
      <div className="hidden md:flex flex-1 max-w-md mx-8">
        <form onSubmit={handleSearchSubmit} className="relative w-full flex items-center">
          <Search className="absolute left-3.5 h-4 w-4 text-slate-450 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search resources, events..."
            className="w-full h-9 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs text-slate-850 dark:text-slate-150 placeholder-slate-400 dark:placeholder-slate-550 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
          />
        </form>
      </div>

      {/* Right side: User Profile Metadata */}
      {user && (
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex flex-col items-end text-right">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {user.displayName || "AIML Member"}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500 max-w-[180px] truncate">
              {user.email}
            </span>
          </div>

          {/* Notification Bell */}
          <NotificationBell />

          {/* User profile dropdown trigger */}
          <div className="relative group py-2">
            <button className="flex items-center focus:outline-none">
              {user.photoURL ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.photoURL}
                  alt={user.displayName || "User"}
                  className="h-9 w-9 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                  {user.displayName ? user.displayName.charAt(0).toUpperCase() : user.email?.charAt(0).toUpperCase()}
                </div>
              )}
            </button>

            {/* Popover Dropdown Card on Hover */}
            <div className="absolute right-0 mt-2 w-48 origin-top-right rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 md:hidden">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {user.displayName || "AIML Member"}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors cursor-pointer text-left"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
