"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNotifications } from "@/contexts/NotificationContext";
import { Bell } from "lucide-react";

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className = "" }: NotificationBellProps) {
  const router = useRouter();
  const { isSupported, permission, isSubscribed, loading, error } = useNotifications();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    // Listen for notification count updates
    const handleUnreadUpdate = (event: CustomEvent) => {
      setUnreadCount(event.detail.count || 0);
    };

    window.addEventListener("notification-update", handleUnreadUpdate as EventListener);
    return () => {
      window.removeEventListener("notification-update", handleUnreadUpdate as EventListener);
    };
  }, []);

  if (!isSupported) {
    return null;
  }

  const getStatusColor = () => {
    if (loading) return "text-gray-400";
    if (error || permission !== "granted") return "text-red-500";
    if (isSubscribed) return "text-green-500";
    return "text-yellow-500";
  };

  const getStatusTooltip = () => {
    if (loading) return "Initializing notifications...";
    if (error) return `Error: ${error}`;
    if (permission !== "granted") return "Notifications disabled";
    if (isSubscribed) return "Notifications enabled";
    return "Notifications not subscribed";
  };

  const handleBellClick = () => {
    router.push("/notifications/settings");
  };

  return (
    <div className="relative group">
      <button
        onClick={handleBellClick}
        className={`relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${getStatusColor()} ${className}`}
        aria-label="Notifications"
        disabled={loading}
      >
        <Bell size={20} />

        {/* Status Indicator */}
        <div
          className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
            isSubscribed && permission === "granted" ? "bg-green-500" : "bg-gray-400"
          }`}
        />

        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute right-0 mt-2 bg-gray-900 dark:bg-gray-700 text-white text-sm px-2 py-1 rounded shadow-lg whitespace-nowrap z-50 pointer-events-none">
          {getStatusTooltip()}
        </div>
      )}
    </div>
  );
}
