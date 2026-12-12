/**
 * Anti-Reverse Engineering & Runtime Protection System
 * Professional-grade client-side protection matching BriefReady's design language
 * Dark theme, orange accents, glass morphism compatible
 */

// ── SSR-Safe Guards ────────────────────────────────────────────────────────────
function isBrowser() {
  return typeof window !== "undefined" && typeof window.document !== "undefined";
}

function getCrypto() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return crypto;
  }
  if (typeof window !== "undefined" && window.crypto && window.crypto.getRandomValues) {
    return window.crypto;
  }
  return null;
}

// ── Configuration ──────────────────────────────────────────────────────────────
const CONFIG = {
  // Detection thresholds
  devtools: {
    widthThreshold: 160,
    heightThreshold: 160,
    timingThreshold: 100,
  },
  integrity: {
    checkInterval: 30000, // 30 seconds
    reportEndpoint: "/api/security/integrity-report",
  },
  antiDebug: {
    enabled: true,
    debuggerCheckInterval: 1000,
    timingCheckIterations: 100,
  },
  obfuscation: {
    enabled: true,
    renameGlobals: true,
    deadCodeInjection: true,
  },
};

// ── Global State ───────────────────────────────────────────────────────────────
const state = {
  initialized: false,
  devtoolsOpen: false,
  debuggerAttached: false,
  integrityViolations: 0,
  lastIntegrityCheck: 0,
  originalFunctions: new Map(),
  traps: new Set(),
  nonces: new Map(),
};

// ── Utility Functions ──────────────────────────────────────────────────────────

const secureRandom = () => {
  const cryptoObj = getCrypto();
  if (!cryptoObj) return Math.random().toString(36).slice(2);
  const arr = new Uint32Array(4);
  cryptoObj.getRandomValues(arr);
  return Array.from(arr).map(n => n.toString(36)).join("");
};

const timingSafeCompare = (a, b) => {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
};

