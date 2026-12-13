/**
 * Anti-Reverse Engineering Protection
 * Only active in production — completely silent in local dev.
 */

export function initAntiReverseEngineering() {
  if (typeof window === "undefined") return;

  // Only run in production — dev has Vite HMR, Tailwind injections, DevTools open by default
  const isLocalDev =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.port === "5173";

  if (isLocalDev) return;

  // ── Production-only protection ──────────────────────────────────────────────

  // Warn in console
  console.warn("⚠️ BriefReady — Unauthorized access is prohibited. All access is logged.");

  // Detect devtools open via dimension check
  const checkDevtools = () => {
    if (window.outerWidth - window.innerWidth > 200 || window.outerHeight - window.innerHeight > 200) {
      reportViolation("devtools_opened");
    }
  };
  window.addEventListener("resize", checkDevtools);

  // Detect iframe embedding
  if (window.self !== window.top) {
    reportViolation("iframe_embedding_detected");
  }

  // Trap: honeypot property for credential sniffing attempts
  try {
    Object.defineProperty(window, "___API_KEYS___", {
      get() {
        reportViolation("credential_access_attempt");
        return null;
      },
      configurable: false,
      enumerable: true,
    });
  } catch { /* already defined */ }

  // Trap: prototype pollution detection
  const originalAssign = Object.assign;
  Object.assign = function (target, ...sources) {
    for (const source of sources) {
      if (source && typeof source === "object") {
        for (const key of Object.keys(source)) {
          if (key === "__proto__" || key === "constructor" || key === "prototype") {
            reportViolation("prototype_pollution_attempt");
          }
        }
      }
    }
    return originalAssign.apply(this, [target, ...sources]);
  };
}

function reportViolation(type) {
  try {
    fetch("/api/security/-integrity-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, timestamp: new Date().toISOString(), url: window.location.href }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* fail silently */ }
}
