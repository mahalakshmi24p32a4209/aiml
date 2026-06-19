"use client";

import React from "react";
import { SearchResultItem, ResourceData, AnnouncementData, EventData, TimetableData } from "@/types/search";
import { 
  BookOpen, 
  Megaphone, 
  Calendar, 
  Clock, 
  ExternalLink, 
  MapPin, 
  User, 
  Award,
  AlertCircle
} from "lucide-react";

interface SearchResultCardProps {
  result: SearchResultItem;
}

export default function SearchResultCard({ result }: SearchResultCardProps) {
  const { type, score, title } = result;

  // Format Date strings into readable forms
  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Type Badges Styling
  const getTypeBadge = () => {
    switch (type) {
      case "resource":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-2xs font-bold rounded-lg bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30">
            <BookOpen className="h-3.5 w-3.5" />
            Resource
          </span>
        );
      case "announcement":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-2xs font-bold rounded-lg bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/30">
            <Megaphone className="h-3.5 w-3.5" />
            Announcement
          </span>
        );
      case "event":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-2xs font-bold rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
            <Calendar className="h-3.5 w-3.5" />
            Event
          </span>
        );
      case "timetable":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-2xs font-bold rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30">
            <Clock className="h-3.5 w-3.5" />
            Timetable
          </span>
        );
    }
  };

  // Specific Card Renderers
  const renderResource = (data: ResourceData) => {
    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold mb-1">
            <span>{data.subject}</span>
            <span>•</span>
            <span>{data.unit}</span>
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            {data.title}
          </h3>
          {data.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
              {data.description}
            </p>
          )}
        </div>

        {/* Tags */}
        {data.tags && data.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {data.tags.map((tag) => (
              <span 
                key={tag} 
                className="px-2 py-0.5 text-3xs font-extrabold tracking-wide uppercase bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-3xs font-semibold text-slate-400 dark:text-slate-500">
            <User className="h-3.5 w-3.5" />
            <span className="truncate max-w-[150px]">{data.uploaded_by}</span>
            <span>•</span>
            <span>{formatDate(data.created_at)}</span>
          </div>

          <a
            href={data.drive_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-white dark:text-indigo-450 text-xs font-bold transition-all shadow-sm shadow-indigo-650/10 dark:shadow-none cursor-pointer"
          >
            Open Resource
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    );
  };

  const renderAnnouncement = (data: AnnouncementData) => {
    // Priority badging
    const getPriorityBadge = (p: string) => {
      switch (p) {
        case "high":
          return "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/30";
        case "medium":
          return "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/30";
        default:
          return "bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/30";
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            {data.title}
          </h3>
          <span className={`px-2 py-0.5 text-3xs font-extrabold tracking-wide uppercase rounded border ${getPriorityBadge(data.priority)}`}>
            {data.priority} priority
          </span>
        </div>
        
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
          {data.body}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-3xs font-semibold text-slate-400 dark:text-slate-500">
            <User className="h-3.5 w-3.5" />
            <span className="truncate max-w-[150px]">{data.author}</span>
            <span>•</span>
            <span>{formatDate(data.created_at)}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderEvent = (data: EventData) => {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            {data.title}
          </h3>
          {data.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
              {data.description}
            </p>
          )}
        </div>

        {/* Event Date and Venue Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-450">
            <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>Event: {formatDate(data.event_date)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-450">
            <MapPin className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
            <span className="truncate">{data.venue}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderTimetable = (data: TimetableData) => {
    return (
      <div className="space-y-4">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 mb-1">
            {data.class_name || "AIML Class"}
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
            {data.subject}
          </h3>
        </div>

        {/* Timetable schedule info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-650 dark:text-slate-400">
            <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>{data.day_of_week}, {data.time_slot}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-650 dark:text-slate-400">
            <User className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
            <span className="truncate">{data.faculty_name}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="group relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300">
      {/* Top row with Type Badge & Search Score */}
      <div className="flex items-center justify-between gap-4 mb-4">
        {getTypeBadge()}
        {score < 1.0 && (
          <span className="flex items-center gap-1 text-3xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-550">
            <Award className="h-3 w-3 text-slate-400 dark:text-slate-500" />
            Match: {(score * 100).toFixed(0)}%
          </span>
        )}
      </div>

      {/* Adapts rendering depending on result type */}
      {type === "resource" && renderResource(result.data as ResourceData)}
      {type === "announcement" && renderAnnouncement(result.data as AnnouncementData)}
      {type === "event" && renderEvent(result.data as EventData)}
      {type === "timetable" && renderTimetable(result.data as TimetableData)}
    </div>
  );
}
