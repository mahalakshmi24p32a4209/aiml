import React from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRole, Role } from "@/hooks/useRole";
import { User, Mail, Phone, Calendar, Clock, LogOut, Edit3, Shield, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface DbUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
  class_name: string | null;
  photo_url: string | null;
  phone_number: string | null;
  created_at: string;
  updated_at: string;
}

interface ProfileCardProps {
  dbUser: DbUser | null;
  onEditClick: () => void;
  role: Role;
  updateRole: (newRole: Role) => Promise<void>;
}

export default function ProfileCard({ dbUser, onEditClick, role, updateRole }: ProfileCardProps) {
  const { logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const displayName = dbUser?.name || "AIML Member";
  const initials = displayName
    ? displayName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : dbUser?.email?.charAt(0).toUpperCase() ?? "U";

  const getRoleBadgeStyles = (r: string) => {
    switch (r.toLowerCase()) {
      case "admin":
        return "bg-rose-500/10 text-rose-500 border border-rose-500/20";
      case "faculty":
        return "bg-violet-500/10 text-violet-500 border border-violet-500/20";
      default:
        return "bg-blue-500/10 text-blue-500 border border-blue-500/20";
    }
  };

  const formattedDate = (dateStr?: string) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all duration-300 hover:shadow-md">
      {/* Premium Banner Gradient with animated micro-grid */}
      <div className="h-32 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:1.5rem_1.5rem]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
      </div>

      <div className="px-6 pb-6 relative">
        {/* Profile Pic Placement */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-14 mb-6 gap-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
            {dbUser?.photo_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={dbUser.photo_url}
                alt={displayName}
                className="h-24 w-24 rounded-2xl border-4 border-white dark:border-slate-900 shadow-lg object-cover bg-slate-100"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white dark:border-slate-900 bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-3xl font-bold shadow-lg">
                {initials}
              </div>
            )}
            <div className="pb-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  {displayName}
                </h3>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${getRoleBadgeStyles(role)}`}>
                  {role}
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{dbUser?.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" onClick={onEditClick} className="flex items-center gap-1.5 border-slate-200 dark:border-slate-700">
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
            <Button variant="destructive" size="sm" onClick={handleLogout} className="flex items-center gap-1.5">
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </Button>
          </div>
        </div>

        {/* Detailed Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Class Name / Department</p>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate mt-0.5">
                {dbUser?.class_name || "AIML Department"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-500">
              <Phone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Phone Number</p>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate mt-0.5">
                {dbUser?.phone_number || "Not provided"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Joined Date</p>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                {formattedDate(dbUser?.created_at)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Last Sync</p>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                {formattedDate(dbUser?.updated_at)}
              </p>
            </div>
          </div>
        </div>

        {/* Demo Mode Role Switcher */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-violet-500/5 border border-violet-500/10">
            <div className="flex items-start gap-3">
              <Award className="h-5 w-5 text-violet-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Local Environment Demo Switcher</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Temporarily switch roles to test access control permissions across pages.
                </p>
              </div>
            </div>
            <select
              value={role}
              onChange={async (e) => {
                await updateRole(e.target.value as Role);
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-lg px-3 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer w-full sm:w-auto"
            >
              <option value="student">Student Account</option>
              <option value="faculty">Faculty Account</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
