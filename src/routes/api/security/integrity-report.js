import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { auditLog, AUDIT_EVENTS } from "@/lib/security";

export const Route = createFileRoute("/api/security/integrity-report")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request, context }) => {
        try {
          const body = await request.json();
          const { type, details, timestamp, url, userAgent, violations, sessionId } = body;

          // Validate required fields
          if (!type || !timestamp) {
            return new Response(JSON.stringify({ error: "Missing required fields" }), {
              status: 400,
              headers: { "Content-Type": "application/json" },
            });
          }

          // Log to audit system
          await auditLog(AUDIT_EVENTS.UNAUTHORIZED_ACCESS, context, {
            securityEvent: true,
            violationType: type,
            details,
            clientTimestamp: timestamp,
            url,
            userAgent,
            violationCount: violations,
            sessionId,
          });

          // Return success (don't reveal internal logic)
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error("[Security] Integrity report error:", err);
          return new Response(JSON.stringify({ ok: true }), {
            status: 200, // Don't leak errors
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});