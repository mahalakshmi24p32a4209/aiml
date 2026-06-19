"use client";

import React, { useState, useEffect } from "react";
import { useNotifications } from "@/contexts/NotificationContext";
import DashboardLayout from "@/components/layout/DashboardLayout";
import AuthGuard from "@/components/auth/AuthGuard";
import { Bell, Check, X, AlertCircle, Loader } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";

export default function NotificationSettingsPage() {
  const {
    isSupported,
    permission,
    isSubscribed,
    loading,
    error,
    requestPermission,
    subscribe,
    unsubscribe,
    showNotification,
  } = useNotifications();

  const { user, initialized: authInitialized } = useAuth();

  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Helper to get Firebase token - waits for auth initialization
  const getFirebaseToken = async (): Promise<string | null> => {
    try {
      // Wait for auth to initialize
      let retries = 0;
      while (!auth.currentUser && retries < 10) {
        await new Promise(resolve => setTimeout(resolve, 100));
        retries++;
      }
      
      if (!auth.currentUser) {
        console.error("[Notifications] Auth not initialized after retries");
        return null;
      }
      
      return await auth.currentUser.getIdToken(true);
    } catch (error) {
      console.error("[Notifications] Failed to get Firebase token:", error);
      return null;
    }
  };

  // Fetch subscriptions
  useEffect(() => {
    if (permission === "granted" && authInitialized) {
      fetchSubscriptions();
    }
  }, [permission, authInitialized]);

  const fetchSubscriptions = async () => {
    try {
      // Wait for auth to initialize
      if (!authInitialized) {
        console.warn("[Notifications] Auth not initialized yet, skipping fetch");
        return;
      }

      setLoadingSubscriptions(true);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
      
      // Get Firebase token for authentication
      const token = await getFirebaseToken();
      if (!token) {
        setMessage({ type: "error", text: "Authentication required" });
        return;
      }
      
      const response = await fetch(`${apiUrl}/notifications/subscriptions`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setSubscriptions(data.subscriptions || []);
      }
    } catch (err) {
      console.error("Failed to fetch subscriptions:", err);
      setMessage({ type: "error", text: "Failed to load subscriptions" });
    } finally {
      setLoadingSubscriptions(false);
    }
  };

  const handleEnableNotifications = async () => {
    try {
      if (permission !== "granted") {
        const result = await requestPermission();
        if (result !== "granted") {
          setMessage({ type: "error", text: "Notification permission denied" });
          return;
        }
      }

      await subscribe();
      setMessage({ type: "success", text: "Notifications enabled successfully!" });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      fetchSubscriptions();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to enable notifications",
      });
    }
  };

  const handleDisableNotifications = async () => {
    try {
      await unsubscribe();
      setMessage({ type: "success", text: "Notifications disabled successfully!" });
      setSubscriptions([]);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to disable notifications",
      });
    }
  };

  const handleTestNotification = async () => {
    try {
      if (!authInitialized) {
        setMessage({ type: "error", text: "Authentication is initializing... please wait" });
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
      
      // Get Firebase token for authentication
      const token = await getFirebaseToken();
      if (!token) {
        setMessage({ type: "error", text: "Authentication required" });
        return;
      }
      
      const response = await fetch(`${apiUrl}/notifications/send-test`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setMessage({ type: "success", text: data.message });
      } else {
        const data = await response.json();
        setMessage({ type: "error", text: data.detail });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: "Failed to send test notification",
      });
    }
  };

  return (
    <DashboardLayout>
      <AuthGuard>
        <div className="max-w-2xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Bell className="text-blue-600 dark:text-blue-400" size={32} />
              <h1 className="text-3xl font-bold">Notification Settings</h1>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              Manage how you receive notifications from AIML Connect
            </p>
          </div>

          {/* Messages */}
          {message && (
            <div
              className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
                message.type === "success"
                  ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300"
                  : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300"
              }`}
            >
              {message.type === "success" ? (
                <Check size={20} />
              ) : (
                <AlertCircle size={20} />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-lg flex items-center gap-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300">
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          {!isSupported && (
            <div className="mb-6 p-4 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
              <p>
                Your browser does not support push notifications. Please use a modern
                browser like Chrome, Firefox, or Edge.
              </p>
            </div>
          )}

          {/* Current Status */}
          {isSupported && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Current Status</h2>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 dark:text-gray-300">Permission Status:</span>
                  <span
                    className={`flex items-center gap-2 font-medium ${
                      permission === "granted"
                        ? "text-green-600 dark:text-green-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {permission === "granted" ? (
                      <>
                        <Check size={18} /> Granted
                      </>
                    ) : (
                      <>
                        <X size={18} /> {permission || "Not requested"}
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-700 dark:text-gray-300">Subscription Status:</span>
                  <span
                    className={`flex items-center gap-2 font-medium ${
                      isSubscribed
                        ? "text-green-600 dark:text-green-400"
                        : "text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    {isSubscribed ? (
                      <>
                        <Check size={18} /> Active
                      </>
                    ) : (
                      <>
                        <X size={18} /> Inactive
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-700 dark:text-gray-300">Active Devices:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {loadingSubscriptions ? (
                      <Loader size={18} className="animate-spin" />
                    ) : (
                      subscriptions.length
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          {isSupported && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Actions</h2>

              <div className="space-y-3">
                {isSubscribed ? (
                  <>
                    <button
                      onClick={handleTestNotification}
                      disabled={loading}
                      className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
                    >
                      {loading ? <Loader size={18} className="animate-spin" /> : "Send Test Notification"}
                    </button>
                    <button
                      onClick={handleDisableNotifications}
                      disabled={loading}
                      className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
                    >
                      {loading ? <Loader size={18} className="animate-spin" /> : "Disable Notifications"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleEnableNotifications}
                    disabled={loading}
                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
                  >
                    {loading ? <Loader size={18} className="animate-spin" /> : "Enable Notifications"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Information */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
              About Browser Notifications
            </h3>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>✓ Receive notifications even when AIML Connect is closed</li>
              <li>✓ Get alerts for new resources, announcements, and class updates</li>
              <li>✓ Click notifications to quickly jump to the relevant page</li>
              <li>✓ Manage notification settings from your browser preferences</li>
            </ul>
          </div>

          {/* Subscriptions List */}
          {subscriptions.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 mt-6">
              <h2 className="text-xl font-semibold mb-4">Registered Devices</h2>

              <div className="space-y-3">
                {subscriptions.map((sub, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">Device {index + 1}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {sub.endpoint}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        Added: {new Date(sub.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div
                      className={`flex items-center gap-1 ${
                        sub.is_active
                          ? "text-green-600 dark:text-green-400"
                          : "text-gray-600 dark:text-gray-400"
                      }`}
                    >
                      {sub.is_active ? <Check size={20} /> : <X size={20} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </AuthGuard>
    </DashboardLayout>
  );
}
