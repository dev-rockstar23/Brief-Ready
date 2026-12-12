import { createAPIFileRoute } from "@tanstack/react-start/api";

const SYSTEM_PROMPT = `You are Brief, the AI assistant for BriefReady — a tool that transforms vague client messages into verified project scopes.
Help users with:
- How to analyze a client brief (paste message, pick project type, click Verify)
- Risk scores: Confirmed = stated clearly, Unclear = mentioned but vague, Missing = essential but never mentioned
- Clarification question library (Questions page), Dashboard, Settings, Admin navigation
- General project scoping and brief writing tips
Keep answers short (2-4 sentences), clear, and friendly.`;

export const APIRoute = createAPIFileRoute("/api/chatapi")({
  POST: async ({ request }) => {
    let apiKey = null;

    // Try Base44 secrets first, then Cloudflare env bindings, then Node process.env
    try {
      const { secrets } = await import("base44:runtime");
      apiKey = secrets.get("OPENAI_API_KEY");
    } catch {
      // not on platform
    }

    // Cloudflare Workers: env is available via import.meta.env or globalThis
    if (!apiKey) {
      try {
        // eslint-disable-next-line no-undef
        apiKey = import.meta.env?.OPENAI_API_KEY ?? null;
      } catch { /* */ }
    }

    // Node.js / local dev fallback
    if (!apiKey && typeof process !== "undefined") {
      apiKey = process.env?.OPENAI_API_KEY ?? null;
    }

    const { messages } = await request.json();

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "OPENAI_API_KEY not configured. Run: base44 secrets set OPENAI_API_KEY sk-..." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const payload = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content || "",
      })),
    ];

    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: payload,
        stream: true,
        max_tokens: 400,
        temperature: 0.7,
      }),
    });

    if (!upstream.ok) {
      const err = await upstream.text();
      return new Response(JSON.stringify({ error: err }), {
        status: upstream.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Stream the SSE response straight to the client
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  },
});
