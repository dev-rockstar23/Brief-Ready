import { createMiddleware } from "@tanstack/react-start";
import { redirect } from "@tanstack/react-router";

// ── Auth Middleware ───────────────────────────────────────────────────────────
// Works in both local dev (localStorage auth) and Base44 platform.
// On the platform, Base44 injects user via platform headers.
// Locally, the user comes from our localStorage auth system.

// No-op function middleware — auth is handled per-route via requireUser below
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => next(),
);

// No-op request middleware
export const base44RequestMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next }) => next(),
);

// Requires authenticated user — checks context.getBase44() on platform,
// or accepts any call in local dev (auth is enforced client-side via AuthGate)
export const requireUser = createMiddleware({ type: "function" }).server(
  async ({ next, context }) => {
    // Try platform auth if available
    try {
      const base44 = context.getBase44?.();
      if (base44) {
        const user = await base44.auth.me();
        if (!user) {
          const err = new Error("Authentication required");
          err.status = 401;
          throw err;
        }
        return next({ context: { ...context, user } });
      }
    } catch (err) {
      // If it's an auth error, re-throw; otherwise (platform not available) continue
      if (err.status === 401) throw err;
    }
    return next();
  },
);

// Route-level auth middleware
export const requireUserRoute = createMiddleware({ type: "request" }).server(
  async ({ next, context }) => {
    try {
      const base44 = context.getBase44?.();
      if (base44) {
        const user = await base44.auth.me();
        if (!user) {
          return new Response(JSON.stringify({ error: "Authentication required" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }
      }
    } catch {
      // Platform not available in local dev — allow through
    }
    return next();
  },
);

// Admin-only middleware for sensitive routes
export const requireAdmin = createMiddleware({ type: "function" }).server(
  async ({ next, context }) => {
    // First require authentication
    try {
      const base44 = context.getBase44?.();
      if (base44) {
        const user = await base44.auth.me();
        if (!user) {
          throw redirect({ to: "/login", search: { returnTo: "/admin" } });
        }
        if (user.role !== "admin") {
          throw redirect({ to: "/dashboard" });
        }
        return next({ context: { ...context, user } });
      }
    } catch (err) {
      if (err.status === 401 || err.status === 302) throw err;
    }
    return next();
  },
);
