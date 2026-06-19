"use client";

import React, { useEffect, useState, use, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Class, ClassMember } from "@/types/class";
import api from "@/lib/api";
import { useRole } from "@/hooks/useRole";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  School, 
  Users, 
  UserPlus, 
  Trash2, 
  Loader2, 
  Save, 
  Trash,
  AlertCircle
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AdminClassDetailSettingsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const classId = resolvedParams.id;

  const { role, loading: roleLoading } = useRole();
  const router = useRouter();

  // Class Metadata Form State
  const [classInfo, setClassInfo] = useState<Class | null>(null);
  const [className, setClassName] = useState("");
  const [description, setDescription] = useState("");
  
  // Class Members list
  const [members, setMembers] = useState<ClassMember[]>([]);

  // States
  const [loading, setLoading] = useState(true);
  const [savingClass, setSavingClass] = useState(false);
  const [submittingMember, setSubmittingMember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);

  // Add Member form state
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("student");

  useEffect(() => {
    if (!roleLoading && role !== "admin") {
      router.replace("/unauthorized");
    }
  }, [role, roleLoading, router]);

  const fetchClassDetails = useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    setError(null);
    try {
      const classRes = await api.get(`/classes/${classId}`);
      setClassInfo(classRes.data);
      setClassName(classRes.data.class_name);
      setDescription(classRes.data.description || "");

      const membersRes = await api.get(`/classes/${classId}/members`);
      setMembers(membersRes.data.items);
    } catch (err: unknown) {
      console.error("Error loading class config details:", err);
      setError("Failed to fetch class settings from the API server.");
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    if (role === "admin") {
      fetchClassDetails();
    }
  }, [role, fetchClassDetails]);

  // Handle Edit Class Info
  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      setError("Class name is required");
      return;
    }

    setSavingClass(true);
    setError(null);
    try {
      const res = await api.put(`/classes/${classId}`, {
        class_name: className.trim(),
        description: description.trim() || null,
      });
      setClassInfo(res.data);
      alert("Class details updated successfully.");
    } catch (err: unknown) {
      console.error("Update class error:", err);
      setError("Failed to update class details.");
    } finally {
      setSavingClass(false);
    }
  };

  // Delete Class
  const handleDeleteClass = async () => {
    if (!classInfo) return;
    if (!confirm(`CRITICAL: Are you sure you want to permanently delete the class "${classInfo.class_name}"? All student/faculty logs, shared resources mapping, and announcements mapping will be cleared. This action is irreversible.`)) return;

    try {
      await api.delete(`/classes/${classId}`);
      router.push("/admin/classes");
    } catch (err: unknown) {
      console.error("Delete error:", err);
      alert("Failed to delete class from server.");
    }
  };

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
      // Refresh members
      const membersRes = await api.get(`/classes/${classId}/members`);
      setMembers(membersRes.data.items);
    } catch (err: unknown) {
      console.error("Add member error:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        setMemberError(responseData?.detail || "Failed to add member.");
      } else {
        setMemberError("An unexpected network error occurred.");
      }
    } finally {
      setSubmittingMember(false);
    }
  };

  // Remove Member
  const handleRemoveMember = async (memberId: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name || "this user"} from this class?`)) return;

    try {
      await api.delete(`/classes/${classId}/members/${memberId}`);
      // Refresh members
      const membersRes = await api.get(`/classes/${classId}/members`);
      setMembers(membersRes.data.items);
    } catch (err: unknown) {
      console.error("Remove member error:", err);
      alert("Failed to remove member.");
    }
  };

  if (roleLoading || role !== "admin") {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Authorizing Admin Console...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32 text-slate-400">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
          <p className="mt-4 text-sm font-medium">Fetching class profile...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Back Link */}
        <Link
          href="/admin/classes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Class Registry
        </Link>

        {/* Heading */}
        <div className="flex items-center gap-4">
          <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400">
            <School className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Class Configuration</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Edit academic group description and modify faculty/student assignments.
            </p>
          </div>
        </div>

        {/* Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Settings Column */}
          <div className="lg:col-span-1 space-y-6">
            <h3 className="text-sm font-extrabold text-slate-450 dark:text-slate-500 uppercase tracking-widest">
              General Settings
            </h3>
            
            <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-6">
              <form onSubmit={handleUpdateClass} className="space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-150 dark:border-red-900/40 text-red-650 dark:text-red-400 text-xs font-semibold rounded-xl">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Class Name</label>
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    disabled={savingClass}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={savingClass}
                    className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingClass}
                  className="inline-flex w-full items-center justify-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  {savingClass ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </form>

              <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  onClick={handleDeleteClass}
                  className="inline-flex w-full items-center justify-center gap-2 h-10 px-4 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-650 dark:text-red-400 text-xs font-bold border border-red-200/50 dark:border-red-900/35 transition-all cursor-pointer"
                >
                  <Trash className="h-4 w-4" />
                  Delete Class Pathway
                </button>
              </div>
            </div>
          </div>

          {/* Members Column */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-sm font-extrabold text-slate-450 dark:text-slate-500 uppercase tracking-widest">
              Manage Enrolled Members ({members.length})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Member Addition Panel */}
              <div className="md:col-span-1 space-y-4">
                <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm space-y-4 sticky top-6">
                  <h4 className="text-xs font-extrabold text-slate-550 dark:text-slate-450 uppercase tracking-widest">
                    Add Member
                  </h4>
                  
                  {memberError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-150 dark:border-red-900/40 text-red-650 dark:text-red-400 text-3xs font-semibold rounded-xl">
                      {memberError}
                    </div>
                  )}

                  <form onSubmit={handleAddMember} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-3xs font-bold text-slate-550 dark:text-slate-450">User Email</label>
                      <input
                        type="email"
                        placeholder="e.g. email@aiml.edu"
                        value={newMemberEmail}
                        onChange={(e) => setNewMemberEmail(e.target.value)}
                        disabled={submittingMember}
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-3xs font-bold text-slate-550 dark:text-slate-450 block">Class Role</label>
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
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Enroll User
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </div>

              {/* Members List Table/List */}
              <div className="md:col-span-2 space-y-4">
                <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[460px] overflow-y-auto">
                    {members.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                        No members assigned yet.
                      </div>
                    ) : (
                      members.map((m) => (
                        <div key={m.id} className="flex items-center justify-between p-4 hover:bg-slate-50/40 dark:hover:bg-slate-950/5 transition-colors">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{m.name || "Unregistered"}</p>
                              <span className={`px-2 py-0.5 rounded-full text-4xs font-extrabold uppercase border ${
                                m.role_in_class === "faculty"
                                  ? "bg-purple-50 dark:bg-purple-950/20 text-purple-650 dark:text-purple-400 border-purple-250 dark:border-purple-900/30"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350 border-slate-250 dark:border-slate-700/50"
                              }`}>
                                {m.role_in_class}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{m.email}</p>
                          </div>
                          
                          <button
                            onClick={() => handleRemoveMember(m.id, m.name || m.email || "")}
                            className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/25 text-slate-450 hover:text-red-550 rounded-lg transition-colors cursor-pointer"
                            title="Remove Member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </DashboardLayout>
  );
}