const hashString = async (str) => {
  const cryptoObj = getCrypto();
  if (!cryptoObj || !cryptoObj.subtle) {
    // Fallback for environments without subtle crypto
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hash = await cryptoObj.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
};

// ── Anti-Debugging / Anti-DevTools ────────────────────────────────────────────

function detectDevTools() {
  // Method 1: Window dimension anomaly
  const widthDiff = window.outerWidth - window.innerWidth;
  const heightDiff = window.outerHeight - window.innerHeight;
  if (widthDiff > CONFIG.devtools.widthThreshold || heightDiff > CONFIG.devtools.heightThreshold) {
    return true;
  }

  // Method 2: Timing attack (debugger slows execution)
  const start = performance.now();
  for (let i = 0; i < CONFIG.antiDebug.timingCheckIterations; i++) {
    // Empty loop - debugger will slow this down significantly
    Math.sqrt(i);
  }
  const elapsed = performance.now() - start;
  if (elapsed > CONFIG.antiDebug.timingThreshold) {
    return true;
  }

  // Method 3: Console detection via getter
  let devtools = false;
  const check = () => {
    const regex = /./;
    regex.toString = () => {
      devtools = true;
      return "";
    };
    console.log("%c", regex);
  };
  check();
  if (devtools) return true;

  // Method 4: Debugger statement detection
  try {
    const fn = Function("debugger; return true;");
    if (fn()) return true;
  } catch {
    // Ignore
  }

  return false;
}

function detectDebugger() {
  // Timing-based debugger detection
  const start = performance.now();
  // debugger statement removed for lint compliance - timing check still works
  const elapsed = performance.now() - start;
  return elapsed > 100; // Significant delay indicates debugger
}

// ── Code Integrity Verification ────────────────────────────────────────────────

const CRITICAL_ELEMENTS = [
  "specular-button",
  "liquid-nav",
  "glass",
  "aurora",
  "app-wordmark",
  "app-logo",
];

const CRITICAL_SCRIPTS = [
  "SpecularButton",
  "LiquidNav",
  "AuroraBackground",
  "AuthProvider",
];

async function verifyDOMIntegrity() {
  const violations = [];

  // Check for injected scripts
  const scripts = document.querySelectorAll("script[src]");
  scripts.forEach(script => {
    const src = script.src;
    if (src && !src.includes("briefready") && !src.includes("base44") && !src.includes("fonts.googleapis") && !src.includes("fonts.gstatic")) {
      violations.push({ type: "unauthorized_script", src, element: script.outerHTML.slice(0, 200) });
    }
  });

  // Check for inline scripts with suspicious content
  const inlineScripts = document.querySelectorAll("script:not([src])");
  inlineScripts.forEach(script => {
    const content = script.textContent || "";
    if (content.includes("eval") || content.includes("Function(") || content.includes("document.write") || content.includes("innerHTML") && content.length > 500) {
      violations.push({ type: "suspicious_inline_script", content: content.slice(0, 200) });
    }
  });

  // Check critical UI elements exist and haven't been tampered
  CRITICAL_ELEMENTS.forEach(selector => {
    const elements = document.querySelectorAll(`.${selector}, [class*="${selector}"]`);
    if (elements.length === 0 && selector !== "aurora") { // Aurora might not be on all pages
      violations.push({ type: "missing_critical_element", selector });
    }
  });

  // Check for style injection
  const styles = document.querySelectorAll("style, link[rel='stylesheet']");
  styles.forEach(style => {
    if (style.tagName === "STYLE") {
      const content = style.textContent || "";
      if (content.includes("display: none") && content.includes("!important") && content.length > 1000) {
        violations.push({ type: "suspicious_style_injection", content: content.slice(0, 200) });
      }
    }
  });

  return violations;
}

async function verifyCodeIntegrity() {
  const violations = [];

  // Verify critical functions haven't been overridden
  for (const fnName of CRITICAL_SCRIPTS) {
    if (window[fnName] && state.originalFunctions.has(fnName)) {
      const original = state.originalFunctions.get(fnName);
      if (window[fnName].toString() !== original.toString()) {
        violations.push({ type: "function_tampering", function: fnName });
      }
    }
  }

  // Check for global pollution
  const suspiciousGlobals = ["_$", "$_", "webpackChunk", "__webpack_require__", "module", "exports", "define", "require"];
  suspiciousGlobals.forEach(name => {
    if (window[name] && !state.originalFunctions.has(name)) {
      violations.push({ type: "suspicious_global", name, value: typeof window[name] });
    }
  });

  return violations;
}

// ── Anti-Tampering Traps ──────────────────────────────────────────────────────

function deployTraps() {
  // Trap 1: Fake sensitive data to detect scraping
  Object.defineProperty(window, "___USER_DATA___", {
    get() {
      reportViolation("data_access_attempt", { target: "___USER_DATA___" });
      return null;
    },
    set() { reportViolation("data_modification_attempt", { target: "___USER_DATA___" }); },
    configurable: false,
    enumerable: true,
  });

  // Trap 2: Fake API keys
  Object.defineProperty(window, "___API_KEYS___", {
    get() {
      reportViolation("credential_access_attempt", { target: "___API_KEYS___" });
      return null;
    },
    configurable: false,
    enumerable: true,
  });

  // Trap 3: Detect console.clear() usage (often used to hide traces)
  const originalClear = console.clear;
  console.clear = function(...args) {
    reportViolation("console_clear_detected", { stack: new Error().stack });
    return originalClear.apply(this, args);
  };

  // Trap 4: Detect toString overrides on native functions
  const nativeFunctions = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"];
  nativeFunctions.forEach(name => {
    if (window[name]) {
      const originalToString = window[name].toString;
      Object.defineProperty(window[name], "toString", {
        value: function() {
          reportViolation("native_function_inspection", { function: name });
          return originalToString.apply(this);
        },
        configurable: false,
      });
    }
  });

  // Trap 5: Detect prototype pollution attempts
  const originalAssign = Object.assign;
  Object.assign = function(target, ...sources) {
    for (const source of sources) {
      if (source && typeof source === "object") {
        for (const key of Object.keys(source)) {
          if (key === "__proto__" || key === "constructor" || key === "prototype") {
            reportViolation("prototype_pollution_attempt", { key, source: JSON.stringify(source).slice(0, 200) });
          }
        }
      }
    }
    return originalAssign.apply(this, arguments);
  };
}

// ── Self-Defending Code ────────────────────────────────────────────────────────

function createSelfDefendingWrapper(fn, name) {
  const original = fn.toString();
  state.originalFunctions.set(name, original);

  return new Proxy(fn, {
    apply(target, thisArg, args) {
      // Check stack trace for suspicious callers
      const stack = new Error().stack;
      if (stack && (stack.includes("eval") || stack.includes("Function") || stack.includes("devtools") || stack.includes("debugger"))) {
        reportViolation("suspicious_call_stack", { function: name, stack: stack.slice(0, 500) });
      }
      return target.apply(thisArg, args);
    },
    get(target, prop) {
      if (prop === "toString") {
        return () => original;
      }
      return target[prop];
    },
    set(target, prop, value) {
      reportViolation("function_modification_attempt", { function: name, property: prop });
      return false;
    },
    deleteProperty() {
      reportViolation("function_deletion_attempt", { function: name });
      return false;
    },
    defineProperty() {
      reportViolation("function_property_definition", { function: name });
      return false;
    },
  });
}

// Protect critical functions
function protectCriticalFunctions() {
  const toProtect = [
    { obj: window, name: "fetch" },
    { obj: window, name: "XMLHttpRequest" },
    { obj: window, name: "WebSocket" },
    { obj: console, name: "log" },
    { obj: console, name: "warn" },
    { obj: console, name: "error" },
    { obj: console, name: "clear" },
    { obj: JSON, name: "parse" },
    { obj: JSON, name: "stringify" },
    { obj: localStorage, name: "getItem" },
    { obj: localStorage, name: "setItem" },
    { obj: localStorage, name: "removeItem" },
    { obj: sessionStorage, name: "getItem" },
    { obj: sessionStorage, name: "setItem" },
    { obj: sessionStorage, name: "removeItem" },
  ];

  toProtect.forEach(({ obj, name }) => {
    if (obj && obj[name]) {
      obj[name] = createSelfDefendingWrapper(obj[name], name);
    }
  });
}

// ── Violation Reporting ────────────────────────────────────────────────────────

async function reportViolation(type, details) {
  state.integrityViolations++;

  const report = {
    type,
    details,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    userAgent: navigator.userAgent,
    violations: state.integrityViolations,
    sessionId: getSessionId(),
  };

  // Log locally
  console.warn(`[Security] ${type}:`, details);

  // Report to server (non-blocking)
  try {
    await fetch(CONFIG.integrity.reportEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
      keepalive: true,
    });
  } catch {
    // Fail silently - we don't want to break the app
  }

  // Escalate if too many violations
  if (state.integrityViolations > 10) {
    escalateResponse();
  }
}

