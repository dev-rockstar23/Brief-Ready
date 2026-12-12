// Secure Storage Backend — Encrypted localStorage with integrity checks
// Replaces Base44 entities for local dev. Production uses Base44 entities via context.getBase44()

const STORE_KEY = "briefready.briefs.v2.enc";
const INTEGRITY_KEY = "briefready.briefs.integrity";
const VERSION_KEY = "briefready.briefs.version";
const CURRENT_VERSION = 2;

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

  let key = window.localStorage.getItem("briefready.crypto.key");
  if (!key) {
    const cryptoObj = getCrypto();
    if (!cryptoObj) return null;
    const keyBytes = new Uint8Array(32);
    cryptoObj.getRandomValues(keyBytes);
    key = Array.from(keyBytes).map(b => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem("briefready.crypto.key", key);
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

function save(map, integrity) {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORE_KEY, map);
  window.localStorage.setItem(INTEGRITY_KEY, integrity);
  window.localStorage.setItem(VERSION_KEY, CURRENT_VERSION.toString());
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export async function listBriefs() {
  if (!isBrowser()) return [];

  try {
    const key = await getEncryptionKey();
    if (!key) return [];
    const cryptoKey = await deriveKey(key);
    const encrypted = window.localStorage.getItem(STORE_KEY);
    const storedIntegrity = window.localStorage.getItem(INTEGRITY_KEY);

    if (!encrypted || !storedIntegrity) return [];

    // Decrypt and verify integrity
    const decrypted = await decryptData(encrypted, cryptoKey);
    const currentIntegrity = await computeIntegrity(decrypted);

    if (currentIntegrity !== storedIntegrity) {
      console.warn("[Security] Brief store integrity check failed - possible tampering");
      return [];
    }

    return Object.values(decrypted).sort((a, b) => (b.created_date || 0) - (a.created_date || 0));
  } catch (err) {
    console.error("[Security] Failed to load briefs:", err);
    return [];
  }
}

export async function getBrief(id) {
  if (!isBrowser()) return null;

  try {
    const key = await getEncryptionKey();
    if (!key) return null;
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
  if (!isBrowser()) return brief;

  try {
    const key = await getEncryptionKey();
    if (!key) throw new Error("Encryption key not available");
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
  if (!isBrowser()) return;

  try {
    const key = await getEncryptionKey();
    if (!key) return;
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