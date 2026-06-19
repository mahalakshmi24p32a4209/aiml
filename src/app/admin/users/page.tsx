"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useRole, Role } from "@/hooks/useRole";
import api from "@/lib/api";
import { 
  Users, 
  Trash2, 
  ShieldAlert, 
  ShieldCheck, 
  Search, 
  RefreshCw,
  GraduationCap,
  UserCheck,
  Power
} from "lucide-react";

interface DBUser {
  id: string;
  name: string | null;
  email: string;
  role: Role;
  class_name: string | null;
  is_active: boolean;
  created_at: string;
}

export default function AdminPage() {
  const { role, loading: roleLoading, isAdmin } = useRole();
  const router = useRouter();

  // Redirect if not admin
  useEffect(() => {
    if (!roleLoading && !isAdmin()) {
      router.replace("/unauthorized");
    }
  }, [role, roleLoading, router, isAdmin]);

  // Page State
  const [users, setUsers] = useState<DBUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (roleFilter) params.role = roleFilter;
      
      const res = await api.get("/admin/users", { params });
      setUsers(res.data.items);
    } catch (err: unknown) {
      console.error("Error fetching users:", err);
      setError("Failed to retrieve user registry from the secure API server.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    if (isAdmin()) {
      fetchUsers();
    }
  }, [isAdmin, fetchUsers]);

  const handleRoleChange = async (userId: string, newRole: Role) => {
    setUpdatingUserId(userId);
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole });
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } catch (err: unknown) {
      console.error("Error updating user role:", err);
      alert("Failed to update user role custom claims.");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleStatusChange = async (userId: string, currentStatus: boolean) => {
    setUpdatingUserId(userId);
    try {
      await api.put(`/admin/users/${userId}/status`, { is_active: !currentStatus });
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, is_active: !currentStatus } : u))
      );
    } catch (err: unknown) {
      console.error("Error updating user status:", err);
      alert("Failed to update user status.");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to delete the user account: ${email}? This action is irreversible.`)) {
      return;
    }
    setDeletingUserId(userId);
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers((prevUsers) => prevUsers.filter((u) => u.id !== userId));
    } catch (err: unknown) {
      console.error("Error deleting user:", err);
      if (err && typeof err === "object" && "response" in err) {
        const responseData = (err as { response?: { data?: { detail?: string } } }).response?.data;
        alert(responseData?.detail || "Failed to delete user account.");
      } else {
        alert("An unexpected error occurred.");
      }
    } finally {
      setDeletingUserId(null);
    }
  };

  // Filtered Users list
  const filteredUsers = users.filter((u) => {
    const searchLower = searchQuery.toLowerCase();
    const nameMatch = u.name?.toLowerCase().includes(searchLower) ?? false;
    const emailMatch = u.email.toLowerCase().includes(searchLower);
    return nameMatch || emailMatch;
  });

  const getRoleBadgeStyle = (userRole: Role) => {
    switch (userRole) {
      case "admin":
        return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200 dark:border-red-900/40";
      case "faculty":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/40";
      default:
        return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/40";
    }
  };

  const getRoleIcon = (userRole: Role) => {
    switch (userRole) {
      case "admin":
        return <ShieldCheck className="h-4.5 w-4.5 text-red-500" />;
      case "faculty":
        return <UserCheck className="h-4.5 w-4.5 text-emerald-500" />;
      default:
        return <GraduationCap className="h-4.5 w-4.5 text-indigo-500" />;
    }
  };

  if (roleLoading || !isAdmin()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <Users className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-550 dark:text-slate-400">Verifying administrator rights...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">User Registry</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Manage member credentials, role delegation, and access scopes for AIML Connect.
            </p>
          </div>
          <button
            onClick={fetchUsers}
            disabled={loading}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-50 transition-all cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
          {/* Search bar */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-850 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          {/* Role selector filter */}
          <div className="w-full md:w-48 shrink-0">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
            >
              <option value="">All Roles</option>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Main Panel */}
        {error ? (
          <div className="flex flex-col items-center justify-center py-16 text-red-500 bg-red-50/20 dark:bg-red-950/10 rounded-2xl border border-red-100 dark:border-red-900/40 p-8">
            <ShieldAlert className="h-10 w-10 text-red-500 mb-3" />
            <p className="text-sm font-semibold">{error}</p>
            <button
              onClick={fetchUsers}
              className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm gap-4">
            <RefreshCw className="h-8 w-8 text-indigo-550 dark:text-indigo-400 animate-spin" />
            <p className="text-sm text-slate-450">Syncing registry...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center p-6">
            <Users className="h-12 w-12 text-slate-350 dark:text-slate-650 mb-3" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">No users found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              No registered members match the active filters or search terms.
            </p>
          </div>
        ) : (
          /* User Table card */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/20 text-xs font-bold text-slate-450 uppercase tracking-wider">
                    <th className="py-4 px-6">User Details</th>
                    <th className="py-4 px-6">Joined Date</th>
                    <th className="py-4 px-6">Authorization Role</th>
                    <th className="py-4 px-6 text-center">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-800/60 text-sm">
                  {filteredUsers.map((userItem) => (
                    <tr key={userItem.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                      {/* Name & Email */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                            {userItem.name ? userItem.name.charAt(0).toUpperCase() : userItem.email.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="block font-bold text-slate-800 dark:text-slate-150">
                              {userItem.name || "AIML Member"}
                            </span>
                            <span className="block text-xs text-slate-450 dark:text-slate-500 font-medium">
                              {userItem.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Joined Date */}
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 font-medium">
                        {new Date(userItem.created_at).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>

                      {/* Role Dropdown */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          {getRoleIcon(userItem.role)}
                          <select
                            value={userItem.role}
                            disabled={updatingUserId === userItem.id}
                            onChange={(e) => handleRoleChange(userItem.id, e.target.value as Role)}
                            className="bg-transparent border border-slate-200 dark:border-slate-800 text-xs font-bold py-1 px-2.5 rounded-lg text-slate-700 dark:text-slate-205 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                          >
                            <option value="student">Student</option>
                            <option value="faculty">Faculty</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                      </td>

                      {/* Status Toggle */}
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => handleStatusChange(userItem.id, userItem.is_active)}
                          disabled={updatingUserId === userItem.id}
                          className={`inline-flex items-center justify-center p-2 rounded-lg transition-all cursor-pointer ${
                            userItem.is_active 
                              ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/50" 
                              : "text-red-600 bg-red-50 hover:bg-red-100 dark:text-red-400 dark:bg-red-950/30 dark:hover:bg-red-900/50"
                          } disabled:opacity-50`}
                          title={userItem.is_active ? "Disable User" : "Enable User"}
                        >
                          <Power className={`h-4.5 w-4.5 ${updatingUserId === userItem.id ? "animate-pulse" : ""}`} />
                        </button>
                      </td>

                      {/* Delete action */}
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDeleteUser(userItem.id, userItem.email)}
                          disabled={deletingUserId === userItem.id}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer inline-flex items-center justify-center"
                          title="Delete user profile"
                        >
                          <Trash2 className={`h-4.5 w-4.5 ${deletingUserId === userItem.id ? "animate-pulse" : ""}`} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
