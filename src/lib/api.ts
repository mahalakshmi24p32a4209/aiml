import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from "axios";
import { auth } from "./firebase";

// Token cache
let cachedToken: string | null = null;
let tokenExpiryTime: number = 0;

// Configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 500; // ms
const AUTH_TIMEOUT = 10000; // 10 seconds timeout for auth initialization
const TOKEN_CACHE_DURATION = 3500000; // 58 minutes (Firebase tokens last 1 hour)

let authInitialized = false;
let authInitPromise: Promise<void> | null = null;

const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api",
  timeout: 30000,
});

/**
 * Get Firebase ID token with caching
 */
export async function getFirebaseToken(): Promise<string | null> {
  try {
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      console.debug("[API] No Firebase user logged in");
      return null;
    }

    // Check token cache
    const now = Date.now();
    if (cachedToken && tokenExpiryTime > now) {
      console.debug("[API] Using cached token");
      return cachedToken;
    }

    console.debug("[API] Fetching new Firebase token...");
    const token = await currentUser.getIdToken(true);
    
    cachedToken = token;
    tokenExpiryTime = now + TOKEN_CACHE_DURATION;
    
    console.debug("[API] Token fetched and cached");
    return token;
  } catch (error) {
    console.error("[API] Failed to get Firebase token:", error);
    cachedToken = null;
    return null;
  }
}

/**
 * Initialize auth state and signal when ready
 * This also pre-fetches the token if user is logged in to avoid 401s
 */
export async function waitForAuthInitialization(): Promise<void> {
  if (authInitialized) {
    console.debug("[API] Auth already initialized");
    return;
  }

  if (authInitPromise) {
    console.debug("[API] Waiting for existing auth initialization");
    return authInitPromise;
  }

  authInitPromise = new Promise((resolve) => {
    const timeoutId = setTimeout(() => {
      console.warn("[API] Auth initialization timeout - proceeding anyway");
      authInitialized = true;
      resolve();
    }, AUTH_TIMEOUT);

    const unsubscribe = auth.onAuthStateChanged(
      async (user) => {
        clearTimeout(timeoutId);
        console.debug("[API] Auth state changed:", user ? "user exists" : "no user");
        
        // Pre-fetch token if user is logged in to prevent 401s on first request
        if (user) {
          try {
            const token = await user.getIdToken(true);
            cachedToken = token;
            tokenExpiryTime = Date.now() + TOKEN_CACHE_DURATION;
            console.debug("[API] Token pre-fetched and cached on auth init");
          } catch (error) {
            console.error("[API] Failed to pre-fetch token on auth init:", error);
          }
        }
        
        authInitialized = true;
        unsubscribe();
        resolve();
      },
      (error) => {
        clearTimeout(timeoutId);
        console.error("[API] Auth state change error:", error);
        authInitialized = true;
        unsubscribe();
        resolve(); // Resolve anyway to unblock requests
      }
    );
  });

  return authInitPromise;
}

/**
 * Request interceptor: attach authorization header
 */
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    console.debug(`[API] ${config.method?.toUpperCase()} ${config.url}`);
    
    // Wait for auth to initialize
    await waitForAuthInitialization();
    
    // Try to get token
    const token = await getFirebaseToken();
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.debug("[API] Token attached");
    } else {
      // Fallback for demo/dev mode without Firebase
      if (typeof window !== "undefined") {
        const devRole = localStorage.getItem("aiml_user_role") || "student";
        const email = `${devRole}@aiml.edu`;
        config.headers.Authorization = `Bearer dev-token-${devRole}-${email}`;
        console.debug("[API] Dev token attached");
      }
    }
    
    return config;
  },
  (error) => {
    console.error("[API] Request interceptor error:", error);
    return Promise.reject(error);
  }
);

/**
 * Response interceptor: handle errors and automatic retry
 */
api.interceptors.response.use(
  (response: AxiosResponse) => {
    console.debug(`[API] ${response.status} ${response.config.method?.toUpperCase()} ${response.config.url}`);
    return response;
  },
  async (error: any) => {
    const config = error.config;
    const retries = config._retries || 0;

    console.error(
      `[API] Error (${retries + 1}/${MAX_RETRIES}):`,
      `${error.response?.status || "?"} ${error.response?.statusText || error.message}`
    );

    // Don't retry if no config or if exceeded max retries
    if (!config || retries >= MAX_RETRIES) {
      return Promise.reject(error);
    }

    // Retry on 401 (token expired) or network errors
    const shouldRetry =
      error.response?.status === 401 || // Token expired
      error.response?.status === 503 || // Service unavailable
      !error.response; // Network error

    if (shouldRetry) {
      config._retries = retries + 1;

      // Clear token cache on 401 to force refresh
      if (error.response?.status === 401) {
        console.debug("[API] Clearing token cache after 401");
        cachedToken = null;
        tokenExpiryTime = 0;
      }

      // Exponential backoff
      const delay = RETRY_DELAY * Math.pow(2, retries);
      console.debug(`[API] Retry after ${delay}ms`);
      
      await new Promise((resolve) => setTimeout(resolve, delay));
      
      return api.request(config);
    }

    return Promise.reject(error);
  }
);

export default api;
