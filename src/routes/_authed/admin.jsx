import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import AdminPasswordGate from "@/components/admin/AdminPasswordGate";
import TrafficPanel from "@/components/admin/TrafficPanel";
import VisitorLog from "@/components/admin/VisitorLog";
import ThreatDetector from "@/components/admin/ThreatDetector";
import { trackPageView } from "@/lib/adminTracking";

export const Route = createFileRoute("/_authed/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin Security Panel — BriefReady" },
      { name: "description", content: "Traffic analytics, visitor logs, and threat detection for BriefReady." },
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
      title="Admin Security Panel"
      description="Traffic analytics, visitor logs, and threat detection for BriefReady."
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
      </div>
    </AppShell>
  );
}
