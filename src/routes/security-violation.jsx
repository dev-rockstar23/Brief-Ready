import { createFileRoute, Link } from "@tanstack/react-router";
import { Shield, AlertTriangle, RefreshCw, Lock } from "lucide-react";
import SpecularButton from "@/components/ui/SpecularButton";

export const Route = createFileRoute("/security-violation")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Security Violation — BriefReady" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SecurityViolationPage,
});

export default function SecurityViolationPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="glass glass-tint rounded-3xl p-8 md:p-12 max-w-md w-full text-center">
        <div className="mx-auto mb-6 w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Shield className="h-8 w-8 text-primary" />
        </div>

        <h1 className="font-heading text-2xl font-bold text-foreground mb-2">
          Security Violation Detected
        </h1>

        <AlertTriangle className="h-8 w-8 text-warn mx-auto mb-4 opacity-60" />

        <p className="text-muted-foreground mb-6 leading-relaxed">
          Our security systems detected unusual activity that violates our terms of service.
          Your session has been restricted to protect your data and our platform.
        </p>

        <div className="glass-soft rounded-xl p-4 mb-6 text-left">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary mb-2">
            What happened
          </p>
          <ul className="space-y-2 text-[13px] text-muted-foreground">
            <li className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-warn" />
              Anti-tampering protection triggered
            </li>
            <li className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-warn" />
              Integrity verification failed
            </li>
            <li className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-warn" />
              Suspicious debugging activity detected
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <Link to="/">
            <SpecularButton
              size="lg"
              radius={24}
              tint="#ff6b35"
              tintOpacity={0.08}
              textColor="#ffffff"
              lineColor="#ff9166"
              baseColor="#d94d1a"
              intensity={1.2}
              idleIntensity={0.4}
              className="font-heading text-[14px] font-semibold"
            >
              <RefreshCw className="h-4 w-4" />
              Return to BriefReady
            </SpecularButton>
          </Link>

          <button
            onClick={() => window.location.reload()}
            className="group flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-[13px] font-medium transition-colors hover:border-primary/40 hover:text-primary"
          >
            <RefreshCw className="h-4 w-4" />
            Reload Page
          </button>
        </div>

        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-white/20">
          If you believe this is an error, please contact support.
        </p>
      </div>
    </div>
  );
}