import { createContext, useContext, useCallback } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

// authQuery — shared TanStack Query options.
// Reads the current session from localStorage via the base44 client.
export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    const user = await base44.auth.me();
    return { user: user ?? null, error: null };
  },
  staleTime: 1000 * 60 * 5, // 5 min
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery(authQuery);

  const user = data?.user ?? null;
  const authError = data?.error ?? null;
  const isAuthenticated = Boolean(user);
  const isLoadingAuth = isLoading;

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
  }, [queryClient]);

  const logout = useCallback(async () => {
    await base44.auth.logout();
    queryClient.setQueryData(["auth", "me"], { user: null, error: null });
    window.location.href = "/login";
  }, [queryClient]);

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