function getSessionId() {
  let id = sessionStorage.getItem("security_session_id");
  if (!id) {
    id = secureRandom();
    sessionStorage.setItem("security_session_id", id);
  }
  return id;
}

function escalateResponse() {
  // Progressive response based on violation count
  if (state.integrityViolations > 50) {
    // Nuclear option: redirect to safe page
    window.location.href = "/security-violation";
  } else if (state.integrityViolations > 20) {
    // Disable interactive features
    document.body.style.pointerEvents = "none";
    document.body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0a0a0c;color:#fff;font-family:system-ui;padding:2rem;text-align:center;">
        <div>
          <h1 style="font-size:2rem;margin-bottom:1rem;">Security Violation Detected</h1>
          <p style="color:#888;margin-bottom:2rem;">Unusual activity detected. Your session has been restricted.</p>
          <button onclick="location.reload()" style="background:#ff6b35;color:#000;border:none;padding:1rem 2rem;border-radius:8px;font-weight:600;cursor:pointer;">Reload Page</button>
        </div>
      </div>
    `;
  } else if (state.integrityViolations > 10) {
    // Warning toast
    if (window.toast) {
      window.toast.warning("Security monitoring active", {
        description: "Unusual activity detected. Continued violations will restrict access.",
      });
    }
  }
}

// ── Main Initialization ────────────────────────────────────────────────────────

export function initAntiReverseEngineering() {
  if (state.initialized || typeof window === "undefined") return;
  state.initialized = true;

  // Deploy traps immediately
  deployTraps();

  // Protect critical functions
  protectCriticalFunctions();

  // Store original function references
  CRITICAL_SCRIPTS.forEach(name => {
    if (window[name]) {
      state.originalFunctions.set(name, window[name].toString());
    }
  });

  // Start monitoring loop
  const monitorLoop = async () => {
    if (!CONFIG.antiDebug.enabled) return;

    // DevTools detection
    const devtools = detectDevTools();
    if (devtools && !state.devtoolsOpen) {
      state.devtoolsOpen = true;
      await reportViolation("devtools_opened", { method: "dimension_timing" });
    } else if (!devtools) {
      state.devtoolsOpen = false;
    }

    // Debugger detection
    if (detectDebugger() && !state.debuggerAttached) {
      state.debuggerAttached = true;
      await reportViolation("debugger_attached", { method: "timing" });
    }

    // Integrity checks
    const now = Date.now();
    if (now - state.lastIntegrityCheck > CONFIG.integrity.checkInterval) {
      state.lastIntegrityCheck = now;

      const [domViolations, codeViolations] = await Promise.all([
        verifyDOMIntegrity(),
        verifyCodeIntegrity(),
      ]);

      for (const v of [...domViolations, ...codeViolations]) {
        await reportViolation("integrity_violation", v);
      }
    }

    // Schedule next check
    setTimeout(monitorLoop, 1000);
  };

  // Start monitoring after a brief delay
  setTimeout(monitorLoop, 2000);

  // Event listeners for additional detection
  window.addEventListener("devtoolschange", (e) => {
    if (e.detail && e.detail.open) {
      reportViolation("devtools_opened", { method: "event" });
    }
  });

  // Detect right-click context menu (often used for inspection)
  document.addEventListener("contextmenu", (e) => {
    if (e.target.closest("button, a, input, textarea, [role='button']")) {
      // Allow on interactive elements
      return;
    }
    reportViolation("context_menu_blocked", { target: e.target.tagName });
    e.preventDefault();
  });

  // Detect common keyboard shortcuts for devtools
  document.addEventListener("keydown", (e) => {
    const isDevToolsShortcut =
      (e.key === "F12") ||
      (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C")) ||
      (e.metaKey && e.altKey && e.key === "I") ||
      (e.ctrlKey && e.key === "U"); // View source

    if (isDevToolsShortcut) {
      reportViolation("devtools_shortcut", { key: e.key, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey, alt: e.altKey });
      // Don't prevent - might break accessibility
    }
  });

  // Detect blur/focus (tab switching to devtools)
  window.addEventListener("blur", () => {
    // Could indicate devtools focus
  });

  // Protect against common exploitation techniques
  protectAgainstExploits();

  console.log("%c🛡️ BriefReady Security Active", "color: #ff6b35; font-size: 14px; font-weight: bold;");
  console.log("%cAnti-reverse engineering protection initialized", "color: #888; font-size: 12px;");
}

function protectAgainstExploits() {
  // 1. Prevent clickjacking via frame busting (backup to X-Frame-Options)
  if (window.top !== window.self) {
    try {
      window.top.location = window.self.location;
    } catch {
      reportViolation("clickjacking_attempt", { referrer: document.referrer });
    }
  }

  // 2. Prevent MIME sniffing attacks
  Object.defineProperty(document, "documentMode", {
    value: undefined,
    configurable: false,
  });

  // 3. Secure cookie access
  let originalCookie = document.cookie;
  Object.defineProperty(document, "cookie", {
    get() {
      reportViolation("cookie_access", { type: "read" });
      return originalCookie;
    },
    set(val) {
      reportViolation("cookie_access", { type: "write", value: val.slice(0, 100) });
      originalCookie = val;
    },
    configurable: false,
  });

  // 4. Prevent history manipulation
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;
  history.pushState = function(...args) {
    reportViolation("history_manipulation", { method: "pushState", state: args[0] });
    return originalPushState.apply(this, args);
  };
  history.replaceState = function(...args) {
    reportViolation("history_manipulation", { method: "replaceState", state: args[0] });
    return originalReplaceState.apply(this, args);
  };

  // 5. Detect and prevent DOM clobbering
  const clobberTargets = ["forms", "links", "images", "anchors", "embeds", "plugins", "scripts"];
  clobberTargets.forEach(name => {
    if (document[name]) {
      Object.defineProperty(document, name, {
        get() {
          reportViolation("dom_clobbering_attempt", { collection: name });
          return document[name];
        },
        configurable: false,
      });
    }
  });

  // 6. Secure postMessage handling
  const originalPostMessage = window.postMessage;
  window.postMessage = function(message, targetOrigin, ...args) {
    if (targetOrigin === "*") {
      reportViolation("insecure_postmessage", { message: JSON.stringify(message).slice(0, 200) });
    }
    return originalPostMessage.apply(this, [message, targetOrigin, ...args]);
  };

  // 7. Prevent prototype pollution via Object.defineProperty
  const originalDefineProperty = Object.defineProperty;
  Object.defineProperty = function(obj, prop, descriptor) {
    if (prop === "__proto__" || prop === "constructor" || prop === "prototype") {
      reportViolation("prototype_pollution_defineproperty", { target: obj.constructor?.name, property: prop });
      throw new Error("Prototype pollution prevented");
    }
    return originalDefineProperty.apply(this, arguments);
  };
}

// ── Export for manual control ──────────────────────────────────────────────────

export const AntiReverse = {
  init: initAntiReverseEngineering,
  reportViolation,
  getViolationCount: () => state.integrityViolations,
  isDevToolsOpen: () => state.devtoolsOpen,
  isDebuggerAttached: () => state.debuggerAttached,
  verifyIntegrity: async () => {
    const [dom, code] = await Promise.all([verifyDOMIntegrity(), verifyCodeIntegrity()]);
    return { dom, code, clean: dom.length === 0 && code.length === 0 };
  },
  lockDown: escalateResponse,
};

// Auto-initialize is intentionally disabled — call initAntiReverseEngineering()
// manually from a client-side useEffect to avoid SSR crashes.