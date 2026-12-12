// Standalone auth client — works without Base44 platform.
// Users are stored in localStorage (key: "briefready_users").
// Sessions are stored in localStorage (key: "briefready_session").
// This is intentionally simple for a hackathon/demo context.

const USERS_KEY = "briefready_users";
const SESSION_KEY = "briefready_session";

function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; }
}
function saveUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}
function saveSession(user) { localStorage.setItem(SESSION_KEY, JSON.stringify(user)); }
function clearSession() { localStorage.removeItem(SESSION_KEY); }

// Simple hash — not cryptographic, but enough for a demo
async function hashPassword(password) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password + "briefready_salt"));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function makeId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, "0")).join("");
}

export const base44 = {
  auth: {
    // Return current session user or null
    me: async () => {
      const session = getSession();
      if (!session) return null;
      return session;
    },

    // Register new user — stores in localStorage
    register: async ({ email, password }) => {
      const users = getUsers();
      const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existing) throw new Error("An account with this email already exists.");
      const hash = await hashPassword(password);
      const user = {
        id: makeId(),
        email,
        full_name: email.split("@")[0],
        role: users.length === 0 ? "admin" : "user", // first user is admin
        is_admin: users.length === 0,
        created_at: new Date().toISOString(),
        password_hash: hash,
      };
      users.push(user);
      saveUsers(users);
      // Return OTP placeholder (we skip OTP for local auth, go straight to verified)
      return { status: "registered", email };
    },

    // Verify OTP — we skip real OTP, just complete the sign-in
    verifyOtp: async ({ email }) => {
      const users = getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) throw new Error("Account not found. Please register again.");
      const { password_hash: _, ...safeUser } = user;
      saveSession(safeUser);
      return { access_token: "local_" + makeId(), user: safeUser };
    },

    resendOtp: async () => ({ status: "sent" }),

    // Login with email/password
    loginWithEmailAndPassword: async ({ email, password }) => {
      const users = getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) throw new Error("No account found with this email.");
      const hash = await hashPassword(password);
      if (hash !== user.password_hash) throw new Error("Incorrect password.");
      const { password_hash: _, ...safeUser } = user;
      saveSession(safeUser);
      return { access_token: "local_" + makeId(), user: safeUser };
    },

    // Change password
    changePassword: async ({ currentPassword, newPassword }) => {
      const session = getSession();
      if (!session) throw new Error("Not signed in.");
      const users = getUsers();
      const idx = users.findIndex(u => u.id === session.id);
      if (idx === -1) throw new Error("Account not found.");
      const currentHash = await hashPassword(currentPassword);
      if (currentHash !== users[idx].password_hash) throw new Error("Current password is incorrect.");
      users[idx].password_hash = await hashPassword(newPassword);
      saveUsers(users);
      return { status: "ok" };
    },

    // Reset password by email (sends a "magic" code — we just update directly for demo)
    resetPassword: async ({ email, newPassword }) => {
      const users = getUsers();
      const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
      if (idx === -1) throw new Error("No account found with this email.");
      users[idx].password_hash = await hashPassword(newPassword);
      saveUsers(users);
      return { status: "ok" };
    },

    setToken: (token) => {
      // No-op — session is managed via localStorage user object
      void token;
    },

    logout: async () => {
      clearSession();
    },
  },

  entities: {},
};

// ── Admin helpers exposed for the admin panel ─────────────────────────────
export function adminGetAllUsers() {
  return getUsers().map(({ password_hash: _, ...u }) => u);
}
