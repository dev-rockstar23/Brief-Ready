import { useState, useEffect } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";

export default function AdminPasswordGate({ onUnlock }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("admin_unlocked") === "true") {
      onUnlock();
      return;
    }
    // Trigger fade-in
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, [onUnlock]);

  function handleSubmit(e) {
    e.preventDefault();
    if (password === "BriefReady") {
      sessionStorage.setItem("admin_unlocked", "true");
      onUnlock();
    } else {
      setError("Incorrect password");
      setPassword("");
    }
  }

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
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              placeholder="Admin password"
              autoFocus
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 pr-12 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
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
            <p className="text-center text-[12px] font-medium text-red-400">{error}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-primary px-4 py-3 text-[14px] font-semibold text-white transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98]"
          >
            Unlock
          </button>
        </form>
      </div>
    </div>
  );
}
