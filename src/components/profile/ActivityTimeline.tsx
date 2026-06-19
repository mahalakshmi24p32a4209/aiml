import React from "react";
import { FileUp, Megaphone, Eye, BookOpen, UserCheck, UserPlus, LogIn, Activity } from "lucide-react";

interface UserActivity {
  id: string;
  user_id: string;
  action: string;
  created_at: string;
}

interface ActivityTimelineProps {
  activities: UserActivity[];
}

export default function ActivityTimeline({ activities }: ActivityTimelineProps) {
  const getIconAndColor = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes("uploaded resource")) {
      return { icon: FileUp, color: "bg-indigo-500/10 text-indigo-500 border border-indigo-500/20" };
    }
    if (act.includes("created announcement")) {
      return { icon: Megaphone, color: "bg-fuchsia-500/10 text-fuchsia-500 border border-fuchsia-500/20" };
    }
    if (act.includes("viewed resource")) {
      return { icon: Eye, color: "bg-blue-500/10 text-blue-500 border border-blue-500/20" };
    }
    if (act.includes("read announcement")) {
      return { icon: BookOpen, color: "bg-cyan-500/10 text-cyan-500 border border-cyan-500/20" };
    }
    if (act.includes("updated profile")) {
      return { icon: UserCheck, color: "bg-amber-500/10 text-amber-500 border border-amber-500/20" };
    }
    if (act.includes("registered")) {
      return { icon: UserPlus, color: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" };
    }
    if (act.includes("login") || act.includes("logged in")) {
      return { icon: LogIn, color: "bg-teal-500/10 text-teal-500 border border-teal-500/20" };
    }
    return { icon: Activity, color: "bg-slate-500/10 text-slate-500 border border-slate-500/20" };
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
      <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6">Recent Activity Timeline</h3>
      
      {activities.length === 0 ? (
        <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-sm">
          No activity logs recorded yet.
        </div>
      ) : (
        <div className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-4 space-y-6">
          {activities.map((activity) => {
            const { icon: IconComponent, color } = getIconAndColor(activity.action);
            return (
              <div key={activity.id} className="relative pl-6 transition-all duration-300 hover:translate-x-0.5">
                {/* Timeline dot */}
                <div className={`absolute -left-[17px] top-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-slate-900 ${color}`}>
                  <IconComponent className="h-4 w-4" />
                </div>
                
                {/* Content */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 pl-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {activity.action}
                  </p>
                  <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 font-medium">
                    {formatTime(activity.created_at)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
