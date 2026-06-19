"use client";

import React, { useEffect, useState, use } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Resource } from "@/types/resource";
import api from "@/lib/api";
import Link from "next/link";
import { 
  ArrowLeft, 
  ExternalLink, 
  Calendar, 
  Tag, 
  User, 
  BrainCircuit 
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ResourceDetailsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResource = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/resources/${id}`);
        setResource(res.data);
      } catch (err: unknown) {
        console.error("Error fetching resource details:", err);
        setError("Failed to load details for this study resource.");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchResource();
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-20 animate-pulse gap-4">
          <BrainCircuit className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-500">Loading document metadata...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !resource) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto space-y-4 text-center py-12">
          <p className="text-sm font-bold text-red-500">{error || "Resource not found"}</p>
          <Link
            href="/resources"
            className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Library
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const formattedDate = new Date(resource.created_at).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Back Link */}
        <Link
          href="/resources"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Resource Library
        </Link>

        {/* Details Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden p-6 sm:p-8 space-y-6">
          {/* Badges */}
          <div className="flex items-center gap-3">
            <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {resource.subject}
            </span>
            <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-full text-xs font-bold">
              {resource.unit}
            </span>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
            {resource.title}
          </h2>

          {/* Meta specs info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-slate-100 dark:border-slate-800 text-sm text-slate-650 dark:text-slate-400">
            <div className="flex items-center gap-2.5">
              <User className="h-4.5 w-4.5 text-indigo-500" />
              <span>
                Uploaded by: <span className="font-semibold text-slate-800 dark:text-slate-200">{resource.uploaded_by}</span>
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4.5 w-4.5 text-purple-500" />
              <span>
                Upload date: <span className="font-semibold text-slate-800 dark:text-slate-200">{formattedDate}</span>
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Description
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {resource.description || "No detailed description was provided for this study resource. You can access the document via the Google Drive link below."}
            </p>
          </div>

          {/* Tags */}
          {resource.tags.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Tags
              </h4>
              <div className="flex flex-wrap gap-2">
                {resource.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-450"
                  >
                    <Tag className="h-3 w-3 opacity-60" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Download Action */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
            <a
              href={resource.drive_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-650/10 hover:shadow-indigo-650/20 transition-all"
            >
              <ExternalLink className="h-4.5 w-4.5" />
              Open Google Drive Resource
            </a>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
