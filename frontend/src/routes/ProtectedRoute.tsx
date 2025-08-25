// src/routes/ProtectedRoute.tsx
import { ReactNode, useMemo } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";

type ProtectedRouteProps = {
  children: ReactNode;
};

function tokenExists(): boolean {
  try {
    // 1) Zustand store (live session)
    const z = useAuthStore.getState?.();
    if (z?.accessToken) return true;
    if (z?.isAuthenticated) return true;

    // 2) Local storage (after reload)
    const raw =
      localStorage.getItem("auth") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token");

    if (!raw) return false;
    if (raw.startsWith("ey")) return true; // looks like a JWT

    const parsed = JSON.parse(raw);
    return Boolean(parsed?.access_token);
  } catch {
    return false;
  }
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const location = useLocation();

  // Subscribe to store token so we re-evaluate when it changes
  const storeIsAuthed = useAuthStore((s) => s.isAuthenticated);
  const storeToken = useAuthStore((s) => s.accessToken);

  const authed = useMemo(() => {
    return Boolean(storeIsAuthed || storeToken || tokenExists());
  }, [storeIsAuthed, storeToken]);

  if (!authed) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
};
