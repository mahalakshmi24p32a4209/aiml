/**
 * Service Worker for AIML Connect
 * Handles push notifications, installation, and activation
 */

const CACHE_NAME = "aiml-connect-v1";
const URLS_TO_CACHE = ["/"];

/**
 * Install Event
 * Caches essential files for offline functionality
 */
self.addEventListener("install", (event) => {
  console.log("[SW] Installing service worker...");

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Caching essential files");
      return cache.addAll(URLS_TO_CACHE);
    })
  );

  // Force immediate activation
  self.skipWaiting();
});

/**
 * Activate Event
 * Cleans up old caches and takes control of clients
 */
self.addEventListener("activate", (event) => {
  console.log("[SW] Activating service worker...");

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log(`[SW] Deleting old cache: ${cacheName}`);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );

  // Take control of all clients immediately
  self.clients.claim();
});

/**
 * Push Event
 * Handles incoming push notifications
 */
self.addEventListener("push", (event) => {
  console.log("[SW] Push notification received");
  console.log("[SW] Event data exists:", !!event.data);

  let notificationData = {
    title: "AIML Connect",
    body: "You have a new notification",
    icon: "/icon-192x192.png",
    badge: "/badge-72x72.png",
    tag: "aiml-notification",
    data: {
      action_url: "/dashboard",
    },
  };

  // Parse the push event data
  if (event.data) {
    try {
      const data = event.data.json();
      console.log("[SW] Successfully parsed push data:", JSON.stringify(data));
      notificationData = {
        ...notificationData,
        ...data,
      };
      console.log("[SW] Final notification data:", JSON.stringify(notificationData));
    } catch (error) {
      console.error("[SW] Failed to parse push data as JSON:", error);
      try {
        const text = event.data.text();
        console.log("[SW] Push data as text:", text);
        notificationData.body = text;
      } catch (textError) {
        console.error("[SW] Failed to read push data as text:", textError);
      }
    }
  } else {
    console.warn("[SW] No event data received in push event");
  }

  // Show the notification with error handling
  event.waitUntil(
    Promise.resolve()
      .then(() => {
        console.log("[SW] Calling showNotification with:", notificationData.title);
        return self.registration.showNotification(notificationData.title, {
          body: notificationData.body,
          icon: notificationData.icon,
          badge: notificationData.badge,
          tag: notificationData.tag,
          data: notificationData.data || {},
          requireInteraction: false,
          vibrate: [200, 100, 200],
          actions: [
            {
              action: "open",
              title: "Open",
              icon: "/icon-192x192.png",
            },
            {
              action: "close",
              title: "Close",
            },
          ],
        });
      })
      .then(() => {
        console.log("[SW] Notification displayed successfully");
      })
      .catch((error) => {
        console.error("[SW] Error displaying notification:", error);
        // Fallback: show a basic notification
        return self.registration.showNotification("AIML Connect", {
          body: "You have a new notification",
          icon: "/icon-192x192.png",
        });
      })
  );
});

/**
 * Notification Click Event
 * Handles user clicking on the notification
 */
self.addEventListener("notificationclick", (event) => {
  console.log("[SW] Notification clicked:", event.action);

  event.notification.close();

  const actionUrl = event.notification.data?.action_url || "/dashboard";

  if (event.action === "close") {
    return;
  }

  // Open or focus the application
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Check if AIML Connect is already open
      for (let client of clientList) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          return client.focus().then(() => {
            client.postMessage({
              type: "NOTIFICATION_CLICKED",
              payload: {
                url: actionUrl,
              },
            });
          });
        }
      }

      // If not open, open a new window
      if (clients.openWindow) {
        return clients.openWindow(actionUrl);
      }
    })
  );
});

/**
 * Notification Close Event
 * Logs when user dismisses a notification
 */
self.addEventListener("notificationclose", (event) => {
  console.log("[SW] Notification closed:", event.notification.tag);
});

/**
 * Fetch Event (optional)
 * Provides offline fallback for cached resources
 */
self.addEventListener("fetch", (event) => {
  // Only cache GET requests
  if (event.request.method !== "GET") {
    return;
  }

  // Don't cache API requests
  if (event.request.url.includes("/api/")) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      if (response) {
        return response;
      }

      return fetch(event.request).then((response) => {
        // Don't cache non-successful responses
        if (!response || response.status !== 200) {
          return response;
        }

        // Clone the response
        const responseToCache = response.clone();

        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      });
    })
  );
});

/**
 * Message Event
 * Handles messages from the main thread
 */
self.addEventListener("message", (event) => {
  console.log("[SW] Message received:", event.data);

  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

console.log("[SW] Service Worker loaded successfully");
