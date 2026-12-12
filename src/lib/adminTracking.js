// All storage access is guarded for SSR safety

function isBrowser() {
  return typeof window !== "undefined";
}

// ── trackPageView ────────────────────────────────────────────────────────────
export function trackPageView(pathname) {
  if (!isBrowser()) return;

  // Total views
  const totalViews = parseInt(localStorage.getItem("br_total_views") || "0", 10);
  localStorage.setItem("br_total_views", String(totalViews + 1));

  // Page visits circular buffer (max 500)
  let visits = [];
  try {
    visits = JSON.parse(localStorage.getItem("br_page_visits") || "[]");
  } catch {
    visits = [];
  }
  visits.push({ pathname, ts: Date.now() });
  if (visits.length > 500) visits = visits.slice(-500);
  localStorage.setItem("br_page_visits", JSON.stringify(visits));

  // Hourly bucket
  const now = new Date();
  const hourKey = `${now.toISOString().slice(0, 13)}`; // "2024-06-01T14"
  let hourly = {};
  try {
    hourly = JSON.parse(localStorage.getItem("br_hourly_visits") || "{}");
  } catch {
    hourly = {};
  }
  hourly[hourKey] = (hourly[hourKey] || 0) + 1;
  localStorage.setItem("br_hourly_visits", JSON.stringify(hourly));

  // Active timestamp
  let activeTs = {};
  try {
    activeTs = JSON.parse(localStorage.getItem("br_active_ts") || "{}");
  } catch {
    activeTs = {};
  }
  const sessionId = _getSessionId();
  activeTs[sessionId] = Date.now();
  localStorage.setItem("br_active_ts", JSON.stringify(activeTs));
}

// ── Internal session id helper ───────────────────────────────────────────────
function _getSessionId() {
  if (!isBrowser()) return "unknown";
  let sid = sessionStorage.getItem("br_session_id");
  if (!sid) {
    sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem("br_session_id", sid);
  }
  return sid;
}

// ── getTrafficStats ──────────────────────────────────────────────────────────
export function getTrafficStats() {
  if (!isBrowser()) {
    return { totalViews: 0, uniqueSessions: 0, topPages: [], hourlyToday: _emptyHourly(), activeUsers: 0 };
  }

  // Total views
  const totalViews = parseInt(localStorage.getItem("br_total_views") || "0", 10);

  // Unique sessions
  _getSessionId(); // ensure a session id is set
  const sessionCount = parseInt(sessionStorage.getItem("br_session_count") || "0", 10);
  if (!sessionStorage.getItem("br_session_counted")) {
    sessionStorage.setItem("br_session_counted", "1");
    sessionStorage.setItem("br_session_count", String(sessionCount + 1));
  }
  const uniqueSessions = parseInt(sessionStorage.getItem("br_session_count") || "1", 10);

  // Top pages
  let visits = [];
  try {
    visits = JSON.parse(localStorage.getItem("br_page_visits") || "[]");
  } catch {
    visits = [];
  }
  const pageCounts = {};
  visits.forEach(({ pathname }) => {
    pageCounts[pathname] = (pageCounts[pathname] || 0) + 1;
  });
  const topPages = Object.entries(pageCounts)
    .map(([pathname, count]) => ({ pathname, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Hourly today
  const hourlyToday = _buildHourlyToday();

  // Active users (sessions active in last 30 min)
  let activeTs = {};
  try {
    activeTs = JSON.parse(localStorage.getItem("br_active_ts") || "{}");
  } catch {
    activeTs = {};
  }
  const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
  const activeUsers = Object.values(activeTs).filter((ts) => ts > thirtyMinAgo).length;

  return { totalViews, uniqueSessions, topPages, hourlyToday, activeUsers };
}

function _emptyHourly() {
  return Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
}

function _buildHourlyToday() {
  if (!isBrowser()) return _emptyHourly();
  let hourly = {};
  try {
    hourly = JSON.parse(localStorage.getItem("br_hourly_visits") || "{}");
  } catch {
    hourly = {};
  }
  const todayPrefix = new Date().toISOString().slice(0, 10); // "2024-06-01"
  return Array.from({ length: 24 }, (_, h) => {
    const key = `${todayPrefix}T${String(h).padStart(2, "0")}`;
    return { hour: h, count: hourly[key] || 0 };
  });
}

// ── logVisit ─────────────────────────────────────────────────────────────────
export function logVisit(ip, pathname) {
  if (!isBrowser()) return;
  let visits = [];
  try {
    visits = JSON.parse(localStorage.getItem("br_visits") || "[]");
  } catch {
    visits = [];
  }
  visits.push({
    ip,
    timestamp: Date.now(),
    pathname,
    userAgent: navigator.userAgent,
    referrer: document.referrer,
  });
  if (visits.length > 200) visits = visits.slice(-200);
  localStorage.setItem("br_visits", JSON.stringify(visits));
}

// ── getVisits ─────────────────────────────────────────────────────────────────
export function getVisits() {
  if (!isBrowser()) return [];
  try {
    const visits = JSON.parse(localStorage.getItem("br_visits") || "[]");
    return visits.slice(-50).reverse();
  } catch {
    return [];
  }
}

// ── detectThreats ─────────────────────────────────────────────────────────────
const BOT_PATTERNS = ["curl", "python", "scrapy", "wget", "go-http", "bot", "crawler", "spider", "phantom", "headless"];

export function detectThreats() {
  if (!isBrowser()) return [];
  let visits = [];
  try {
    visits = JSON.parse(localStorage.getItem("br_visits") || "[]");
  } catch {
    return [];
  }

  const ipMap = {};
  visits.forEach(({ ip, userAgent }) => {
    if (!ip) return;
    if (!ipMap[ip]) {
      ipMap[ip] = { count: 0, botMatch: null };
    }
    ipMap[ip].count += 1;
    if (!ipMap[ip].botMatch) {
      const ua = (userAgent || "").toLowerCase();
      const matched = BOT_PATTERNS.find((p) => ua.includes(p));
      if (matched) ipMap[ip].botMatch = matched;
    }
  });

  const threats = [];
  Object.entries(ipMap).forEach(([ip, { count, botMatch }]) => {
    const isHighVolume = count > 20;
    if (!isHighVolume && !botMatch) return;

    let severity;
    if (count > 50) severity = "HIGH";
    else if (count > 30) severity = "MEDIUM";
    else severity = "LOW";

    // Bot match always at least MEDIUM
    if (botMatch && severity === "LOW") severity = "MEDIUM";

    const reasons = [];
    if (isHighVolume) reasons.push(`${count} requests`);
    if (botMatch) reasons.push(`bot UA: "${botMatch}"`);

    threats.push({ ip, count, reason: reasons.join(", "), severity });
  });

  return threats.sort((a, b) => {
    const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    return (order[a.severity] ?? 3) - (order[b.severity] ?? 3);
  });
}
