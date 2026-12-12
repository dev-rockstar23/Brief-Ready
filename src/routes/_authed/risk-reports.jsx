import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import AppShell from "@/components/shell/AppShell";
import RiskOverview from "@/components/reports/RiskOverview";
import RiskDistribution from "@/components/reports/RiskDistribution";
import WarningSigns from "@/components/reports/WarningSigns";
import BriefRow from "@/components/dashboard/BriefRow";
import { listBriefs } from "@/lib/briefStore";
import { requireAdmin } from "@/lib/roles";
import { summarize } from "@/lib/briefInsights";

export const Route = createFileRoute("/_authed/risk-reports")({
  head: () => ({
    meta: [
      { title: "Risk reports — BriefReady" },
      { name: "description", content: "Aggregated risk scores and recurring warning signs across your client briefs." },
    ],
  }),
  beforeLoad: requireAdmin,
  component: RiskReportsPage,
});

const PIE_COLORS = ["#22c55e", "#ef4444", "#ff6b35"];

function buildRiskTrend(rows) {
  // Group rows by created_date day, compute avg score per day, last 30 days
  const today = new Date();
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const byDay = {};
  rows.forEach((row) => {
    if (!row.created_date) return;
    const day = new Date(row.created_date).toISOString().slice(0, 10);
    if (!byDay[day]) byDay[day] = { sum: 0, count: 0 };
    byDay[day].sum += row.risk?.score ?? 0;
    byDay[day].count += 1;
  });
  return days.map((day) => ({
    day: day.slice(5), // "MM-DD"
    avg: byDay[day] ? Math.round(byDay[day].sum / byDay[day].count) : 0,
  }));
}

function RiskReportsPage() {
  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    listBriefs()
      .then((rows) => alive && setBriefs(rows))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => summarize(briefs), [briefs]);
  const ranked = useMemo(() => [...stats.rows].sort((a, b) => b.risk.score - a.risk.score), [stats.rows]);

  const pieData = useMemo(() => {
    const unclear = Math.max(0, stats.total * 3 - stats.confirmed - stats.missing);
    return [
      { name: "Confirmed", value: stats.confirmed },
      { name: "Missing", value: stats.missing },
      { name: "Unclear", value: unclear },
    ].filter((d) => d.value > 0);
  }, [stats]);

  const trendData = useMemo(() => buildRiskTrend(stats.rows), [stats.rows]);

  function handleExport() {
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), stats, briefs: stats.rows },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "risk-report.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      eyebrow="Risk"
      title="Risk reports"
      description="Where the risk in your pipeline actually comes from, aggregated across every brief you have analyzed."
      actions={
        <button
          type="button"
          onClick={handleExport}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
        >
          Export JSON
        </button>
      }
    >
      {loading ? (
        <div className="space-y-3">
          <div className="glass h-[196px] animate-pulse rounded-3xl opacity-60" />
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="glass h-[180px] animate-pulse rounded-3xl opacity-60" />
            <div className="glass h-[180px] animate-pulse rounded-3xl opacity-60" />
          </div>
        </div>
      ) : stats.total === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/[0.14] bg-white/[0.02] px-6 py-16 text-center backdrop-blur-xl">
          <p className="font-heading text-lg font-medium">No risk to report yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            Analyze a client message first. Every brief contributes its score and warning signs to this report.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-[12.5px] transition-colors hover:border-primary/40 hover:text-primary"
          >
            Analyze a client message
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <RiskOverview stats={stats} />

          <div className="grid gap-3 lg:grid-cols-2">
            <RiskDistribution levels={stats.levels} total={stats.total} />
            <WarningSigns signs={stats.signs} />
          </div>

          {/* Risk Breakdown Pie Chart */}
          <div className="glass rounded-3xl p-5">
            <p className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Breakdown</p>
            <h3 className="mb-4 font-heading text-base font-medium">Requirement Status</h3>
            {pieData.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-muted-foreground">No requirement data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "rgba(20,20,28,0.9)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Risk Trend Line Chart */}
          <div className="glass rounded-3xl p-5">
            <p className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Trend</p>
            <h3 className="mb-4 font-heading text-base font-medium">Average Risk Score — Last 30 Days</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 10, fill: "rgba(255,255,255,0.4)" }}
                  axisLine={false}
                  tickLine={false}
                  interval={4}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "rgba(255,255,255,0.4)" }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(20,20,28,0.9)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  itemStyle={{ color: "#ff6b35" }}
                  labelFormatter={(d) => `Date: ${d}`}
                />
                <Line
                  type="monotone"
                  dataKey="avg"
                  stroke="#ff6b35"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: "#ff6b35" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">Ranked</p>
                <h2 className="mt-1.5 font-heading text-lg font-medium">Briefs by risk</h2>
              </div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/25">{ranked.length} briefs</p>
            </div>
            <div className="mt-3 space-y-2">
              {ranked.map((brief, index) => (
                <BriefRow key={brief.id} brief={brief} index={index} />
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}