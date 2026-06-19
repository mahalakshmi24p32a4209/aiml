"use client";

import React from "react";
import { Resource } from "@/types/resource";
import ResourceCard from "./ResourceCard";
import { BookOpen } from "lucide-react";

interface ResourceGridProps {
  resources: Resource[];
  loading: boolean;
  onDelete?: (id: string) => void;
}

export default function ResourceGrid({ resources, loading, onDelete }: ResourceGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div 
            key={i} 
            className="h-[210px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between animate-pulse"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-5 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-8 w-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (resources.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-500 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8">
        <BookOpen className="h-12 w-12 mb-4 opacity-50 text-indigo-500" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No resources found</h3>
        <p className="text-xs mt-1 text-slate-500 dark:text-slate-400">
          Try expanding your search terms or clearing filters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {resources.map((resource) => (
        <ResourceCard 
          key={resource.id} 
          resource={resource} 
          onDelete={onDelete} 
        />
      ))}
    </div>
  );
}
