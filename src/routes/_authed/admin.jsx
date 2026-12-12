import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock, Users, Shield, AlertTriangle, Activity, Database, Terminal } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import AdminPasswordGate from "@/components/admin/AdminPasswordGate";
import TrafficPanel from "@/components/admin/TrafficPanel";
import VisitorLog from "@/components/admin/VisitorLog";
import ThreatDetector from "@/components/admin/ThreatDetector";
import { adminGetAllUsers } from "@/api/base44Client";
import { trackPageView } from "@/lib/adminTracking";
import { requireAdmin } from "@/lib/auth-middleware";
import { AntiReverse } from "@/lib/anti-reverse";

export const Route = createFileRoute("/_authed/admin")({
  ssr: false,
  beforeLoad: requireAdmin,
  head: () => ({
    meta: [
      { title: "Admin Security Panel — BriefReady" },
      { name: "description", content: "Traffic analytics, visitor logs, threat detection, and security monitoring for BriefReady." },
      { name: "robots", content: "noindex, nofollow" },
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

  const [securityStatus, setSecurityStatus] = useState(null);

  useEffect(() => {
    trackPageView("/admin");
    // Check security status
    checkSecurityStatus();
  }, []);

  function handleLock() {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("admin_unlocked");
    }
    setUnlocked(false);
  }

  async function checkSecurityStatus() {
    try {
      const violations = AntiReverse.getViolationCount();
      const devtoolsOpen = AntiReverse.isDevToolsOpen();
      const debuggerAttached = AntiReverse.isDebuggerAttached();

      setSecurityStatus({
        violations,
        devtoolsOpen,
        debuggerAttached,
        status: violations > 20 ? "critical" : violations > 10 ? "warning" : violations > 0 ? "caution" : "secure",
      });
    } catch {
      setSecurityStatus({ status: "unknown" });
    }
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
        {/* Security Status Overview */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Security Status</p>
            <h2 className="mt-1 font-heading text-lg font-medium">Runtime Protection</h2>
          </div>
          <SecurityStatusCard status={securityStatus} onRefresh={checkSecurityStatus} />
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

        {/* Security Events Log */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Events</p>
            <h2 className="mt-1 font-heading text-lg font-medium flex items-center gap-2">
              <Terminal className="h-4 w-4 text-primary" />
              Security Event Log
            </h2>
          </div>
          <SecurityEventLog />
        </section>

        {/* Anti-Reverse Engineering Status */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Protection</p>
            <h2 className="mt-1 font-heading text-lg font-medium flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Anti-Reverse Engineering
            </h2>
          </div>
          <AntiReverseStatus />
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

        {/* System Integrity */}
        <section>
          <div className="mb-3">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Integrity</p>
            <h2 className="mt-1 font-heading text-lg font-medium flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              System Integrity Check
            </h2>
          </div>
          <IntegrityCheck />
        </section>
      </div>
    </AppShell>
  );
}

function SecurityStatusCard({ status, onRefresh }) {
  if (!status) return null;

  const statusConfig = {
    secure: { label: "SECURE", color: "text-success", bg: "bg-success/10", icon: Shield },
    caution: { label: "CAUTION", color: "text-warn", bg: "bg-warn/10", icon: AlertTriangle },
    warning: { label: "WARNING", color: "text-warn", bg: "bg-warn/10", icon: AlertTriangle },
    critical: { label: "CRITICAL", color: "text-danger", bg: "bg-danger/10", icon: AlertTriangle },
    unknown: { label: "UNKNOWN", color: "text-muted-foreground", bg: "bg-white/5", icon: AlertTriangle },
  };

  const config = statusConfig[status.status] || statusConfig.unknown;
  const Icon = config.icon;

  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl ${config.bg}`}>
            <Icon className={`h-6 w-6 ${config.color}`} />
          </div>
          <div>
            <p className="font-heading text-lg font-semibold">Anti-Tamper Status</p>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em]">{config.label}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12.5px]">
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <Activity className={`h-3.5 w-3.5 ${status.devtoolsOpen ? "text-danger" : "text-success"}`} />
            DevTools: {status.devtoolsOpen ? "DETECTED" : "Clean"}
          </span>
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <Terminal className={`h-3.5 w-3.5 ${status.debuggerAttached ? "text-danger" : "text-success"}`} />
            Debugger: {status.debuggerAttached ? "ATTACHED" : "Clean"}
          </span>
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05]">
            <AlertTriangle className={`h-3.5 w-3.5 ${status.violations > 10 ? "text-danger" : status.violations > 0 ? "text-warn" : "text-success"}`} />
            Violations: {status.violations}
          </span>
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/[0.04] text-[12.5px] transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Activity className="h-3.5 w-3.5 animate-spin" />
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}

function SecurityEventLog() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    // In production, fetch from your logging endpoint
    // For now, show mock data structure
    const mockEvents = [
      { id: 1, type: "devtools_opened", timestamp: new Date(Date.now() - 3600000).toISOString(), severity: "medium", details: { method: "dimension_timing" } },
      { id: 2, type: "prompt_injection_attempt", timestamp: new Date(Date.now() - 7200000).toISOString(), severity: "high", details: { projectType: "web_app", originalLength: 1500, sanitizedLength: 1480 } },
      { id: 3, type: "rate_limit_exceeded", timestamp: new Date(Date.now() - 10800000).toISOString(), severity: "medium", details: { endpoint: "analyzeClientBrief", userId: "user_123" } },
      { id: 4, type: "integrity_violation", timestamp: new Date(Date.now() - 14400000).toISOString(), severity: "high", details: { type: "function_tampering", function: "fetch" } },
      { id: 5, type: "auth_failure", timestamp: new Date(Date.now() - 18000000).toISOString(), severity: "low", details: { error: "Invalid token", ip: "192.168.1.1" } },
    ];
    setEvents(mockEvents);
  }, []);

  const severityColors = {
    critical: "bg-danger/20 text-danger border-danger/30",
    high: "bg-warn/20 text-warn border-warn/30",
    medium: "bg-primary/20 text-primary border-primary/30",
    low: "bg-success/20 text-success border-success/30",
  };

  const typeLabels = {
    devtools_opened: "DevTools Opened",
    debugger_attached: "Debugger Attached",
    prompt_injection_attempt: "Prompt Injection",
    rate_limit_exceeded: "Rate Limit Exceeded",
    integrity_violation: "Integrity Violation",
    auth_failure: "Auth Failure",
    unauthorized_access: "Unauthorized Access",
    script_injection: "Script Injection",
    eval_usage: "Eval Usage",
    prototype_pollution_attempt: "Prototype Pollution",
    dom_clobbering_attempt: "DOM Clobbering",
  };

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="border-b border-white/[0.07]">
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Time</th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Event Type</th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Severity</th>
              <th className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Details</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                  {new Date(event.timestamp).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-mono text-foreground/80">
                  {typeLabels[event.type] || event.type}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border ${severityColors[event.severity] || severityColors.low}`}>
                    {event.severity.toUpperCase()}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                  {JSON.stringify(event.details).slice(0, 80)}
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No security events recorded
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-white/[0.07] px-4 py-2.5">
        <p className="font-mono text-[10px] text-white/25">{events.length} events in last 24h</p>
      </div>
    </div>
  );
}

function AntiReverseStatus() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const check = async () => {
      const result = await AntiReverse.verifyIntegrity();
      setStatus(result);
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!status) return <div className="glass rounded-2xl p-6 text-center text-muted-foreground">Checking...</div>;

  return (
    <div className="glass rounded-2xl p-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatusCard
          title="DOM Integrity"
          value={status.dom.length === 0 ? "Clean" : `${status.dom.length} Issues`}
          icon={status.dom.length === 0 ? Shield : AlertTriangle}
          color={status.dom.length === 0 ? "text-success" : "text-danger"}
          details={status.dom.slice(0, 3).map(d => d.type).join(", ") || "No violations"}
        />
        <StatusCard
          title="Code Integrity"
          value={status.code.length === 0 ? "Clean" : `${status.code.length} Issues`}
          icon={status.code.length === 0 ? Shield : AlertTriangle}
          color={status.code.length === 0 ? "text-success" : "text-danger"}
          details={status.code.slice(0, 3).map(d => d.type).join(", ") || "No violations"}
        />
        <StatusCard
          title="Overall Status"
          value={status.clean ? "SECURE" : "COMPROMISED"}
          icon={status.clean ? Shield : AlertTriangle}
          color={status.clean ? "text-success" : "text-danger"}
          details={status.clean ? "All checks passed" : "Immediate attention required"}
        />
        <StatusCard
          title="Violations"
          value={AntiReverse.getViolationCount().toString()}
          icon={Activity}
          color="text-primary"
          details="Total security violations this session"
        />
      </div>
    </div>
  );
}

function StatusCard({ title, value, icon: Icon, color, details }) {
  return (
    <div className="glass-soft rounded-xl p-5">
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg bg-white/[0.05] ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{title}</p>
          <p className="mt-1 font-heading text-lg font-semibold {color}">{value}</p>
          <p className="mt-1 text-[11px] text-muted-foreground truncate">{details}</p>
        </div>
      </div>
    </div>
  );
}

function IntegrityCheck() {
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const runCheck = async () => {
    setChecking(true);
    try {
      const integrity = await AntiReverse.verifyIntegrity();
      setResult(integrity);
    } catch (err) {
      setResult({ clean: false, error: err.message });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    runCheck();
  }, []);

  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="font-heading text-lg font-semibold">Client-Side Integrity Verification</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Verifies DOM integrity, code integrity, and detects tampering attempts in real-time.
          </p>
        </div>

        <button
          onClick={runCheck}
          disabled={checking}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/[0.04] text-[13px] transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          {checking ? (
            <>
              <Activity className="h-4 w-4 animate-spin" />
              Checking...
            </>
          ) : (
            <>
              <Activity className="h-4 w-4" />
              Run Integrity Check
            </>
          )}
        </button>
      </div>

      {result && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <IntegrityResultCard
            title="DOM Integrity"
            passed={result.dom.length === 0}
            issues={result.dom.length}
            details={result.dom.slice(0, 3).map(d => d.type)}
          />
          <IntegrityResultCard
            title="Code Integrity"
            passed={result.code.length === 0}
            issues={result.code.length}
            details={result.code.slice(0, 3).map(d => d.type)}
          />
        </div>
      )}
    </div>
  );
}

function IntegrityResultCard({ title, passed, issues, details }) {
  return (
    <div className={`glass-soft rounded-xl p-4 border ${passed ? "border-success/20" : "border-danger/20"}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{title}</p>
          <p className="mt-1 font-heading text-xl font-semibold {passed ? 'text-success' : 'text-danger'}">
            {passed ? "PASS" : "FAIL"}
          </p>
        </div>
        <div className={`w-3 h-3 rounded-full ${passed ? "bg-success" : "bg-danger"}`} />
      </div>
      {issues > 0 && (
        <p className="mt-2 font-mono text-[10px] text-danger">
          Issues: {details.join(", ")}
        </p>
      )}
    </div>
  );
}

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
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead>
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
                    u.role === "admin"
                      ? "bg-primary/15 text-primary"
                      : "bg-white/[0.07] text-muted-foreground"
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