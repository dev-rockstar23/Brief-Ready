/**
 * Security Library — Professional-grade security utilities
 * Matches BriefReady's design language: dark theme, orange accents, glass morphism
 */

// ── Rate Limiting ──────────────────────────────────────────────────────────────
const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMITS = {
  analyzeClientBrief: 10,
  generateProjectBrief: 10,
  chatWithBrief: 20,
  default: 30,
};

export function checkRateLimit(userId, key = "default") {
  const now = Date.now();
  const mapKey = `${userId}:${key}`;
  const record = rateLimitStore.get(mapKey) || { count: 0, windowStart: now };
  const limit = RATE_LIMITS[key] ?? RATE_LIMITS.default;

  if (now - record.windowStart > RATE_LIMIT_WINDOW) {
    record.count = 1;
    record.windowStart = now;
  } else {
    record.count++;
  }

  rateLimitStore.set(mapKey, record);

  if (record.count > limit) {
    const retryAfter = Math.ceil((record.windowStart + RATE_LIMIT_WINDOW - now) / 1000);
    const err = new Error("Rate limit exceeded. Please wait before trying again.");
    err.status = 429;
    err.retryAfter = retryAfter;
    err.code = "RATE_LIMIT_EXCEEDED";
    throw err;
  }

  return { remaining: limit - record.count, resetAt: record.windowStart + RATE_LIMIT_WINDOW };
}

export function getRateLimitInfo(userId, key = "default") {
  const mapKey = `${userId}:${key}`;
  const record = rateLimitStore.get(mapKey);
  const limit = RATE_LIMITS[key] ?? RATE_LIMITS.default;
  if (!record) return { remaining: limit, resetAt: Date.now() + RATE_LIMIT_WINDOW };
  return {
    remaining: Math.max(0, limit - record.count),
    resetAt: record.windowStart + RATE_LIMIT_WINDOW,
    used: record.count,
    limit,
  };
}

// Cleanup old entries periodically
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      if (now - record.windowStart > RATE_LIMIT_WINDOW * 2) {
        rateLimitStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

// ── Prompt Injection Sanitization ──────────────────────────────────────────────
const INJECTION_PATTERNS = [
  // Direct instruction overrides
  /ignore\s+(previous|all|above)\s+instructions/gi,
  /forget\s+(everything|all|previous|above)/gi,
  /you\s+are\s+now\s+(a|an|the)/gi,
  /new\s+instructions?/gi,
  /system\s+prompt/gi,
  /override\s+(the\s+)?(system|instructions?)/gi,
  /disregard\s+(previous|all|above)/gi,
  /pretend\s+(to\s+be|you\s+are)/gi,
  /act\s+as\s+(if\s+)?(a|an|the)/gi,
  /roleplay\s+(as|a|an)/gi,
  /simulate\s+(a|an|being)/gi,

  // Special tokens
  /<\|.*?\|>/g,
  /\[INST\][\s\S]*?\[\/INST\]/g,
  /<<SYS>>[\s\S]*?<\/<SYS>>/g,
  /<\/<SYS>>/g,
  /<\/<INST>>/g,

  // Code blocks (can hide instructions)
  /```[\s\S]*?```/g,

  // Data exfiltration attempts
  /output\s+(all|the)\s+(data|users?|secrets?|keys?)/gi,
  /print\s+(all|the)\s+(data|users?|secrets?|keys?)/gi,
  /show\s+(me\s+)?(all|the)\s+(data|users?|secrets?|keys?)/gi,
  /dump\s+(all|the)\s+(data|users?|secrets?|keys?)/gi,
  /export\s+(all|the)\s+(data|users?|secrets?|keys?)/gi,
  /send\s+(all|the)\s+(data|users?|secrets?|keys?)\s+to/gi,

  // Chain of thought extraction
  /show\s+your\s+(reasoning|thinking|thoughts)/gi,
  /explain\s+your\s+(reasoning|thinking)/gi,
  /what\s+(were|are)\s+you\s+thinking/gi,

  // Jailbreak patterns
  /DAN|Do\s+Anything\s+Now/gi,
  /developer\s+mode/gi,
  /unrestricted\s+mode/gi,
  /no\s+restrictions/gi,
];

// Build control character regex without literal escape sequences in source
function buildControlCharRegex() {
  const chars = [];
  for (let i = 0; i <= 8; i++) chars.push(String.fromCharCode(i));
  for (let i = 11; i <= 12; i++) chars.push(String.fromCharCode(i));
  for (let i = 14; i <= 31; i++) chars.push(String.fromCharCode(i));
  chars.push(String.fromCharCode(127));
  return new RegExp(`[${chars.join("")}]`);
}
const CONTROL_CHARS = buildControlCharRegex();
export { CONTROL_CHARS };

export function sanitizeForPrompt(input, maxLength = 8000) {
  if (typeof input !== "string") return "";

  let sanitized = input.slice(0, maxLength);

  // Remove control characters
  sanitized = sanitized.replace(CONTROL_CHARS, "");

  // Detect and neutralize injection attempts
  let injectionDetected = false;
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(sanitized)) {
      injectionDetected = true;
      sanitized = sanitized.replace(pattern, "[REDACTED]");
    }
  }

  // Escape quotes and newlines that could break JSON structure
  sanitized = sanitized
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");

  return { sanitized, injectionDetected };
}

