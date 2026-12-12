import { useState, useEffect, useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { getVisits, logVisit } from "@/lib/adminTracking";
import SpecularButton from "@/components/ui/SpecularButton";

function parseBrowser(ua) {
  if (!ua) return "Unknown";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Safari")) return "Safari";
  return "Unknown";
}

function relativeTime(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function VisitorLog() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("https://api.ipify.org?format=json");
      const { ip } = await res.json();
      await logVisit(ip, typeof window !== "undefined" ? window.location.pathname : "/");
    } catch {
      await logVisit("unknown", typeof window !== "undefined" ? window.location.pathname : "/");
    }
    const data = await getVisits();
    setVisits(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="glass rounded-3xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Visitor Log</p>
        <SpecularButton
          size="sm"
          radius={20}
          tint="#ff6b35"
          tintOpacity={0.08}
          textColor="#ffffff"
          lineColor="#ff9166"
          baseColor="#d94d1a"
          intensity={1.2}
          idleIntensity={0.4}
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </SpecularButton>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <RefreshCw className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : visits.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-muted-foreground">No visits logged yet.</p>
      ) : (
        <div className="overflow-x-auto" style={{ maxHeight: '420px', overflowY: 'auto' }}>
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 z-10" style={{ background: 'rgba(10,10,15,0.95)', backdropFilter: 'blur(8px)' }}>
              <tr className="border-b border-white/[0.07]">
                <th className="pb-2 pt-1 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">IP</th>
                <th className="pb-2 pt-1 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Time</th>
                <th className="pb-2 pt-1 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Page</th>
                <th className="pb-2 pt-1 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Browser</th>
              </tr>
            </thead>
            <tbody>
              {visits.map((v, i) => (
                <tr key={i} className="border-b border-white/[0.04] hover:bg-white/[0.02]">
                  <td className="py-2 pr-4 font-mono text-foreground/80">{v.ip || "—"}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{relativeTime(v.timestamp)}</td>
                  <td className="max-w-[160px] truncate py-2 pr-4 text-foreground/70">{v.pathname || "/"}</td>
                  <td className="py-2 text-muted-foreground">{parseBrowser(v.userAgent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}