import { base44 } from "@/api/base44Client";

const LEGACY_KEY = "briefready.briefs.v1";
const MIGRATED_KEY = "briefready.migrated.v2";
let migration = null;

function stripBuiltIns(record) {
  const { id, created_date, updated_date, created_by_id, created_by, ...data } = record;
  return data;
}

export async function listBriefs() {
  return base44.entities.Brief.list("-created_date", 100);
}

export async function getBrief(id) {
  try {
    return await base44.entities.Brief.get(id);
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

export async function saveBrief(brief) {
  const data = stripBuiltIns(brief);
  if (brief.id) return base44.entities.Brief.update(brief.id, data);
  return base44.entities.Brief.create(data);
}

export async function removeBrief(id) {
  return base44.entities.Brief.delete(id);
}

/** Moves briefs saved before the workspace had an account into it, once. */
export async function migrateLegacyBriefs() {
  if (typeof window === "undefined" || window.localStorage.getItem(MIGRATED_KEY)) return;
  if (migration) return migration;

  migration = (async () => {
    try {
      const raw = window.localStorage.getItem(LEGACY_KEY);
      const records = raw ? Object.values(JSON.parse(raw) ?? {}) : [];
      const types = ["website", "web_app", "mobile_app"];
      for (const record of records) {
        if (!record?.client_message) continue;
        if (!types.includes(record.project_type)) continue;
        await base44.entities.Brief.create(stripBuiltIns(record));
      }
      window.localStorage.setItem(MIGRATED_KEY, "1");
    } catch {
      /* try again on the next load */
    }
  })();

  return migration;
}