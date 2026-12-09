import { createContext, useContext, useCallback } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";

// Local-only auth: always returns a local dev user, no network call.
const LOCAL_USER = {
  id: "local-dev",
  email: "dev@local.test",
  full_name: "Local Dev",
  role: "admin",
  is_admin: true,
};

// authQuery — shared TanStack Query options.
// AuthGate.jsx calls context.queryClient.ensureQueryData(authQuery) in beforeLoad.
export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => ({ user: LOCAL_USER, error: null }),
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { data, isLoading } = useQuery(authQuery);

  const user = data?.user ?? null;
  const authError = data?.error ?? null;
  const isAuthenticated = Boolean(user);
  const isLoadingAuth = isLoading;

  const refresh = useCallback(() => {}, []);

  const logout = useCallback(() => {
    // Local dev: nothing to do.
    window.location.href = "/login";
  }, []);

  const navigateToLogin = useCallback(() => {
    const returnTo = encodeURIComponent(window.location.href);
    window.location.href = `/login?returnTo=${returnTo}`;
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, isLoadingAuth, authError, refresh, logout, navigateToLogin }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
