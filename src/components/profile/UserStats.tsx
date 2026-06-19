import React from "react";
import { Eye, BookOpen, UploadCloud, Megaphone, Users, FolderOpen, Volume2 } from "lucide-react";
import { Role } from "@/hooks/useRole";

interface UserStatsProps {
  role: Role;
  stats: Record<string, any> | null;
}

export default function UserStats({ role, stats }: UserStatsProps) {
  const renderStudentStats = () => {
    const viewed = stats?.resources_viewed ?? 0;
    const read = stats?.announcements_read ?? 0;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-blue-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 dark:bg-blue-500/20">
              <Eye className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Resources Viewed</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{viewed}</h4>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-cyan-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-500 dark:bg-cyan-500/20">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Announcements Read</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{read}</h4>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderFacultyStats = () => {
    const uploaded = stats?.resources_uploaded ?? 0;
    const created = stats?.announcements_created ?? 0;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-violet-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500 dark:bg-violet-500/20">
              <UploadCloud className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Resources Uploaded</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{uploaded}</h4>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-fuchsia-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-fuchsia-500/10 text-fuchsia-500 dark:bg-fuchsia-500/20">
              <Megaphone className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Announcements Created</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{created}</h4>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminStats = () => {
    const totalUsers = stats?.total_users ?? 0;
    const totalResources = stats?.total_resources ?? 0;
    const totalAnnouncements = stats?.total_announcements ?? 0;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-rose-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 dark:bg-rose-500/20">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Users</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{totalUsers}</h4>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-amber-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 dark:bg-amber-500/20">
              <FolderOpen className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Resources</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{totalResources}</h4>
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-emerald-500/5 transition-all duration-300 group-hover:scale-110" />
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20">
              <Volume2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Announcements</p>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{totalAnnouncements}</h4>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Key Statistics</h3>
      {role === "admin" && renderAdminStats()}
      {role === "faculty" && renderFacultyStats()}
      {role === "student" && renderStudentStats()}
    </div>
  );
}
