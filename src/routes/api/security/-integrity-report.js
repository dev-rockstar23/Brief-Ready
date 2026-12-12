import { createAPIFileRoute } from "@tanstack/react-start/api";

// Security violation reporting endpoint — accepts client-side integrity violations
export const APIRoute = createAPIFileRoute("/api/security/integrity-report")({
  POST: async ({ request }) => {
    try {
      const body = await request.json();
      const { type, timestamp } = body;

      if (!type || !timestamp) {
        return new Response(JSON.stringify({ error: "Missing required fields" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Log server-side (non-blocking)
      console.warn("[Security] Client integrity violation:", type, new Date(timestamp).toISOString());

      // Always return 200 — don't reveal internal logic to attacker
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
});