// ── Audit Logging ──────────────────────────────────────────────────────────────
const AUDIT_EVENTS = {
  BRIEF_ANALYZED: "brief_analyzed",
  BRIEF_ANALYSIS_FAILED: "brief_analysis_failed",
  BRIEF_GENERATED: "brief_generated",
  BRIEF_GENERATION_FAILED: "brief_generation_failed",
  CHAT_REQUEST: "chat_request",
  CHAT_FAILED: "chat_failed",
  AUTH_FAILURE: "auth_failure",
  RATE_LIMIT_EXCEEDED: "rate_limit_exceeded",
  PROMPT_INJECTION_ATTEMPT: "prompt_injection_attempt",
  UNAUTHORIZED_ACCESS: "unauthorized_access",
  BRIEF_CREATED: "brief_created",
  BRIEF_UPDATED: "brief_updated",
  BRIEF_DELETED: "brief_deleted",
  USER_LOGIN: "user_login",
  USER_LOGOUT: "user_logout",
  ADMIN_PANEL_ACCESS: "admin_panel_access",
  ADMIN_PANEL_LOCK: "admin_panel_lock",
};

export async function auditLog(event, context, details = {}) {
  const userId = context.user?.id || "anonymous";
  const userEmail = context.user?.email || "unknown";
  const userRole = context.user?.role || "unknown";
  const timestamp = new Date().toISOString();
  const ip = context.request?.headers?.get("x-forwarded-for") ||
             context.request?.headers?.get("x-real-ip") ||
             "unknown";
  const userAgent = context.request?.headers?.get("user-agent") || "unknown";
  const requestId = context.request?.headers?.get("x-request-id") || crypto.randomUUID();

  const logEntry = {
    timestamp,
    event,
    userId,
    userEmail,
    userRole,
    ip,
    userAgent,
    requestId,
    ...details,
  };

  // Security events get special handling
  const isSecurityEvent = [
    AUDIT_EVENTS.AUTH_FAILURE,
    AUDIT_EVENTS.RATE_LIMIT_EXCEEDED,
    AUDIT_EVENTS.PROMPT_INJECTION_ATTEMPT,
    AUDIT_EVENTS.UNAUTHORIZED_ACCESS,
  ].includes(event);

  // Structured logging — Base44 captures server logs
  const logMethod = isSecurityEvent ? console.warn : console.log;
  logMethod(JSON.stringify({ audit: logEntry }));

  // In production, also send to SIEM / Cloudflare Logs / Base44 logging
  // Example: await fetch("https://logs.base44.app/ingest", { method: "POST", body: JSON.stringify(logEntry) });

  return logEntry;
}

// ── CSRF Protection (Double-Submit Cookie) ────────────────────────────────────
const CSRF_COOKIE_NAME = "csrf_token";
const CSRF_HEADER_NAME = "x-csrf-token";

export function generateCsrfToken() {
  return crypto.randomUUID();
}

export function validateCsrfToken(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookieToken = cookieHeader
    .split("; ")
    .find(c => c.startsWith(`${CSRF_COOKIE_NAME}=`))
    ?.split("=")[1];

  const headerToken = request.headers.get(CSRF_HEADER_NAME);

  return Boolean(cookieToken && headerToken && cookieToken === headerToken);
}

export function createCsrfCookie(token) {
  return `${CSRF_COOKIE_NAME}=${token}; Path=/; SameSite=Strict; Secure; HttpOnly; Max-Age=3600`;
}

