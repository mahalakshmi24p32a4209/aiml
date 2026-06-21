"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";

interface NotificationContextType {
  isSupported: boolean;
  permission: NotificationPermission | null;
  isSubscribed: boolean;
  loading: boolean;
  registration: ServiceWorkerRegistration | null;
  requestPermission: () => Promise<NotificationPermission>;
  subscribe: (options?: SubscriptionOptions) => Promise<PushSubscription | null>;
  unsubscribe: () => Promise<boolean>;
  showNotification: (title: string, options?: NotificationOptions) => Promise<void>;
  subscriptionCount: number;
  error: string | null;
}

interface SubscriptionOptions {
  userVisibleOnly?: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

// Helper to get Firebase token
async function getFirebaseToken(): Promise<string | null> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return null;
    return await currentUser.getIdToken(true);
  } catch (error) {
    console.error("[Notifications] Failed to get Firebase token:", error);
    return null;
  }
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscriptionCount, setSubscriptionCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Initialize service worker and check notification support
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        // Check if browser supports notifications
        const supported =
          typeof window !== "undefined" &&
          ("serviceWorker" in navigator && "PushManager" in window);

        setIsSupported(supported);

        if (!supported) {
          console.warn("[Notifications] Browser does not support push notifications");
          setLoading(false);
          return;
        }

        // Register service worker
        if ("serviceWorker" in navigator) {
          try {
            const reg = await navigator.serviceWorker.register("/sw.js", {
              scope: "/",
            });
            setRegistration(reg);
            console.log("[Notifications] Service Worker registered successfully");
            console.log("[Notifications] SW active:", reg.active !== null);
            console.log("[Notifications] SW installing:", reg.installing !== null);
            console.log("[Notifications] SW waiting:", reg.waiting !== null);

            // Wait for service worker to become active
            await navigator.serviceWorker.ready;
            console.log("[Notifications] Service Worker is now active and ready");
          } catch (error) {
            console.error("[Notifications] Service Worker registration failed:", error);
            setError(`Service Worker registration failed: ${error instanceof Error ? error.message : String(error)}`);
          }
        }

        // Check current permission
        const currentPermission = Notification.permission;
        setPermission(currentPermission);

        // Check if already subscribed
        if (currentPermission === "granted" && "serviceWorker" in navigator) {
          try {
            const subscription = await navigator.serviceWorker.ready.then(
              (reg) => reg.pushManager.getSubscription()
            );
            setIsSubscribed(!!subscription);
          } catch (err) {
            console.error("[Notifications] Error checking existing subscription:", err);
          }
        }

        setLoading(false);
      } catch (err) {
        console.error("[Notifications] Initialization error:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
        setLoading(false);
      }
    };

    initializeNotifications();
  }, []);

  const requestPermission = async (): Promise<NotificationPermission> => {
    try {
      if (!isSupported) {
        throw new Error("Notifications not supported");
      }

      const result = await Notification.requestPermission();
      setPermission(result);
      console.log(`[Notifications] Permission: ${result}`);
      return result;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to request permission";
      console.error("[Notifications] Permission request error:", err);
      setError(errorMsg);
      throw err;
    }
  };

  const subscribe = async (
    options: SubscriptionOptions = { userVisibleOnly: true }
  ): Promise<PushSubscription | null> => {
    try {
      if (!isSupported || !registration) {
        throw new Error("Notifications not supported or not initialized");
      }

      if (permission !== "granted") {
        throw new Error("Notification permission not granted");
      }

      setLoading(true);

      // Get Firebase token for authentication
      const token = await getFirebaseToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }

      // Wait for service worker to be active
      const sw = await navigator.serviceWorker.ready;
      console.log("[Notifications] Service Worker is ready");

      // Get VAPID public key from backend
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
      const keyResponse = await fetch(`${apiUrl}/notifications/vapid-public-key`);
      if (!keyResponse.ok) {
        throw new Error(`Failed to fetch VAPID public key: ${keyResponse.status}`);
      }

      const { vapid_public_key } = await keyResponse.json();
      console.log("[Notifications] Received VAPID key (first 30 chars):", vapid_public_key?.substring(0, 30));

      // Subscribe to push notifications
      const subscription = await sw.pushManager.subscribe({
        userVisibleOnly: options.userVisibleOnly ?? true,
        applicationServerKey: urlBase64ToUint8Array(vapid_public_key) as BufferSource,
      });

      // Send subscription to backend with authentication
      const subscriptionData = {
        endpoint: subscription.endpoint,
        p256dh_key: arrayBufferToBase64(
          subscription.getKey("p256dh") as ArrayBuffer
        ),
        auth_key: arrayBufferToBase64(subscription.getKey("auth") as ArrayBuffer),
      };

      const response = await fetch(`${apiUrl}/notifications/subscribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(subscriptionData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Failed to subscribe on backend");
      }

      setIsSubscribed(true);
      console.log("[Notifications] Successfully subscribed to push notifications");
      return subscription;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Subscription failed";
      console.error("[Notifications] Subscription error:", err);
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const unsubscribe = async (): Promise<boolean> => {
    try {
      if (!isSupported) {
        throw new Error("Notifications not supported");
      }

      setLoading(true);

      // Get Firebase token for authentication
      const token = await getFirebaseToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }

      const sw = await navigator.serviceWorker.ready;
      const subscription = await sw.pushManager.getSubscription();
      
      if (!subscription) {
        throw new Error("Not currently subscribed");
      }

      // Notify backend with authentication
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
      const subscriptionData = {
        endpoint: subscription.endpoint,
        p256dh_key: arrayBufferToBase64(
          subscription.getKey("p256dh") as ArrayBuffer
        ),
        auth_key: arrayBufferToBase64(subscription.getKey("auth") as ArrayBuffer),
      };

      await fetch(`${apiUrl}/notifications/unsubscribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(subscriptionData),
      });

      // Unsubscribe locally
      await subscription.unsubscribe();
      setIsSubscribed(false);
      console.log("[Notifications] Successfully unsubscribed");
      return true;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unsubscribe failed";
      console.error("[Notifications] Unsubscribe error:", err);
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const showNotification = async (
    title: string,
    options?: NotificationOptions
  ): Promise<void> => {
    try {
      if (!isSupported) {
        throw new Error("Notifications not supported");
      }

      if (permission !== "granted") {
        throw new Error("Notification permission not granted");
      }

      if (!registration) {
        throw new Error("Service worker not initialized");
      }

      await registration.showNotification(title, options);
    } catch (err) {
      console.error("[Notifications] Failed to show notification:", err);
      throw err;
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        isSupported,
        permission,
        isSubscribed,
        loading,
        registration,
        requestPermission,
        subscribe,
        unsubscribe,
        showNotification,
        subscriptionCount,
        error,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return context;
}

// Utility functions
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
