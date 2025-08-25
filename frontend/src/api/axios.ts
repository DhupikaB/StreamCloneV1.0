// src/api/axios.ts
import axios, { AxiosHeaders, InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/store/authStore";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8010";
console.log("[axios] BASE_URL =", API_BASE_URL);


function pickToken(): string | null {
  try {
    const z = useAuthStore.getState();
    if (z?.accessToken) return z.accessToken;

    const raw =
      localStorage.getItem("auth") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token");

    if (!raw) return null;
    if (raw.startsWith("ey")) return raw; // looks like a JWT
    return JSON.parse(raw)?.access_token ?? null;
  } catch {
    return null;
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: false,
});

// ---- Request interceptor -----------------------------------------------------
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Ensure config.headers is an AxiosHeaders instance
    if (!config.headers) config.headers = new AxiosHeaders();
    const headers = config.headers as AxiosHeaders;

    // Attach token
    const token = pickToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    // Only set Content-Type if caller didn't set it
    const hasCT = headers.has("Content-Type") || headers.has("content-type");
    if (!hasCT) {
      const isFormUrlEncoded =
        typeof window !== "undefined" && config.data instanceof URLSearchParams;
      const isFormData =
        typeof window !== "undefined" && config.data instanceof FormData;

      if (isFormUrlEncoded) {
        headers.set("Content-Type", "application/x-www-form-urlencoded");
      } else if (!isFormData) {
        // Let browser set boundary for FormData automatically
        headers.set("Content-Type", "application/json");
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ---- Response interceptor (401 -> logout) -----------------------------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      try {
        useAuthStore.getState().logout?.();
      } catch {}
      const p = window.location.pathname;
      if (!p.includes("/login") && !p.includes("/register")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
export { api };
