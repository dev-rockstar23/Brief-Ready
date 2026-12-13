// Admin Tracking — simple localStorage-based analytics
// Intentionally NOT encrypted: visit counts and IPs are analytics data, not secrets.
// The heavy AES-GCM/PBKDF2 encryption was causing 100k-iteration blocking that
// prevented IPs from being fetched and logged, and caused cursor lag on the page.

function isBrowser() {
  return typeof window !== "undefined";
}

function safeGet(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

function safeSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full */ }
}

// ── trackPageView ─────────────────────────────────────────────────────────────
export function trackPageView(pathname) {
  if (!isBrowser()) return;

  // Total views
  safeSet("br_total_views", (safeGet("br_total_views", 0)) + 1);

  // Per-page counts
  const pages = safeGet("br_page_counts", {});
  pages[pathname] = (pages[pathname] || 0) + 1;
  safeSet("br_page_counts", pages);

  // Hourly bucket
  const hourKey = new Date().toISOString().slice(0, 13); // "2024-06-01T14"
  const hourly = safeGet("br_hourly", {});
  hourly[hourKey] = (hourly[hourKey] || 0) + 1;
  safeSet("br_hourly", hourly);

  // Active session timestamp
  const sessions = safeGet("br_active_sessions", {});
  const sid = _getSessionId();
  sessions[sid] = Date.now();
  safeSet("br_active_sessions", sessions);
}

// ── logVisit ──────────────────────────────────────────────────────────────────
export function logVisit(ip, pathname) {
  if (!isBrowser()) return;
  const visits = safeGet("br_visits", []);
  visits.push({
    ip,
    timestamp: Date.now(),
    pathname,
    userAgent: navigator.userAgent,
    referrer: document.referrer || "",
  });
  // Keep last 200
  if (visits.length > 200) visits.splice(0, visits.length - 200);
  safeSet("br_visits", visits);
}

// ── getVisits ─────────────────────────────────────────────────────────────────
export function getVisits() {
  if (!isBrowser()) return [];
  const visits = safeGet("br_visits", []);
  return [...visits].reverse().slice(0, 50);
}

// ── getTrafficStats ───────────────────────────────────────────────────────────
export function getTrafficStats() {
  if (!isBrowser()) {
    return { totalViews: 0, uniqueSessions: 0, topPages: [], hourlyToday: _emptyHourly(), activeUsers: 0 };
  }

  const totalViews = safeGet("br_total_views", 0);

  // Count unique sessions in sessionStorage
  _getSessionId(); // ensure current session is tracked
  const uniqueSessions = safeGet("br_unique_sessions", 0);
  if (!sessionStorage.getItem("br_session_counted")) {
    sessionStorage.setItem("br_session_counted", "1");
    safeSet("br_unique_sessions", uniqueSessions + 1);
  }

  // Top pages
  const pageCounts = safeGet("br_page_counts", {});
  const topPages = Object.entries(pageCounts)
    .map(([pathname, count]) => ({ pathname, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Hourly today
  const hourly = safeGet("br_hourly", {});
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const hourlyToday = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: hourly[`${todayPrefix}T${String(h).padStart(2, "0")}`] || 0,
  }));

  // Active users (sessions active in last 30 min)
  const sessions = safeGet("br_active_sessions", {});
  const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
  const activeUsers = Object.values(sessions).filter((ts) => ts > thirtyMinAgo).length;

  return { totalViews, uniqueSessions: safeGet("br_unique_sessions", 1), topPages, hourlyToday, activeUsers };
}

// ── detectThreats ─────────────────────────────────────────────────────────────
const BOT_UAS = ["curl", "python", "scrapy", "wget", "go-http", "bot", "crawler",
  "spider", "phantom", "headless", "selenium", "puppeteer", "playwright", "webdriver"];

export function detectThreats() {
  if (!isBrowser()) return [];
  const visits = safeGet("br_visits", []);
  const ipMap = {};

  visits.forEach(({ ip, userAgent, timestamp, pathname }) => {
    if (!ip || ip === "unknown") return;
    if (!ipMap[ip]) ipMap[ip] = { count: 0, botMatch: null, paths: new Set(), timestamps: [] };
    ipMap[ip].count++;
    ipMap[ip].paths.add(pathname);
    ipMap[ip].timestamps.push(timestamp);
    if (!ipMap[ip].botMatch) {
      const ua = (userAgent || "").toLowerCase();
      const match = BOT_UAS.find((p) => ua.includes(p));
      if (match) ipMap[ip].botMatch = match;
    }
  });

  return Object.entries(ipMap)
    .filter(([, d]) => d.count > 20 || d.botMatch || d.paths.size > 10)
    .map(([ip, d]) => {
      const reasons = [];
      if (d.count > 20) reasons.push(`${d.count} requests`);
      if (d.botMatch) reasons.push(`bot UA: "${d.botMatch}"`);
      if (d.paths.size > 10) reasons.push(`${d.paths.size} unique pages`);
      const severity = d.count > 50 || (d.botMatch && d.count > 10) ? "HIGH"
        : d.count > 25 || d.botMatch ? "MEDIUM" : "LOW";
      return { ip, count: d.count, reason: reasons.join(", "), severity };
    })
    .sort((a, b) => ({ HIGH: 0, MEDIUM: 1, LOW: 2 }[a.severity] - { HIGH: 0, MEDIUM: 1, LOW: 2 }[b.severity]));
}

// ── clearUnknownVisits ────────────────────────────────────────────────────────
export function clearUnknownVisits() {
  if (!isBrowser()) return;
  const visits = safeGet("br_visits", []);
  const filtered = visits.filter((v) => v.ip && v.ip !== "unknown");
  safeSet("br_visits", filtered);
}

// ── backfillIP ────────────────────────────────────────────────────────────────
export function backfillIP(ip) {
  if (!isBrowser() || !ip || ip === "unknown") return;
  const visits = safeGet("br_visits", []);
  let changed = false;
  visits.forEach((v) => {
    if (v.ip === "unknown" || !v.ip) { v.ip = ip; changed = true; }
  });
  if (changed) safeSet("br_visits", visits);
}

// ── Internal ──────────────────────────────────────────────────────────────────
function _getSessionId() {
  let sid = sessionStorage.getItem("br_session_id");
  if (!sid) {
    sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem("br_session_id", sid);
  }
  return sid;
}

function _emptyHourly() {
  return Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
}
