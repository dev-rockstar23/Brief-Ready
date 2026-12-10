// Local storage backend for client profiles.
const STORE_KEY = "briefready.clients.v2";

export const CONTACT_METHODS = ["Email", "Slack", "WhatsApp", "Call"];

export function emptyClient() {
  return { name: "", company: "", email: "", preferred_contact: "Email", preferences: "" };
}

function load() {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}"); } catch { return {}; }
}
function save(map) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORE_KEY, JSON.stringify(map));
}
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export async function listClients() {
  const map = load();
  return Object.values(map).sort((a, b) => (b.created_date || 0) - (a.created_date || 0));
}

export async function saveClient(client) {
  const map = load();
  if (client.id) {
    const updated = { ...map[client.id], ...client, updated_date: Date.now() };
    map[client.id] = updated;
    save(map);
    return updated;
  }
  const id = makeId();
  const created = { ...client, id, created_date: Date.now(), updated_date: Date.now() };
  map[id] = created;
  save(map);
  return created;
}

export async function removeClient(id) {
  const map = load();
  delete map[id];
  save(map);
}