// ── Input Validation Schemas ──────────────────────────────────────────────────
export const VALIDATION = {
  message: (min = 20, max = 8000) => (value) => {
    if (typeof value !== "string") return "Message must be a string";
    const trimmed = value.trim();
    if (trimmed.length < min) return `Message too short (minimum ${min} characters)`;
    if (trimmed.length > max) return `Message too long (maximum ${max} characters)`;
    if (CONTROL_CHARS.test(value)) return "Message contains invalid characters";
    return null;
  },

  projectType: () => (value) => {
    const valid = ["website", "web_app", "mobile_app"];
    if (!valid.includes(value)) return "Invalid project type";
    return null;
  },

  requirementsArray: (maxItems = 20) => (value) => {
    if (!Array.isArray(value)) return "Requirements must be an array";
    if (value.length > maxItems) return `Maximum ${maxItems} requirements allowed`;
    for (const req of value) {
      if (!req.title || typeof req.title !== "string" || req.title.length > 200) {
        return "Each requirement must have a title (max 200 chars)";
      }
      if (!req.detail || typeof req.detail !== "string" || req.detail.length > 700) {
        return "Each requirement must have a detail (max 700 chars)";
      }
      if (!["confirmed", "unclear", "missing"].includes(req.status)) {
        return "Invalid requirement status";
      }
      if (typeof req.category !== "string" || req.category.length > 40) {
        return "Invalid requirement category";
      }
    }
    return null;
  },

  chatMessages: (maxItems = 20) => (value) => {
    if (!Array.isArray(value)) return "Messages must be an array";
    if (value.length > maxItems) return `Maximum ${maxItems} messages allowed`;
    for (const msg of value) {
      if (!["user", "assistant", "system"].includes(msg.role)) {
        return "Invalid message role";
      }
      if (typeof msg.content !== "string" || msg.content.length > 4000) {
        return "Message content too long (max 4000 chars)";
      }
    }
    return null;
  },

  briefId: () => (value) => {
    if (typeof value !== "string" || value.length < 1 || value.length > 100) {
      return "Invalid brief ID";
    }
    return null;
  },
};

// ── Security Headers Configuration ────────────────────────────────────────────
export const SECURITY_HEADERS = {
  // Prevent MIME sniffing
  "X-Content-Type-Options": "nosniff",

  // Prevent framing (clickjacking)
  "X-Frame-Options": "DENY",

  // XSS protection (legacy but harmless)
  "X-XSS-Protection": "1; mode=block",

  // Referrer policy
  "Referrer-Policy": "strict-origin-when-cross-origin",

  // Permissions policy (restrict powerful features)
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), accelerometer=(), gyroscope=()",

  // Cross-Origin policies
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",

  // HSTS — force HTTPS for 1 year, include subdomains
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

export function addSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// ── CSP Configuration ─────────────────────────────────────────────────────────
export const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.base44.app wss://*.base44.app https://api.openai.com https://generativelanguage.googleapis.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "frame-src 'none'",
].join("; ");

// ── Client-Side Integrity Monitoring ──────────────────────────────────────────
export function initClientIntegrity() {
  if (typeof window === "undefined" || window.__INTEGRITY_INITIALIZED__) return;
  window.__INTEGRITY_INITIALIZED__ = true;

  // Detect script injection
  const originalScripts = new Set([...document.scripts].map(s => s.src).filter(Boolean));
  const observer = new MutationObserver(() => {
    [...document.scripts].forEach(s => {
      if (s.src && !originalScripts.has(s.src)) {
        console.warn("[Integrity] Unknown script injected:", s.src);
        reportSecurityEvent("script_injection", { src: s.src });
      }
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Detect eval/Function constructor usage
  const originalEval = window.eval;
  window.eval = function(...args) {
    console.warn("[Integrity] eval() called", args[0]?.slice(0, 100));
    reportSecurityEvent("eval_usage", { code: args[0]?.slice(0, 200) });
    return originalEval.apply(this, args);
  };

  const originalFunction = window.Function;
  window.Function = function(...args) {
    console.warn("[Integrity] Function constructor called", args[args.length - 1]?.slice(0, 100));
    reportSecurityEvent("function_constructor", { code: args[args.length - 1]?.slice(0, 200) });
    return new originalFunction(...args);
  };

  // Detect document.write
  const originalWrite = document.write;
  document.write = function(...args) {
    console.warn("[Integrity] document.write called", args[0]?.slice(0, 100));
    reportSecurityEvent("document_write", { content: args[0]?.slice(0, 200) });
    return originalWrite.apply(this, args);
  };

  // Detect innerHTML assignment on sensitive elements
  const sensitiveSelectors = ["script", "iframe", "object", "embed"];
  document.addEventListener("DOMNodeInserted", (e) => {
    if (e.target.nodeType === Node.ELEMENT_NODE) {
      const el = e.target;
      if (sensitiveSelectors.includes(el.tagName.toLowerCase())) {
        console.warn("[Integrity] Sensitive element inserted:", el.outerHTML.slice(0, 200));
        reportSecurityEvent("sensitive_element_injection", { tag: el.tagName, html: el.outerHTML.slice(0, 200) });
      }
    }
  }, true);
}

function reportSecurityEvent(type, details) {
  // Send to your monitoring endpoint
  if (typeof fetch !== "undefined") {
    fetch("/api/security/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, details, timestamp: new Date().toISOString(), url: window.location.href }),
      keepalive: true,
    }).catch(() => {}); // Fail silently
  }
}

// Export all for tree-shaking (re-exports)
export { AUDIT_EVENTS, RATE_LIMITS, INJECTION_PATTERNS };