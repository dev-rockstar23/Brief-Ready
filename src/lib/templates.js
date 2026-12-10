// Local storage backend for intake templates.
const STORE_KEY = "briefready.templates.v2";

export const TEMPLATE_PRESETS = {
  website: [
    "What is the one action a visitor should take?",
    "Do you have copy, or should I write it?",
    "Which sections are needed on day one?",
    "Is there an existing logo or brand to follow?",
    "Where is the domain hosted, and who owns it?",
  ],
  web_app: [
    "Who logs in, and what can each role do?",
    "Which tool does this replace today?",
    "What data has to be imported?",
    "Which browsers and devices matter?",
    "What has to work on launch day?",
  ],
  mobile_app: [
    "iOS, Android, or both?",
    "Do users need accounts?",
    "Does it need to work offline?",
    "Are push notifications in scope?",
    "Which devices must be supported?",
  ],
};

export function emptyTemplate(projectType = "website") {
  return {
    name: "",
    project_type: projectType,
    note: "",
    prompts: [...(TEMPLATE_PRESETS[projectType] ?? [])],
  };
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

export async function listTemplates() {
  const map = load();
  return Object.values(map).sort((a, b) => (b.created_date || 0) - (a.created_date || 0));
}

export async function saveTemplate(template) {
  const map = load();
  const { id, created_date, updated_date, created_by_id, created_by, ...data } = template;
  if (id) {
    const updated = { ...map[id], ...data, id, updated_date: Date.now() };
    map[id] = updated;
    save(map);
    return updated;
  }
  const newId = makeId();
  const created = { ...data, id: newId, created_date: Date.now(), updated_date: Date.now() };
  map[newId] = created;
  save(map);
  return created;
}

export async function removeTemplate(id) {
  const map = load();
  delete map[id];
  save(map);
}
