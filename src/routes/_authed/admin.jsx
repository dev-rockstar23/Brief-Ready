import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock, Users, Shield, AlertTriangle, Activity } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import AdminPasswordGate from "@/components/admin/AdminPasswordGate";
import TrafficPanel from "@/components/admin/TrafficPanel";
import VisitorLog from "@/components/admin/VisitorLog";
import ThreatDetector from "@/components/admin/ThreatDetector";
import { adminGetAllUsers } from "@/api/base44Client";
import { trackPageView } from "@/lib/adminTracking";

export const Route = createFileRoute("/_authed/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin Security Panel — BriefReady" },
      { name: "description", content: "Traffic analytics, visitor logs, threat detection, and security monitoring for BriefReady." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [unlocked, setUnlocked] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("admin_unlocked") === "true";
    }
    return false;
  });

  useEffect(() => {
    trackPageView("/admin");
  }, []);

  function handleLock() {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("admin_unlocked");
    }
    setUnlocked(false);
  }

  if (!unlocked) {
    return <AdminPasswordGate onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <AppShell
      eyebrow="Security"
      title={<span className="heading-gradient">Admin Security Panel</span>}
      description="Traffic analytics, visitor logs, threat detection, and security monitoring for BriefReady."
      actions={
        <button
          type="button"
          onClick={handleLock}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] text-muted-foreground transition-colors hover:border-red-500/30 hover:text-red-400"
        >
          <Lock className="h-3.5 w-3.5" />
          Lock
        </button>
      }
    >
      <div className="space-y-8">
        {/* Security Status */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Protection</p>
            <h2 className="mt-1 font-heading text-lg font-medium flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Security Status
            </h2>
          </div>
          <SecurityStatusCard />
        </section>

        {/* Traffic Analytics */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Analytics</p>
            <h2 className="mt-1 font-heading text-lg font-medium">Traffic Overview</h2>
          </div>
          <TrafficPanel />
        </section>

        {/* Visitor Log */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Monitoring</p>
            <h2 className="mt-1 font-heading text-lg font-medium">Visitor Log</h2>
          </div>
          <VisitorLog />
        </section>

        {/* Threat Detector */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Threats</p>
            <h2 className="mt-1 font-heading text-lg font-medium">Threat Detection</h2>
          </div>
          <ThreatDetector />
        </section>

        {/* Registered Users */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Users</p>
            <h2 className="mt-1 font-heading text-lg font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Registered Accounts
            </h2>
          </div>
          <RegisteredUsers />
        </section>
      </div>
    </AppShell>
  );
}

// ── Security Status Card ───────────────────────────────────────────────────────
function SecurityStatusCard() {
  const [threats, setThreats] = useState([]);
  const [visits, setVisits] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    import("@/lib/adminTracking").then(async (mod) => {
      try {
        const detectedThreats = await mod.detectThreats();
        setThreats(Array.isArray(detectedThreats) ? detectedThreats : []);
      } catch { setThreats([]); }
      try {
        const stats = await mod.getTrafficStats();
        setVisits(stats?.totalViews || 0);
      } catch { setVisits(0); }
    });
  }, []);

  const highThreats = threats.filter((t) => t.severity === "HIGH").length;
  const medThreats = threats.filter((t) => t.severity === "MEDIUM").length;
  const status = highThreats > 0 ? "critical" : medThreats > 0 ? "warning" : "secure";

  const statusConfig = {
    secure: { label: "SECURE", color: "text-success", bg: "border-success/20 bg-success/[0.06]" },
    warning: { label: "WARNING", color: "text-warn", bg: "border-warn/20 bg-warn/[0.06]" },
    critical: { label: "CRITICAL", color: "text-danger", bg: "border-danger/20 bg-danger/[0.06]" },
  };
  const cfg = statusConfig[status];

  return (
    <div className={`glass rounded-2xl p-6 border ${cfg.bg}`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl bg-white/[0.05]`}>
            {status === "secure"
              ? <Shield className={`h-6 w-6 ${cfg.color}`} />
              : <AlertTriangle className={`h-6 w-6 ${cfg.color}`} />}
          </div>
          <div>
            <p className="font-heading text-lg font-semibold">System Status</p>
            <p className={`font-mono text-[12px] font-bold tracking-widest ${cfg.color}`}>{cfg.label}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-[12.5px]">
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <Activity className="h-3.5 w-3.5 text-primary" />
            {visits} total visits
          </span>
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <AlertTriangle className={`h-3.5 w-3.5 ${highThreats > 0 ? "text-danger" : "text-success"}`} />
            {threats.length} threat{threats.length !== 1 ? "s" : ""} detected
          </span>
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <Shield className="h-3.5 w-3.5 text-success" />
            Rate limiting active
          </span>
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <Shield className="h-3.5 w-3.5 text-success" />
            AES-GCM encryption active
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Registered Users ───────────────────────────────────────────────────────────
function RegisteredUsers() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setUsers(adminGetAllUsers());
    }
  }, []);

  if (users.length === 0) {
    return (
      <div className="glass rounded-2xl px-6 py-10 text-center text-[13px] text-muted-foreground">
        No registered users yet.
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="overflow-x-auto" style={{ maxHeight: "360px", overflowY: "auto" }}>
        <table className="w-full text-[12.5px]">
          <thead className="sticky top-0 z-10" style={{ background: "rgba(10,10,15,0.95)" }}>
            <tr className="border-b border-white/[0.07]">
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Name</th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Role</th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Registered</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 font-mono text-foreground/80">{u.email}</td>
                <td className="px-4 py-3 text-foreground/60">{u.full_name || "—"}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    u.role === "admin" ? "bg-primary/15 text-primary" : "bg-white/[0.07] text-muted-foreground"
                  }`}>
                    {u.role || "user"}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                  {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-white/[0.07] px-4 py-2.5">
        <p className="font-mono text-[10px] text-white/25">{users.length} account{users.length !== 1 ? "s" : ""} registered</p>
      </div>
    </div>
  );
}
