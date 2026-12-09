import { createMiddleware } from "@tanstack/react-start";

// Local-only: no Base44, no real auth. Every request runs as a local dev user.
// Replace with real auth middleware before any production deployment.

const LOCAL_USER = {
  id: "local-dev",
  email: "dev@local.test",
  full_name: "Local Dev",
  role: "admin",
  is_admin: true,
};

// Function middleware: no-op — just passes through.
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => next(),
);

// Request middleware: no-op — just passes through.
export const base44RequestMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next }) => next(),
);

// Requires a "signed-in" user. Locally, always succeeds with LOCAL_USER.
export const requireUser = createMiddleware({ type: "function" }).server(
  async ({ next }) => next({ context: { user: LOCAL_USER } }),
);

// Route-level version — same behaviour.
export const requireUserRoute = createMiddleware({ type: "request" }).server(
  async ({ next }) => next({ context: { user: LOCAL_USER } }),
);
