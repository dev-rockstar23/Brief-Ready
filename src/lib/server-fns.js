import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { computeRisk } from "@/lib/risk";
import { PROJECT_TYPE_VALUES, projectTypeLabel } from "@/lib/projectTypes";
import {
  checkRateLimit,
  sanitizeForPrompt,
  auditLog,
  AUDIT_EVENTS,
  VALIDATION,
  CONTROL_CHARS,
} from "@/lib/security";

const CATEGORIES = ["scope", "timeline", "budget", "audience", "technical", "content", "design", "success"];

// ── Schema definitions ────────────────────────────────────────────────────────

const ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    requirements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
          status: { type: "string", enum: ["confirmed", "unclear", "missing"] },
          category: { type: "string", enum: CATEGORIES },
          why: { type: "string" },
          quotes: { type: "array", items: { type: "string" } },
        },
        required: ["title", "detail", "status", "category", "why", "quotes"],
      },
    },
  },
  required: ["summary", "requirements"],
};

const BRIEF_SCHEMA = {
  type: "object",
  properties: {
    brief: {
      type: "object",
      properties: {
        overview: { type: "string" },
        goals: { type: "array", items: { type: "string" } },
        scope_in: { type: "array", items: { type: "string" } },
        scope_out: { type: "array", items: { type: "string" } },
        timeline: { type: "string" },
        budget: { type: "string" },
        assumptions: { type: "array", items: { type: "string" } },
        success_metrics: { type: "array", items: { type: "string" } },
      },
      required: ["overview", "goals", "scope_in", "scope_out", "timeline", "budget", "assumptions", "success_metrics"],
    },
    deliverables: {
      type: "array",
      items: {
        type: "object",
        properties: { title: { type: "string" }, note: { type: "string" } },
        required: ["title", "note"],
      },
    },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          why: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
        },
        required: ["question", "why", "priority"],
      },
    },
  },
  required: ["brief", "deliverables", "questions"],
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const normalize = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const squash = (v) => normalize(v).toLowerCase().replace(/['']/g, "'");

function verifyQuotes(message, quotes) {
  const haystack = squash(message);
  return (Array.isArray(quotes) ? quotes : [])
    .map((q) => normalize(q))
    .filter((q) => q.length >= 3 && q.length <= 400)
    .map((quote) => ({ quote, verified: haystack.includes(squash(quote)) }));
}

// ── AI Provider Calls ─────────────────────────────────────────────────────────

async function callOpenAI(prompt, schema) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      response_format: {
        type: "json_schema",
        json_schema: { name: "response", strict: true, schema },
      },
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenAI ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = await res.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from OpenAI");
  return typeof content === "string" ? JSON.parse(content) : content;
}

async function callGemini(prompt, schema) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const systemInstructions =
    "You are a senior digital agency project manager. " +
    "Return only valid JSON that matches the requested schema. No markdown, no explanation.";

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstructions }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
    },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Gemini ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = await res.json();
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini");
  const clean = text.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
  return JSON.parse(clean);
}

async function callAI(prompt, schema) {
  try {
    return await callOpenAI(prompt, schema);
  } catch (openaiErr) {
    console.warn(`[AI] OpenAI failed (${openaiErr.message}), falling back to Gemini`);
    try {
      return await callGemini(prompt, schema);
    } catch (geminiErr) {
      throw new Error(
        `Both AI providers failed. OpenAI: ${openaiErr.message} | Gemini: ${geminiErr.message}`,
      );
    }
  }
}

// ── Server Functions ──────────────────────────────────────────────────────────

