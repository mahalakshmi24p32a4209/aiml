"use client";

import React, { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AuthGuard from "@/components/auth/AuthGuard";
import { useRole } from "@/hooks/useRole";
import api from "@/lib/api";
import ProfileCard from "@/components/profile/ProfileCard";
import UserStats from "@/components/profile/UserStats";
import ActivityTimeline from "@/components/profile/ActivityTimeline";
import EditProfileDialog from "@/components/profile/EditProfileDialog";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  stats: Record<string, unknown> | null;
}

interface UserActivity {
  id: string;
  user_id: string;
  action: string;
  created_at: string;
}

function ProfileContent() {
  const { role, updateRole } = useRole();
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const fetchProfileAndActivity = useCallback(async () => {
    console.debug("[Profile] Starting fetch");
    setLoading(true);
    setError(null);
    try {
      const [profileRes, activityRes] = await Promise.all([
        api.get("/users/me"),
        api.get("/users/activity"),
      ]);
      console.debug("[Profile] Fetch successful");
      setDbUser(profileRes.data);
      setActivities(activityRes.data);
    } catch (err: unknown) {
      console.error("[Profile] Fetch failed:", err);
      setError("Unable to retrieve profile information from the AIML database.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    console.debug("[Profile] Component mounted, fetching data");
    fetchProfileAndActivity();
  }, [fetchProfileAndActivity, role]); // Refetch when role toggles in demo mode

  const handleSaveProfile = async (updatedData: {
    name: string;
    phone_number: string | null;
    photo_url: string | null;
    class_name: string | null;
  }) => {
    try {
      console.debug("[Profile] Saving profile");
      const res = await api.put("/users/me", updatedData);
      setDbUser(res.data);
      
      // Refresh activity timeline
      const activityRes = await api.get("/users/activity");
      setActivities(activityRes.data);
      console.debug("[Profile] Save successful");
    } catch (err) {
      console.error("[Profile] Save failed:", err);
      throw err; // propagates to the dialog for display
    }
  };

  if (loading && !dbUser) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-center p-6 max-w-md mx-auto">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500 mb-4">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Failed to load profile</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">{error}</p>
        <Button onClick={fetchProfileAndActivity} className="flex items-center gap-1.5">
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-heading">User Profile Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your personal credentials, view your learning statistics, and track your history.
        </p>
      </div>

      {/* Profile Card */}
      <ProfileCard
        dbUser={dbUser}
        onEditClick={() => setIsEditDialogOpen(true)}
        role={role}
        updateRole={updateRole}
      />

      {/* Statistics section */}
      <UserStats role={role} stats={dbUser?.stats || null} />

      {/* Activity Timeline */}
      <ActivityTimeline activities={activities} />

      {/* Edit Profile Dialog */}
      <EditProfileDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onSave={handleSaveProfile}
        initialData={{
          name: dbUser?.name || "",
          phone_number: dbUser?.phone_number || "",
          photo_url: dbUser?.photo_url || "",
          class_name: dbUser?.class_name || "",
        }}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <DashboardLayout>
      <AuthGuard>
        <ProfileContent />
      </AuthGuard>
    </DashboardLayout>
  );
}
