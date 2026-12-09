import { createContext, useContext, useCallback } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

// ---- authQuery -----------------------------------------------------------
// Shared TanStack Query options for the /me request.
// AuthGate.jsx calls context.queryClient.ensureQueryData(authQuery) in beforeLoad.
// AuthProvider resolves the same query in the browser.
// The query returns { user, error } — never throws — so the gate can distinguish
// "signed out" from "not registered" from "network error".

export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    try {
      const user = await base44.auth.me();
      return { user: user ?? null, error: null };
    } catch (err) {
      // The platform reports "user_not_registered" for a Base44 user who is not
      // an app user (invite-only apps). Pass this through so AuthGate can render
      // the not-registered screen instead of a plain sign-out redirect.
      if (err?.code === "user_not_registered" || err?.status === 403) {
        return {
          user: null,
          error: { type: "user_not_registered", message: err.message || "Access not granted" },
        };
      }
      return { user: null, error: null };
    }
  },
  staleTime: 60_000,
  retry: false,
});

// ---- AuthContext ----------------------------------------------------------

const AuthContext = createContext(null);

/**
 * AuthProvider resolves the visitor's session client-side.
 * Wrap the app's Outlet with this in __root.jsx (after the QueryClientProvider
 * that setupRouterSsrQueryIntegration attaches).
 */
export function AuthProvider({ children }) {
  const { data, isLoading, error: queryError, refetch } = useQuery(authQuery);

  const user = data?.user ?? null;
  const authError = data?.error ?? queryError ?? null;
  const isAuthenticated = Boolean(user);
  const isLoadingAuth = isLoading;

  const refresh = useCallback(() => refetch(), [refetch]);

  const logout = useCallback(async () => {
    try {
      await base44.auth.logout();
    } catch {
      // best-effort
    }
    // Hard reload so all cached queries are cleared.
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

/**
 * useAuth() — returns { user, isAuthenticated, isLoadingAuth, authError, refresh, logout, navigateToLogin }
 * user is the Base44 User object (role, email, full_name, …) or null.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