export const analyzeClientBrief = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      message: z.string().min(20).max(8000).refine(v => !CONTROL_CHARS.test(v), "Invalid characters"),
      projectType: z.enum(PROJECT_TYPE_VALUES),
    }),
  )
  .handler(async ({ data, context }) => {
    const userId = context.user?.id ?? "anonymous";
    const startTime = Date.now();

    // Rate limiting
    checkRateLimit(userId, "analyzeClientBrief");

    // Sanitize input for prompt injection
    const { sanitized: sanitizedMessage, injectionDetected } = sanitizeForPrompt(data.message);
    if (injectionDetected) {
      await auditLog(AUDIT_EVENTS.PROMPT_INJECTION_ATTEMPT, context, {
        projectType: data.projectType,
        originalLength: data.message.length,
        sanitizedLength: sanitizedMessage.length,
      });
    }

    const label = projectTypeLabel(data.projectType);

    const prompt = `You are a senior digital agency project manager. You turn vague client messages into verified requirements.

PROJECT TYPE: ${label}
CLIENT MESSAGE (verbatim, between the markers):
<<<MESSAGE
${sanitizedMessage}
MESSAGE>>>

Extract between 6 and 11 requirements this project must satisfy.

Rules for "status" (exactly one of):
- "confirmed": the message states it explicitly and unambiguously.
- "unclear": the message mentions it, but it is vague, undecided, contradictory or lacks the detail needed to start.
- "missing": essential for a ${label} project, but the message never mentions it.

Rules for "quotes":
- For confirmed and unclear requirements copy 1 to 2 short phrases VERBATIM from the client message (3 to 25 words each). Character for character, including the client's own typos and casing. Never paraphrase, never merge two sentences, never invent text.
- For missing requirements return an empty array.

Other fields:
- "title": at most 8 words, a plain requirement statement, e.g. "Launch date is fixed".
- "detail": 1 to 2 sentences describing what must be true for this requirement to be satisfied.
- "why": one sentence on what goes wrong if this is not resolved before work starts.
- "category": one of ${CATEGORIES.join(", ")}.
- "summary": two neutral factual sentences describing the request.

Never repeat the same requirement twice. Order requirements confirmed first, then unclear, then missing. Return JSON only.`;

    const parsed = await callAI(prompt, ANALYSIS_SCHEMA);

    const seen = new Set();
    const requirements = (parsed.requirements ?? [])
      .slice(0, 14)
      .map((r, index) => {
        const evidence = verifyQuotes(data.message, r.quotes);
        const hasEvidence = evidence.some((e) => e.verified);
        let status = ["confirmed", "unclear", "missing"].includes(r.status) ? r.status : "unclear";
        if (status !== "missing" && !hasEvidence) status = "unclear";
        return {
          id: `r${index + 1}`,
          title: normalize(r.title).slice(0, 160) || "Untitled requirement",
          detail: normalize(r.detail).slice(0, 600),
          category: CATEGORIES.includes(r.category) ? r.category : "scope",
          status,
          why: normalize(r.why).slice(0, 400),
          evidence: status === "missing" ? [] : evidence,
        };
      })
      .filter((r) => {
        const key = r.title.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    const result = {
      summary: normalize(parsed.summary).slice(0, 600),
      requirements,
      risk: computeRisk(data.message, requirements),
    };

    // Audit log success
    await auditLog(AUDIT_EVENTS.BRIEF_ANALYZED, context, {
      projectType: data.projectType,
      requirementsCount: requirements.length,
      riskScore: result.risk?.score,
      riskLevel: result.risk?.level,
      injectionDetected,
      durationMs: Date.now() - startTime,
    });

    return result;
  });

export const generateProjectBrief = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      message: z.string().min(20).max(8000).refine(v => !CONTROL_CHARS.test(v), "Invalid characters"),
      projectType: z.enum(PROJECT_TYPE_VALUES),
      requirements: z
        .array(
          z.object({
            title: z.string().max(200),
            detail: z.string().max(700),
            status: z.enum(["confirmed", "unclear", "missing"]),
            category: z.string().max(40),
          }),
        )
        .max(20),
    }),
  )
  .handler(async ({ data, context }) => {
    const userId = context.user?.id ?? "anonymous";
    const startTime = Date.now();

    checkRateLimit(userId, "generateProjectBrief");

    const { sanitized: sanitizedMessage, injectionDetected } = sanitizeForPrompt(data.message);
    if (injectionDetected) {
      await auditLog(AUDIT_EVENTS.PROMPT_INJECTION_ATTEMPT, context, {
        projectType: data.projectType,
        originalLength: data.message.length,
        sanitizedLength: sanitizedMessage.length,
      });
    }

    const label = projectTypeLabel(data.projectType);
    const list = data.requirements
      .map((r) => `- [${r.status}/${r.category}] ${r.title} — ${r.detail}`)
      .join("\n");

    const prompt = `You are a senior digital agency project manager writing a project brief a client can sign off.

PROJECT TYPE: ${label}
CLIENT MESSAGE:
<<<MESSAGE
${sanitizedMessage}
MESSAGE>>>

REVIEWED REQUIREMENTS (status / category — requirement):
${list}

Write the brief from these requirements only. Do not invent facts the message does not contain.
- "overview": 3 to 5 sentences in plain professional English describing the engagement.
- "goals": 3 to 5 outcome statements.
- "scope_in": 4 to 7 concrete items that are included.
- "scope_out": 3 to 5 concrete items explicitly excluded.
- "timeline": a short paragraph. If no date is known write "No date agreed yet — needs to be confirmed before kickoff."
- "budget": one short paragraph. If no budget is known write "Not discussed. Recommend agreeing a fixed fee before design starts."
- "assumptions": 3 to 5 things that must be true for the estimate to hold.
- "success_metrics": 2 to 4 measurable outcomes.
- "deliverables": 4 to 8 items, each with a short "note" on what "done" looks like.
- "questions": 5 to 9 clarification questions for the client, highest impact first, each with a one-line "why" and a priority of high, medium or low.

Return JSON only.`;

    const parsed = await callAI(prompt, BRIEF_SCHEMA);

    const clean = (v) => normalize(v).slice(0, 2000);
    const cleanList = (v) =>
      (Array.isArray(v) ? v : []).map((x) => normalize(x).slice(0, 400)).filter(Boolean).slice(0, 10);

    const result = {
      brief: {
        overview: clean(parsed.brief?.overview),
        goals: cleanList(parsed.brief?.goals),
        scope_in: cleanList(parsed.brief?.scope_in),
        scope_out: cleanList(parsed.brief?.scope_out),
        timeline: clean(parsed.brief?.timeline),
        budget: clean(parsed.brief?.budget),
        assumptions: cleanList(parsed.brief?.assumptions),
        success_metrics: cleanList(parsed.brief?.success_metrics),
      },
      deliverables: (parsed.deliverables ?? []).slice(0, 10).map((d, i) => ({
        id: `d${i + 1}`,
        title: normalize(d.title).slice(0, 200) || "Deliverable",
        note: normalize(d.note).slice(0, 300),
        done: false,
      })),
      questions: (parsed.questions ?? []).slice(0, 12).map((q, i) => ({
        id: `q${i + 1}`,
        question: normalize(q.question).slice(0, 300),
        why: normalize(q.why).slice(0, 300),
        priority: ["high", "medium", "low"].includes(q.priority) ? q.priority : "medium",
        asked: false,
      })),
    };

    await auditLog(AUDIT_EVENTS.BRIEF_GENERATED, context, {
      projectType: data.projectType,
      deliverablesCount: result.deliverables.length,
      questionsCount: result.questions.length,
      injectionDetected,
      durationMs: Date.now() - startTime,
    });

    return result;
  });