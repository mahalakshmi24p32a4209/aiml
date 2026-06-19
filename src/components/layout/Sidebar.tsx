"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { 
  BrainCircuit, 
  LayoutDashboard, 
  BookOpen, 
  Megaphone, 
  Search,
  User, 
  LogOut, 
  X,
  Users,
  PlusCircle,
  ShieldCheck,
  GraduationCap,
  BarChart,
  School
} from "lucide-react";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { role } = useRole();

  const menuItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Classes", href: "/classes", icon: School },
    { name: "Resources", href: "/resources", icon: BookOpen },
    { name: "Announcements", href: "/announcements", icon: Megaphone },
    { name: "Search", href: "/search", icon: Search },
    { name: "Profile", href: "/profile", icon: User },
  ];

  const adminMenuItems = [
    { name: "Admin Dashboard", href: "/admin", icon: ShieldCheck },
    { name: "Manage Classes", href: "/admin/classes", icon: School },
    { name: "Users", href: "/admin/users", icon: Users },
    { name: "Faculty", href: "/admin/faculty", icon: GraduationCap },
    { name: "Moderate Resources", href: "/admin/resources", icon: BookOpen },
    { name: "Moderate Announcements", href: "/admin/announcements", icon: Megaphone },
    { name: "Analytics", href: "/admin/analytics", icon: BarChart },
  ];

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const showAuthorActions = role === "faculty" || role === "admin";

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-64 flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="space-y-6">
          {/* Header Branding */}
          <div className="flex items-center justify-between">
            <Link 
              href="/dashboard" 
              onClick={onClose}
              className="flex items-center gap-3 group"
            >
              <div className="bg-indigo-600/10 p-2 rounded-xl border border-indigo-500/20 group-hover:bg-indigo-600/20 transition-all">
                <BrainCircuit className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-indigo-500 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                AIML Connect
              </span>
            </Link>
            
            {/* Mobile close button */}
            {onClose && (
              <button 
                onClick={onClose}
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-500 dark:text-slate-400 lg:hidden cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10 dark:shadow-indigo-900/20"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? "text-white" : "text-slate-500 dark:text-slate-400"}`} />
                  {item.name}
                </Link>
              );
            })}

            {/* Admin Section */}
            {role === "admin" && (
              <div className="pt-4 mt-4 border-t border-slate-150 dark:border-slate-800/80 space-y-1.5">
                <span className="px-4 text-2xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2">
                  Administration
                </span>
                {adminMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-4 py-2.5 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
                          : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-150"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Faculty/Admin Quick Actions Section */}
            {showAuthorActions && (
              <div className="pt-4 mt-4 border-t border-slate-150 dark:border-slate-800/80 space-y-1.5">
                <span className="px-4 text-2xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2">
                  Author Actions
                </span>
                
                <Link
                  href="/resources/create"
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-2.5 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                    pathname === "/resources/create"
                      ? "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-150"
                  }`}
                >
                  <PlusCircle className="h-4 w-4" />
                  Create Resource
                </Link>

                <Link
                  href="/announcements/create"
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-2.5 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                    pathname === "/announcements/create"
                      ? "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-150"
                  }`}
                >
                  <PlusCircle className="h-4 w-4" />
                  Create Announcement
                </Link>

                <Link
                  href="/classes/create"
                  onClick={onClose}
                  className={`flex items-center gap-3 px-4 py-2.5 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                    pathname === "/classes/create"
                      ? "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-150"
                  }`}
                >
                  <PlusCircle className="h-4 w-4" />
                  Create Class
                </Link>
              </div>
            )}
          </nav>
        </div>

        {/* Bottom Logout Button */}
        <div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all duration-200 cursor-pointer"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
