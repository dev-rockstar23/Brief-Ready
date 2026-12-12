// Secure Admin Tracking — Encrypted localStorage with integrity checks
// All storage access is guarded for SSR safety

const STORAGE_PREFIX = "br_";
const ENCRYPTION_KEY_NAME = "br_admin_crypto_key";
const INTEGRITY_SUFFIX = ".integrity";

// SSR-safe browser detection
function isBrowser() {
  return typeof window !== "undefined" && typeof window.document !== "undefined";
}

// SSR-safe crypto access
function getCrypto() {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    return crypto;
  }
  if (typeof window !== "undefined" && window.crypto && window.crypto.subtle) {
    return window.crypto;
  }
  return null;
}

async function getEncryptionKey() {
  if (!isBrowser()) return null;

  let key = window.localStorage.getItem(ENCRYPTION_KEY_NAME);
  if (!key) {
    const cryptoObj = getCrypto();
    if (!cryptoObj) return null;
    const keyBytes = new Uint8Array(32);
    cryptoObj.getRandomValues(keyBytes);
    key = Array.from(keyBytes).map(b => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(ENCRYPTION_KEY_NAME, key);
  }
  return key;
}

async function deriveKey(password) {
  const cryptoObj = getCrypto();
  if (!cryptoObj) throw new Error("Crypto not available");

  const encoder = new TextEncoder();
  const keyMaterial = await cryptoObj.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return cryptoObj.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode("briefready-admin-salt-v1"),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptData(data, key) {
  const cryptoObj = getCrypto();
  if (!cryptoObj) throw new Error("Crypto not available");

  const encoder = new TextEncoder();
  const iv = cryptoObj.getRandomValues(new Uint8Array(12));
  const encrypted = await cryptoObj.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(JSON.stringify(data))
  );
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  return btoa(String.fromCharCode(...combined));
}

async function decryptData(encrypted, key) {
  const cryptoObj = getCrypto();
  if (!cryptoObj) throw new Error("Crypto not available");

  const combined = new Uint8Array([...atob(encrypted)].map(c => c.charCodeAt(0)));
  const iv = combined.slice(0, 12);
  const data = combined.slice(12);
  const decrypted = await cryptoObj.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return JSON.parse(new TextDecoder().decode(decrypted));
}

async function computeIntegrity(data) {
  const cryptoObj = getCrypto();
  if (!cryptoObj) throw new Error("Crypto not available");

  const encoder = new TextEncoder();
  const hash = await cryptoObj.subtle.digest("SHA-256", encoder.encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function secureSet(key, data) {
  if (!isBrowser()) return;
  try {
    const cryptoObj = getCrypto();
    if (!cryptoObj) return;
    const cryptoKey = await deriveKey(await getEncryptionKey());
    const encrypted = await encryptData(data, cryptoKey);
    const integrity = await computeIntegrity(data);
    window.localStorage.setItem(STORAGE_PREFIX + key, encrypted);
    window.localStorage.setItem(STORAGE_PREFIX + key + INTEGRITY_SUFFIX, integrity);
  } catch (err) {
    console.error("[AdminTracking] Failed to save:", err);
  }
}

async function secureGet(key, defaultValue = null) {
  if (!isBrowser()) return defaultValue;
  try {
    const cryptoObj = getCrypto();
    if (!cryptoObj) return defaultValue;
    const encrypted = window.localStorage.getItem(STORAGE_PREFIX + key);
    const storedIntegrity = window.localStorage.getItem(STORAGE_PREFIX + key + INTEGRITY_SUFFIX);
    if (!encrypted || !storedIntegrity) return defaultValue;

    const cryptoKey = await deriveKey(await getEncryptionKey());
    const decrypted = await decryptData(encrypted, cryptoKey);
    const currentIntegrity = await computeIntegrity(decrypted);

    if (currentIntegrity !== storedIntegrity) {
      console.warn("[AdminTracking] Integrity check failed for:", key);
      window.localStorage.removeItem(STORAGE_PREFIX + key);
      window.localStorage.removeItem(STORAGE_PREFIX + key + INTEGRITY_SUFFIX);
      return defaultValue;
    }

    return decrypted;
  } catch (err) {
    console.error("[AdminTracking] Failed to load:", err);
    return defaultValue;
  }
}

function _getSessionId() {
  if (!isBrowser()) return "unknown";
  let sid = sessionStorage.getItem("br_session_id");
  if (!sid) {
    sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem("br_session_id", sid);
  }
  return sid;
}

// ── trackPageView ────────────────────────────────────────────────────────────
export async function trackPageView(pathname) {
  if (!isBrowser()) return;

  // Total views
  let totalViews = await secureGet("total_views", 0);
  totalViews++;
  await secureSet("total_views", totalViews);

  // Page visits circular buffer (max 500)
  let visits = await secureGet("page_visits", []);
  visits.push({ pathname, ts: Date.now() });
  if (visits.length > 500) visits = visits.slice(-500);
  await secureSet("page_visits", visits);

  // Hourly bucket
  const now = new Date();
  const hourKey = `${now.toISOString().slice(0, 13)}`; // "2024-06-01T14"
  let hourly = await secureGet("hourly_visits", {});
  hourly[hourKey] = (hourly[hourKey] || 0) + 1;
  await secureSet("hourly_visits", hourly);

  // Active timestamp
  let activeTs = await secureGet("active_ts", {});
  const sessionId = _getSessionId();
  activeTs[sessionId] = Date.now();
  await secureSet("active_ts", activeTs);
}

// ── getTrafficStats ──────────────────────────────────────────────────────────
export async function getTrafficStats() {
  if (!isBrowser()) {
    return { totalViews: 0, uniqueSessions: 0, topPages: [], hourlyToday: _emptyHourly(), activeUsers: 0 };
  }

  // Total views
  const totalViews = await secureGet("total_views", 0);

  // Unique sessions
  _getSessionId(); // ensure a session id is set
  let sessionCount = await secureGet("session_count", 0);
  if (!sessionStorage.getItem("br_session_counted")) {
    sessionStorage.setItem("br_session_counted", "1");
    sessionCount++;
    await secureSet("session_count", sessionCount);
  }
  const uniqueSessions = sessionCount;

  // Top pages
  let visits = await secureGet("page_visits", []);
  const pageCounts = {};
  visits.forEach(({ pathname }) => {
    pageCounts[pathname] = (pageCounts[pathname] || 0) + 1;
  });
  const topPages = Object.entries(pageCounts)
    .map(([pathname, count]) => ({ pathname, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Hourly today
  const hourlyToday = await _buildHourlyToday();

  // Active users (sessions active in last 30 min)
  let activeTs = await secureGet("active_ts", {});
  const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
  const activeUsers = Object.values(activeTs).filter((ts) => ts > thirtyMinAgo).length;

  return { totalViews, uniqueSessions, topPages, hourlyToday, activeUsers };
}

function _emptyHourly() {
  return Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
}

async function _buildHourlyToday() {
  if (!isBrowser()) return _emptyHourly();
  let hourly = await secureGet("hourly_visits", {});
  const todayPrefix = new Date().toISOString().slice(0, 10); // "2024-06-01"
  return Array.from({ length: 24 }, (_, h) => {
    const key = `${todayPrefix}T${String(h).padStart(2, "0")}`;
    return { hour: h, count: hourly[key] || 0 };
  });
}

// ── logVisit ─────────────────────────────────────────────────────────────────
export async function logVisit(ip, pathname) {
  if (!isBrowser()) return;
  let visits = await secureGet("visits", []);
  visits.push({
    ip,
    timestamp: Date.now(),
    pathname,
    userAgent: navigator.userAgent,
    referrer: document.referrer,
  });
  if (visits.length > 200) visits = visits.slice(-200);
  await secureSet("visits", visits);
}

// ── getVisits ─────────────────────────────────────────────────────────────────
export async function getVisits() {
  if (!isBrowser()) return [];
  try {
    const visits = await secureGet("visits", []);
    return visits.slice(-50).reverse();
  } catch {
    return [];
  }
}

// ── detectThreats ─────────────────────────────────────────────────────────────
const BOT_PATTERNS = ["curl", "python", "scrapy", "wget", "go-http", "bot", "crawler", "spider", "phantom", "headless", "selenium", "puppeteer", "playwright", "webdriver"];

export async function detectThreats() {
  if (!isBrowser()) return [];
  let visits = await secureGet("visits", []);

  const ipMap = {};
  visits.forEach(({ ip, userAgent, pathname }) => {
    if (!ip) return;
    if (!ipMap[ip]) {
      ipMap[ip] = { count: 0, botMatch: null, paths: new Set() };
    }
    ipMap[ip].count += 1;
    ipMap[ip].paths.add(pathname);
    if (!ipMap[ip].botMatch) {
      const ua = (userAgent || "").toLowerCase();
      const matched = BOT_PATTERNS.find((p) => ua.includes(p));
      if (matched) ipMap[ip].botMatch = matched;
    }
  });

  const threats = [];
  Object.entries(ipMap).forEach(([ip, { count, botMatch, paths }]) => {
    const isHighVolume = count > 20;
    const uniquePaths = paths.size;
    const isScanning = uniquePaths > 10;

    if (!isHighVolume && !botMatch && !isScanning) return;

    let severity;
    if (count > 100 || (count > 50 && isScanning)) severity = "HIGH";
    else if (count > 30 || botMatch) severity = "MEDIUM";
    else severity = "LOW";

    if (botMatch && severity === "LOW") severity = "MEDIUM";

    const reasons = [];
    if (isHighVolume) reasons.push(`${count} requests`);
    if (botMatch) reasons.push(`bot UA: "${botMatch}"`);
    if (isScanning) reasons.push(`scanning ${uniquePaths} paths`);

    threats.push({ ip, count, reason: reasons.join(", "), severity });
  });

  return threats.sort((a, b) => {
    const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    return (order[a.severity] ?? 3) - (order[b.severity] ?? 3);
  });
}