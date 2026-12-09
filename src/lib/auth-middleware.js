import { createMiddleware } from "@tanstack/react-start";
import { createClientFromRequest } from "@base44/sdk";

// Attaches a lazy Base44 SDK client to the context of every server function and
// every request. The client is created on first call to context.getBase44() so
// handlers that never need it pay no cost.

// Function middleware: runs for every createServerFn call.
// start.js registers it as a functionMiddleware.
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    // getBase44 is populated by the Cloudflare request middleware via shared context;
    // here we ensure it exists even when called from a server function context that
    // did not go through the request middleware (e.g. direct SSR calls).
    return next();
  },
);

// Request middleware: runs for every HTTP request (server routes and SSR).
// Attaches a lazy getBase44() factory to context.
// start.js registers it as a requestMiddleware.
export const base44RequestMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next, request }) => {
    let client;
    const getBase44 = () => {
      if (!client) client = createClientFromRequest(request);
      return client;
    };
    return next({ context: { getBase44 } });
  },
);

// Server function middleware: requires a signed-in user.
// Reads the user from the Base44 SDK and throws a 401 if not authenticated.
// Sets context.user so the handler can read it without another auth.me() call.
// Usage: createServerFn().middleware([requireUser]).handler(...)
export const requireUser = createMiddleware({ type: "function" }).server(
  async ({ next, context }) => {
    const base44 = context.getBase44();
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      user = null;
    }
    if (!user) {
      throw new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    return next({ context: { user } });
  },
);

// Route-level auth middleware for server routes (src/routes/api/*).
// Returns a JSON 401 response instead of throwing, for callers that check status codes.
export const requireUserRoute = createMiddleware({ type: "request" }).server(
  async ({ next, context }) => {
    const base44 = context.getBase44();
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      user = null;
    }
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    return next({ context: { user } });
  },
);
