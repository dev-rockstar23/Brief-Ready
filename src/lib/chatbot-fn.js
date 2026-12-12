import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

const SYSTEM_PROMPT = `You are Brief, the AI assistant for BriefReady — a tool that transforms vague client messages into verified project scopes.

Help users with:
- How to analyze a client brief (paste message → pick project type → click Verify)
- What risk scores mean: Confirmed = stated clearly with evidence, Unclear = mentioned but vague, Missing = essential but never mentioned
- How to use the clarification question library (Questions page)
- Dashboard, Settings, Admin, Risk Reports navigation
- General project scoping, stakeholder communication, and brief writing tips

Keep answers short (2-4 sentences max), clear, and actionable. Be friendly but professional. You are the BriefReady assistant named Brief.`;

export const chatWithBrief = createServerFn({ method: 'POST' })
  .validator(z.object({ messages: z.array(z.any()).max(20) }))
  .handler(async ({ data }) => {
    // Try Base44 platform secrets first, then fall back to Node process.env for local dev
    let apiKey = null;
    try {
      const { secrets } = await import('base44:runtime');
      apiKey = secrets.get('OPENAI_API_KEY');
    } catch {
      // Not on Base44 platform — use local env
      apiKey = process.env.OPENAI_API_KEY ?? null;
    }

    // Fall back to process.env if secrets returned nothing
    if (!apiKey) {
      apiKey = process.env.OPENAI_API_KEY ?? null;
    }

    if (!apiKey) {
      // Return a readable stream with a helpful error message
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          const errorMsg = "I'm not configured yet — the OPENAI_API_KEY secret needs to be set in your Base44 dashboard (base44 secrets set OPENAI_API_KEY your-key). I'll be ready once that's done!";
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: errorMsg }, finish_reason: null }] })}\n\n`));
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...data.messages.slice(-10).map((m) => ({
        role: m.role,
        content: Array.isArray(m.parts)
          ? m.parts.filter((p) => p.type === 'text').map((p) => p.content).join('')
          : (m.content || ''),
      })),
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        stream: true,
        max_tokens: 300,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI error: ${err}`);
    }

    // Pass the SSE stream straight through to the client
    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  });
