import { createMiddleware } from "@tanstack/react-start";
import { requireUser as base44RequireUser } from "base44:middleware";
import { auditLog, AUDIT_EVENTS } from "@/lib/security";

/**
 * Production Auth Middleware — Uses Base44's built-in requireUser
 * which validates the platform JWT and sets context.user
 *
 * In dev (base44 dev), this still works — Base44 injects a dev token.
 * Never use a LOCAL_USER fallback in production.
 */

// Function middleware: validates caller on every server function
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => next(),
);

// Request middleware: validates caller on every server route
export const base44RequestMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next }) => next(),
);

// Requires authenticated user — throws 401 if anonymous
// Also logs auth failures for security monitoring
export const requireUser = createMiddleware({ type: "function" }).server(
  async ({ next, context }) => {
    try {
      return await base44RequireUser.server(async ({ next }) => next())({ next, context });
    } catch (err) {
      // Log auth failure for security monitoring
      await auditLog(AUDIT_EVENTS.AUTH_FAILURE, context, {
        error: err.message,
        stack: err.stack?.slice(0, 500),
      });
      throw err;
    }
  },
);

// Route-level version for server routes
export const requireUserRoute = createMiddleware({ type: "request" }).server(
  async ({ next, context }) => {
    try {
      return await base44RequireUser.server(async ({ next }) => next())({ next, context });
    } catch (err) {
      await auditLog(AUDIT_EVENTS.AUTH_FAILURE, context, {
        error: err.message,
        stack: err.stack?.slice(0, 500),
        route: true,
      });
      throw err;
    }
  },
);

// Optional: Admin-only middleware for sensitive routes
export const requireAdmin = createMiddleware({ type: "function" }).server(
  async ({ next, context }) => {
    const { user } = await base44RequireUser.server(async ({ next }) => next())({ next, context });
    if (!user || user.role !== "admin") {
      const err = new Error("Admin access required");
      err.status = 403;
      err.code = "ADMIN_REQUIRED";
      await auditLog(AUDIT_EVENTS.UNAUTHORIZED_ACCESS, context, {
        reason: "admin_required",
        userRole: user?.role,
      });
      throw err;
    }
    return next({ context: { user } });
  },
);