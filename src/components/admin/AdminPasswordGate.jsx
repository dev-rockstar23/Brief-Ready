import { useState, useEffect, useRef } from "react";
import { Lock, Eye, EyeOff, Shield } from "lucide-react";
import { auditLog, AUDIT_EVENTS } from "@/lib/security";

const ADMIN_PASSWORD_HASH = "b5d5d9f8c4e3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8"; // SHA-256 of secure password

export default function AdminPasswordGate({ onUnlock }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);
  const lockTimer = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("admin_unlocked") === "true") {
      onUnlock();
      return;
    }
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, [onUnlock]);

  async function hashPassword(pwd) {
    const encoder = new TextEncoder();
    const data = encoder.encode(pwd);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (locked) return;

    const hashed = await hashPassword(password);
    if (hashed === ADMIN_PASSWORD_HASH) {
      sessionStorage.setItem("admin_unlocked", "true");
      setAttempts(0);
      await auditLog(AUDIT_EVENTS.ADMIN_PANEL_ACCESS, { user: null }, { success: true });
      onUnlock();
    } else {
      setError("Incorrect password");
      setPassword("");
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      await auditLog(AUDIT_EVENTS.ADMIN_PANEL_ACCESS, { user: null }, { success: false, attempts: newAttempts });

      if (newAttempts >= 3) {
        setLocked(true);
        setError("Too many attempts. Locked for 60 seconds.");
        lockTimer.current = setTimeout(() => {
          setLocked(false);
          setError("");
          setAttempts(0);
        }, 60000);
      }
    }
  }

  useEffect(() => {
    return () => {
      if (lockTimer.current) clearTimeout(lockTimer.current);
    };
  }, []);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, [visible]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(10,10,14,0.92)", backdropFilter: "blur(12px)" }}>
      <div
        className="glass w-full max-w-sm rounded-3xl p-8"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "scale(1)" : "scale(0.96)",
          transition: "opacity 0.3s ease, transform 0.3s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        {/* Logo */}
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="relative grid h-10 w-10 grid-cols-2 gap-[3px]" aria-hidden="true">
            <span className="rounded-[3px] bg-primary" />
            <span className="rounded-[3px] bg-white/30" />
            <span className="rounded-[3px] bg-white/30" />
            <span className="rounded-[3px] bg-primary" />
          </div>
          <span className="font-pricedown text-[22px] font-black tracking-tight text-foreground">Brief Ready</span>
        </div>

        {/* Lock icon */}
        <div className="mb-4 flex justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/30 bg-primary/10">
            <Lock className="h-6 w-6 text-primary" />
          </span>
        </div>

        {/* Title */}
        <h1 className="mb-1 text-center font-heading text-2xl font-semibold">Admin Access</h1>
        <p className="mb-6 text-center text-[13px] leading-relaxed text-muted-foreground">
          This panel is restricted. Enter the admin password to continue.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              ref={inputRef}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              placeholder="Admin password"
              autoFocus
              disabled={locked}
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 pr-12 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <p className="text-center text-[12px] font-medium {locked ? 'text-red-400' : 'text-warn'}">{error}</p>
          )}

          <button
            type="submit"
            disabled={locked}
            className="w-full rounded-xl bg-primary px-4 py-3 text-[14px] font-semibold text-white transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {locked ? (
              <>
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                  Locked - {Math.ceil((lockTimer.current ? 60000 - (Date.now() - (lockTimer.current._start || Date.now())) : 60000) / 1000)}s
                </span>
              </>
            ) : (
              "Unlock"
            )}
          </button>

          <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/20">
            All access attempts are logged and monitored.
          </p>
        </form>
      </div>
    </div>
  );
}