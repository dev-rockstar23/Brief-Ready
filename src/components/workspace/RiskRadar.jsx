import { ShieldAlert } from "lucide-react";
import { riskLevelMeta } from "@/lib/risk";
import { riskTone } from "./RiskBadge";

export default function RiskRadar({ risk }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const color = riskTone(risk.score);
  const offset = circumference * (1 - risk.score / 100);

  return (
    <section className="glass rounded-3xl p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
        <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Risk radar</span>
      </div>

      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative h-[112px] w-[112px] shrink-0 self-center sm:self-start">
          <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
            <circle cx="56" cy="56" r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7" />
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 700ms cubic-bezier(0.22,1,0.36,1), stroke 400ms" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-heading text-[26px] font-semibold leading-none tabular-nums" style={{ color }}>
              {risk.score}
            </span>
            <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/30">/ 100</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium" style={{ color }}>
            {riskLevelMeta(risk.score).label}
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {risk.factors.slice(0, 5).map((factor) => (
              <li key={factor.label} className="flex items-baseline justify-between gap-3">
                <span className="text-[11.5px] leading-relaxed text-muted-foreground">{factor.label}</span>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-white/25">+{factor.points}</span>
              </li>
            ))}
            {risk.factors.length === 0 && (
              <li className="text-[11.5px] text-muted-foreground">Nothing flagged. Unusually tidy request.</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}