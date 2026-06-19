"use client";

import React, { useEffect, useState, use, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Class, ClassMember } from "@/types/class";
import { Resource } from "@/types/resource";
import api from "@/lib/api";
import { useRole } from "@/hooks/useRole";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import { 
  ArrowLeft, 
  School, 
  Users, 
  BookOpen, 
  Megaphone, 
  Trash2, 
  UserPlus, 
  ExternalLink, 
  Loader2, 
  AlertCircle
} from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  body?: string;
  description?: string;
  author: string;
  priority: string;
  created_at: string;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

type TabType = "announcements" | "resources" | "members";

export default function ClassDetailsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const classId = resolvedParams.id;

  const { role } = useRole();
  const { user } = useAuth();

  const [classInfo, setClassInfo] = useState<Class | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("announcements");
  
  // Data lists
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Loaders
  const [loadingClass, setLoadingClass] = useState(true);
  const [loadingTab, setLoadingTab] = useState(false);
  const [submittingMember, setSubmittingMember] = useState(false);
  
  // Errors
  const [classError, setClassError] = useState<string | null>(null);
  const [tabError, setTabError] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);

  // Add Member form state
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("student");

  // Fetch Core Class Metadata
  useEffect(() => {
    const fetchClassInfo = async () => {
      setLoadingClass(true);
      setClassError(null);
      try {
        const res = await api.get(`/classes/${classId}`);
        setClassInfo(res.data);
      } catch (err: unknown) {
        console.error("Error loading class details:", err);
        setClassError("Failed to load details for this class. You may not be a member or authorized.");
      } finally {
        setLoadingClass(false);
      }
    };
    if (classId) fetchClassInfo();
  }, [classId]);

  // Load Tab Data
  const loadTabData = useCallback(async () => {
    if (!classId) return;
    setLoadingTab(true);
    setTabError(null);
    try {
      if (activeTab === "members") {
        const res = await api.get(`/classes/${classId}/members`);
        setMembers(res.data.items);
      } else if (activeTab === "resources") {
        const res = await api.get(`/classes/${classId}/resources`);
        setResources(res.data.items);
      } else if (activeTab === "announcements") {
        const res = await api.get(`/classes/${classId}/announcements`);
        setAnnouncements(res.data.items);
      }
    } catch (err: unknown) {
      console.error(`Error loading ${activeTab}:`, err);
      setTabError(`Failed to fetch class ${activeTab}.`);
    } finally {
      setLoadingTab(false);
    }
  }, [classId, activeTab]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  // Check if current user has management permissions in this class
  // Management allowed for Admin, or Faculty member who is added as a 'faculty' in this class.
  const isClassManager = role === "admin" || (
    role === "faculty" && members.some(m => m.user_id === user?.uid && m.role_in_class === "faculty")
  );

  // Add Member
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;

    setSubmittingMember(true);
    setMemberError(null);
    try {
      await api.post(`/classes/${classId}/members`, {
        email: newMemberEmail.trim().toLowerCase(),
        role_in_class: newMemberRole,
      });
      setNewMemberEmail("");
      loadTabData();
    } catch (err: unknown) {
      console.error("Add member error:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        setMemberError(responseData?.detail || "Failed to add member to class.");
      } else {
        setMemberError("An unexpected error occurred.");
      }
    } finally {
      setSubmittingMember(false);
    }
  };

  // Remove Member
  const handleRemoveMember = async (memberId: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name || "this user"} from the class?`)) return;

    try {
      await api.delete(`/classes/${classId}/members/${memberId}`);
      loadTabData();
    } catch (err: unknown) {
      console.error("Remove member error:", err);
      alert("Failed to remove member. You may not have administrative privileges.");
    }
  };

  if (loadingClass) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Entering Class Portal...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (classError || !classInfo) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto space-y-4 text-center py-16">
          <div className="inline-flex bg-red-50 dark:bg-red-950/20 p-4 rounded-full text-red-500 border border-red-100 dark:border-red-900/30">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Access Denied</h3>
          <p className="text-sm font-semibold text-red-500">{classError || "Class not found"}</p>
          <Link
            href="/classes"
            className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:underline pt-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Classes
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Back Link */}
        <Link
          href="/classes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to classes
        </Link>

        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/80 p-6 md:p-8">
          <div className="absolute top-0 right-0 h-40 w-40 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/5 dark:to-purple-500/5 rounded-bl-full" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3.5 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400 self-start md:self-auto">
                <School className="h-9 w-9" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800 dark:text-slate-100">
                  {classInfo.class_name}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
                  {classInfo.description || "No description provided."}
                </p>
              </div>
            </div>

            {isClassManager && (
              <Link
                href={`/admin/classes/${classInfo.id}`}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all self-start md:self-auto cursor-pointer"
              >
                Class Settings Panel
              </Link>
            )}
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-slate-200 dark:border-slate-800/80 gap-6">
          {(["announcements", "resources", "members"] as TabType[]).map((tab) => {
            const isActive = activeTab === tab;
            const Icon = tab === "announcements" ? Megaphone : tab === "resources" ? BookOpen : Users;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 pb-3.5 text-sm font-bold border-b-2 transition-all cursor-pointer capitalize ${
                  isActive
                    ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {tab}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {tabError ? (
          <div className="p-6 text-center text-red-500">{tabError}</div>
        ) : loadingTab ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <p className="mt-3 text-xs font-medium">Syncing data...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* ANNOUNCEMENTS TAB */}
            {activeTab === "announcements" && (
              <div className="space-y-4">
                {announcements.length === 0 ? (
                  <div className="py-16 text-center bg-white dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/60 rounded-2xl p-6">
                    <Megaphone className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">No Announcements Posted</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Announcements sent to this class will appear on this board.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {announcements.map((ann) => {
                      const priorityColor =
                        ann.priority === "high"
                          ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-150 dark:border-red-900/30"
                          : ann.priority === "medium"
                          ? "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-150 dark:border-amber-900/30"
                          : "bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400 border-indigo-150 dark:border-indigo-900/30";

                      return (
                        <div
                          key={ann.id}
                          className="bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <h3 className="font-bold text-slate-800 dark:text-slate-100">{ann.title}</h3>
                            <span className={`px-2.5 py-0.5 rounded-full text-3xs font-extrabold uppercase border ${priorityColor}`}>
                              {ann.priority}
                            </span>
                          </div>
                          <p className="text-sm text-slate-650 dark:text-slate-350 leading-relaxed whitespace-pre-line">
                            {ann.body || ann.description}
                          </p>
                          <div className="flex items-center justify-between text-2xs text-slate-400 dark:text-slate-500 pt-3 border-t border-slate-100 dark:border-slate-800/50">
                            <span>Posted by: <span className="font-bold text-slate-650 dark:text-slate-400">{ann.author}</span></span>
                            <span>{new Date(ann.created_at).toLocaleDateString("en-IN", {
                              year: "numeric",
                              month: "short",
                              day: "numeric"
                            })}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* RESOURCES TAB */}
            {activeTab === "resources" && (
              <div>
                {resources.length === 0 ? (
                  <div className="py-16 text-center bg-white dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/60 rounded-2xl p-6">
                    <BookOpen className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">No Study Materials Shared</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      Faculty has not uploaded any study documents for this class group.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {resources.map((res) => (
                      <div
                        key={res.id}
                        className="bg-white dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-2">
                            {res.subject && (
                              <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-md text-3xs font-extrabold uppercase">
                                {res.subject}
                              </span>
                            )}
                            {res.unit && (
                              <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350 px-2 py-0.5 rounded-md text-3xs font-bold">
                                {res.unit}
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-1">{res.title}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {res.description || "No description provided."}
                          </p>
                        </div>
                        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/50 flex items-center justify-between">
                          <span className="text-3xs text-slate-400 dark:text-slate-500">By: {res.uploaded_by}</span>
                          <a
                            href={res.drive_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-2xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            Open Drive
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* MEMBERS TAB */}
            {activeTab === "members" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Member List */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Faculty Section */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      Faculty Enrolled
                    </h3>
                    <div className="bg-white dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/80 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/60">
                      {members.filter((m) => m.role_in_class === "faculty").length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs font-semibold">No faculty assigned.</div>
                      ) : (
                        members
                          .filter((m) => m.role_in_class === "faculty")
                          .map((m) => (
                            <div key={m.id} className="flex items-center justify-between p-4">
                              <div>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{m.name || "N/A"}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{m.email}</p>
                              </div>
                              {isClassManager && (
                                <button
                                  onClick={() => handleRemoveMember(m.id, m.name || m.email || "")}
                                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-450 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          ))
                      )}
                    </div>
                  </div>

                  {/* Students Section */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      Students Enrolled
                    </h3>
                    <div className="bg-white dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/80 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/60">
                      {members.filter((m) => m.role_in_class === "student").length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs font-semibold">No students enrolled.</div>
                      ) : (
                        members
                          .filter((m) => m.role_in_class === "student")
                          .map((m) => (
                            <div key={m.id} className="flex items-center justify-between p-4">
                              <div>
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{m.name || "N/A"}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{m.email}</p>
                              </div>
                              {isClassManager && (
                                <button
                                  onClick={() => handleRemoveMember(m.id, m.name || m.email || "")}
                                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-450 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Add Member panel (Class Managers only) */}
                {isClassManager && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      Enroll Class Member
                    </h3>
                    <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm space-y-4">
                      {memberError && (
                        <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-150 dark:border-red-900/40 text-red-650 dark:text-red-400 text-xs font-semibold rounded-xl">
                          {memberError}
                        </div>
                      )}

                      <form onSubmit={handleAddMember} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-550 dark:text-slate-450">User Email</label>
                          <input
                            type="email"
                            placeholder="e.g. student@aiml.edu"
                            value={newMemberEmail}
                            onChange={(e) => setNewMemberEmail(e.target.value)}
                            disabled={submittingMember}
                            className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-550 dark:text-slate-450 block">Class Role</label>
                          <select
                            value={newMemberRole}
                            onChange={(e) => setNewMemberRole(e.target.value)}
                            disabled={submittingMember}
                            className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs"
                          >
                            <option value="student">Student</option>
                            <option value="faculty">Faculty</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          disabled={submittingMember}
                          className="inline-flex w-full items-center justify-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                        >
                          {submittingMember ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Enrolling...
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3.5 w-3.5" />
                              Enroll Member
                            </>
                          )}
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
