import { useState, useEffect } from "react";
import { ShieldAlert, RefreshCw } from "lucide-react";
import { detectThreats } from "@/lib/adminTracking";

const BOT_PATTERNS = ["curl", "python", "scrapy", "wget", "go-http", "bot", "crawler", "spider", "phantom", "headless", "selenium", "puppeteer", "playwright", "webdriver"];

function SeverityBadge({ severity }) {
  const styles = {
    HIGH: "border-red-500/40 bg-red-500/10 text-red-400",
    MEDIUM: "border-orange-500/40 bg-orange-500/10 text-orange-400",
    LOW: "border-blue-500/40 bg-blue-500/10 text-blue-400",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${styles[severity] || styles.LOW}`}>
      {severity}
    </span>
  );
}

export default function ThreatDetector() {
  const [threats, setThreats] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const data = await detectThreats();
      setThreats(data);
    } catch (err) {
      console.error("[ThreatDetector] Failed to detect threats:", err);
      setThreats([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div className="glass rounded-3xl p-5">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-primary" />
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Security Alerts</p>
          <span className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold ${threats.length > 0 ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400"}`}>
            {threats.length}
          </span>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-medium text-white transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #ff780a 0%, #d94d1a 100%)', boxShadow: '0 2px 10px rgba(255,120,10,0.3)', border: '1px solid rgba(255,255,255,0.15)' }}
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : threats.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-green-500/20 bg-green-500/[0.06] px-4 py-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-500/15">
            <ShieldAlert className="h-4 w-4 text-green-400" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-green-400">All Clear</p>
            <p className="text-[12px] text-muted-foreground">No suspicious activity detected</p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-white/[0.07]">
                <th className="pb-2 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">IP</th>
                <th className="pb-2 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Requests</th>
                <th className="pb-2 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Reason</th>
                <th className="pb-2 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Severity</th>
              </tr>
            </thead>
            <tbody>
              {threats.map((t, i) => (
                <tr key={i} className="border-b border-white/[0.04] hover:bg-white/[0.02]">
                  <td className="py-2 pr-4 font-mono text-foreground/80">{t.ip}</td>
                  <td className="py-2 pr-4 text-foreground/70">{t.count}</td>
                  <td className="max-w-[200px] truncate py-2 pr-4 text-muted-foreground">{t.reason}</td>
                  <td className="py-2"><SeverityBadge severity={t.severity} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Known bot patterns info */}
      <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
        <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">Monitored Bot Patterns</p>
        <div className="flex flex-wrap gap-1.5">
          {BOT_PATTERNS.map((p) => (
            <span key={p} className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}