import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { getTrafficStats } from "@/lib/adminTracking";

function StatCard({ label, value }) {
  return (
    <div className="glass-soft rounded-2xl p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-3xl font-semibold">{value}</p>
    </div>
  );
}

export default function TrafficPanel() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      const data = await getTrafficStats();
      if (mounted) setStats(data);
    }
    load();
    const interval = setInterval(load, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  if (!stats) return null;

  const hasData = stats.totalViews > 0;
  const topPage = stats.topPages[0]?.pathname ?? "—";

  return (
    <div className="space-y-4">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total Page Views" value={stats.totalViews} />
        <StatCard label="Unique Sessions" value={stats.uniqueSessions} />
        <StatCard label="Active Users" value={stats.activeUsers} />
        <StatCard label="Top Page" value={topPage} />
      </div>

      {!hasData ? (
        <div className="glass rounded-3xl px-6 py-14 text-center">
          <p className="font-heading text-base font-medium text-muted-foreground">
            No traffic data yet. Visit some pages first.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Top Pages bar chart */}
          <div className="glass rounded-3xl p-5">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Top Pages</p>
            {stats.topPages.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No page data.</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stats.topPages} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="pathname"
                    tick={{ fontSize: 11, fill: "rgba(255,255,255,0.45)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "rgba(255,255,255,0.45)" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(20,20,28,0.9)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                    itemStyle={{ color: "#ff6b35" }}
                    cursor={{ fill: "rgba(255,107,53,0.08)" }}
                  />
                  <Bar dataKey="count" fill="#ff6b35" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Visit Timeline line chart */}
          <div className="glass rounded-3xl p-5">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">Today's Traffic</p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats.hourlyToday} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: "rgba(255,255,255,0.45)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(h) => `${h}h`}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "rgba(255,255,255,0.45)" }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(20,20,28,0.9)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  itemStyle={{ color: "#ff6b35" }}
                  labelFormatter={(h) => `Hour ${h}:00`}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#ff6b35"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: "#ff6b35" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}