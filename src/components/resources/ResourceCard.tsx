"use client";

import React from "react";
import { Resource } from "@/types/resource";
import { useRole } from "@/hooks/useRole";
import { 
  ExternalLink, 
  Trash2, 
  Calendar, 
  Tag 
} from "lucide-react";
import Link from "next/link";

interface ResourceCardProps {
  resource: Resource;
  onDelete?: (id: string) => void;
}

export default function ResourceCard({ resource, onDelete }: ResourceCardProps) {
  const { role } = useRole();

  const formattedDate = new Date(resource.created_at).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const { canDeleteResource } = useRole();
  const isDeletable = canDeleteResource(resource.uploaded_by);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full group">
      {/* Subject Badge top accent */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500" />
      
      <div className="space-y-4">
        {/* Subject and Unit */}
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 px-2.5 py-1 rounded-full uppercase tracking-wider">
            {resource.subject}
          </span>
          <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-full">
            {resource.unit}
          </span>
        </div>

        {/* Title and Description */}
        <div className="space-y-2">
          <Link href={`/resources/${resource.id}`} className="block">
            <h4 className="text-base font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
              {resource.title}
            </h4>
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed min-h-[32px]">
            {resource.description || "No description provided."}
          </p>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 min-h-[24px]">
          {resource.tags.map((tag) => (
            <span 
              key={tag} 
              className="inline-flex items-center gap-1 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-400"
            >
              <Tag className="h-2.5 w-2.5 opacity-60" />
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
        {/* Upload Date */}
        <div className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
          <Calendar className="h-3.5 w-3.5" />
          {formattedDate}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isDeletable && onDelete && (
            <button
              onClick={() => onDelete(resource.id)}
              className="p-2 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 border border-transparent hover:border-red-100 dark:hover:border-red-900/40 transition-all cursor-pointer"
              title="Delete Resource"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}

          {/* Open Google Drive Resource */}
          <a
            href={resource.drive_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm shadow-indigo-600/10 transition-all"
          >
            <span>Open</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
