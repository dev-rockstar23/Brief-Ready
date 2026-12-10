// Local storage backend — replaces Base44 entities for local dev.
// Briefs are stored in localStorage as JSON.

const STORE_KEY = "briefready.briefs.v2";

function load() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}");
  } catch {
    return {};
  }
}

function save(map) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORE_KEY, JSON.stringify(map));
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export async function listBriefs() {
  const map = load();
  return Object.values(map).sort((a, b) => (b.created_date || 0) - (a.created_date || 0));
}

export async function getBrief(id) {
  const map = load();
  return map[id] ?? null;
}

export async function saveBrief(brief) {
  const map = load();
  if (brief.id) {
    const updated = { ...map[brief.id], ...brief, updated_date: Date.now() };
    map[brief.id] = updated;
    save(map);
    return updated;
  }
  const id = makeId();
  const created = { ...brief, id, created_date: Date.now(), updated_date: Date.now() };
  map[id] = created;
  save(map);
  return created;
}

export async function removeBrief(id) {
  const map = load();
  delete map[id];
  save(map);
}

export async function migrateLegacyBriefs() {
  // No-op — no cloud migration needed locally
}
