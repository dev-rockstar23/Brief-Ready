// Secure Storage Backend — Encrypted localStorage with integrity checks
// Replaces Base44 entities for local dev. Production uses Base44 entities via context.getBase44()

const STORE_KEY = "briefready.briefs.v2.enc";
const INTEGRITY_KEY = "briefready.briefs.integrity";
const VERSION_KEY = "briefready.briefs.version";
const CURRENT_VERSION = 2;

async function getEncryptionKey() {
  if (typeof window === "undefined") return null;

  let key = window.localStorage.getItem("briefready.crypto.key");
  if (!key) {
    const keyBytes = new Uint8Array(32);
    crypto.getRandomValues(keyBytes);
    key = Array.from(keyBytes).map(b => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem("briefready.crypto.key", key);
  }
  return key;
}

async function deriveKey(password) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode("briefready-salt-v2"),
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
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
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
  const combined = new Uint8Array([...atob(encrypted)].map(c => c.charCodeAt(0)));
  const iv = combined.slice(0, 12);
  const data = combined.slice(12);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return JSON.parse(new TextDecoder().decode(decrypted));
}

async function computeIntegrity(data) {
  const encoder = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function load() {
  if (typeof window === "undefined") return {};
  try {
    const version = parseInt(window.localStorage.getItem(VERSION_KEY) || "0", 10);
    if (version !== CURRENT_VERSION) {
      // Version mismatch - clear old data
      window.localStorage.removeItem(STORE_KEY);
      window.localStorage.removeItem(INTEGRITY_KEY);
      window.localStorage.setItem(VERSION_KEY, CURRENT_VERSION.toString());
      return {};
    }

    const encrypted = window.localStorage.getItem(STORE_KEY);
    const storedIntegrity = window.localStorage.getItem(INTEGRITY_KEY);
    if (!encrypted || !storedIntegrity) return {};

    // We can't verify integrity without the key, but we can check the format
    const combined = new Uint8Array([...atob(encrypted)].map(c => c.charCodeAt(0)));
    if (combined.length < 13) return {}; // Minimum: 12 bytes IV + 1 byte data

    return {}; // Return empty, actual decryption happens in getBrief/listBriefs
  } catch {
    return {};
  }
}

function save(map, key, integrity) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORE_KEY, map);
  window.localStorage.setItem(INTEGRITY_KEY, integrity);
  window.localStorage.setItem(VERSION_KEY, CURRENT_VERSION.toString());
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export async function listBriefs() {
  if (typeof window === "undefined") return [];

  try {
    const key = await getEncryptionKey();
    const cryptoKey = await deriveKey(key);
    const encrypted = window.localStorage.getItem(STORE_KEY);
    const storedIntegrity = window.localStorage.getItem(INTEGRITY_KEY);

    if (!encrypted || !storedIntegrity) return [];

    // Decrypt and verify integrity
    const decrypted = await decryptData(encrypted, cryptoKey);
    const currentIntegrity = await computeIntegrity(decrypted);

    if (currentIntegrity !== storedIntegrity) {
      console.warn("[Security] Brief store integrity check failed - possible tampering");
      // Don't throw, just return empty to avoid data loss
      return [];
    }

    return Object.values(decrypted).sort((a, b) => (b.created_date || 0) - (a.created_date || 0));
  } catch (err) {
    console.error("[Security] Failed to load briefs:", err);
    return [];
  }
}

export async function getBrief(id) {
  if (typeof window === "undefined") return null;

  try {
    const key = await getEncryptionKey();
    const cryptoKey = await deriveKey(key);
    const encrypted = window.localStorage.getItem(STORE_KEY);

    if (!encrypted) return null;

    const decrypted = await decryptData(encrypted, cryptoKey);
    return decrypted[id] ?? null;
  } catch {
    return null;
  }
}

export async function saveBrief(brief) {
  if (typeof window === "undefined") return brief;

  try {
    const key = await getEncryptionKey();
    const cryptoKey = await deriveKey(key);

    let decrypted = {};
    const encrypted = window.localStorage.getItem(STORE_KEY);
    if (encrypted) {
      try {
        decrypted = await decryptData(encrypted, cryptoKey);
      } catch {
        decrypted = {};
      }
    }

    if (brief.id) {
      const updated = { ...decrypted[brief.id], ...brief, updated_date: Date.now() };
      decrypted[brief.id] = updated;
      const newEncrypted = await encryptData(decrypted, cryptoKey);
      const integrity = await computeIntegrity(decrypted);
      save(newEncrypted, integrity);
      return updated;
    }

    const id = makeId();
    const created = { ...brief, id, created_date: Date.now(), updated_date: Date.now() };
    decrypted[id] = created;
    const newEncrypted = await encryptData(decrypted, cryptoKey);
    const integrity = await computeIntegrity(decrypted);
    save(newEncrypted, integrity);
    return created;
  } catch (err) {
    console.error("[Security] Failed to save brief:", err);
    throw new Error("Failed to save brief");
  }
}

export async function removeBrief(id) {
  if (typeof window === "undefined") return;

  try {
    const key = await getEncryptionKey();
    const cryptoKey = await deriveKey(key);
    const encrypted = window.localStorage.getItem(STORE_KEY);

    if (!encrypted) return;

    const decrypted = await decryptData(encrypted, cryptoKey);
    delete decrypted[id];

    const newEncrypted = await encryptData(decrypted, cryptoKey);
    const integrity = await computeIntegrity(decrypted);
    save(newEncrypted, integrity);
  } catch (err) {
    console.error("[Security] Failed to remove brief:", err);
  }
}

export async function migrateLegacyBriefs() {
  // No-op — no cloud migration needed locally
}