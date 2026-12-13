import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import TechText from '@/components/ui/TechText';

const NAV = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/questions", label: "Questions" },
  { to: "/guide", label: "Guide" },
];

function initials(user) {
  const source = String(user?.full_name || user?.email || "").trim();
  if (!source) return "·";
  return source.split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

// ── 4-block logo ──────────────────────────────────────────────────────────────
// At rest: 4 squares sit in a 2×2 grid with a 3px gap.
// On hover: each square moves to its own corner (top-left, top-right, etc.)
// and lights up, then springs back on mouse-leave.
function BlockLogo() {
  return (
    <span
      className="logo-grid relative grid h-7 w-7 grid-cols-2 gap-[3px]"
      aria-hidden="true"
    >
      {/* top-left */}
      <span className="logo-block logo-block--tl rounded-[3px] bg-primary/70" />
      {/* top-right */}
      <span className="logo-block logo-block--tr rounded-[3px] bg-white/30" />
      {/* bottom-left */}
      <span className="logo-block logo-block--bl rounded-[3px] bg-white/30" />
      {/* bottom-right */}
      <span className="logo-block logo-block--br rounded-[3px] bg-primary" />
    </span>
  );
}

// ── Animated wordmark — Pricedown font + TechText interactive effects ─────────
function BriefReadyWordmark() {
  return (
    <div style={{ width: '170px', height: '34px', position: 'relative' }}>
      <TechText
        text="Brief Ready"
        fontSize={22}
        fontWeight={900}
        fontFamily="Pricedown Bl, sans-serif"
        color="#f4f1ec"
        accentColor="#ff780a"
        reveal="letter"
        specks={10}
        dashLength={3}
        dashGap={2}
        strokeWidth={1.5}
        sweep={true}
        speed={0.7}
        clickKick={true}
        intro="none"
        guides={false}
        selection={true}
        labels={false}
        draggable={true}
        bounce={0.5}
        letterSpacing={-0.02}
      />
    </div>
  );
}

export default function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();

  const handleAnalyzeBrief = (e) => {
    e.preventDefault();
    // If on homepage, scroll to IntakeForm
    if (pathname === "/") {
      const intakeForm = document.querySelector("#intake-form");
      if (intakeForm) {
        intakeForm.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      // If on other page, navigate to home and scroll after navigation
      window.location.href = "/#intake-form";
    }
  };

  return (
    <>
      {/* Inject keyframe styles once */}
      <style>{`
        /* ── 4-block logo open/close ── */
        .logo-block {
          transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1),
                      background-color 0.22s ease;
        }
        /* hover: each block drifts to its corner */
        .logo-grid:hover .logo-block--tl { transform: translate(-3px, -3px); background-color: #ff780a; }
        .logo-grid:hover .logo-block--tr { transform: translate( 3px, -3px); background-color: rgba(255,255,255,0.75); }
        .logo-grid:hover .logo-block--bl { transform: translate(-3px,  3px); background-color: rgba(255,255,255,0.75); }
        .logo-grid:hover .logo-block--br { transform: translate( 3px,  3px); background-color: #ff780a; }
      `}</style>

      <header className="glass-nav sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">

          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <BlockLogo />
            <BriefReadyWordmark />
          </Link>

          <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
            {NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "whitespace-nowrap rounded-full px-2.5 py-2 text-[12.5px] transition-colors",
                    active
                      ? "bg-white/[0.09] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleAnalyzeBrief}
              className="group hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] font-medium transition-all duration-200 hover:border-primary/40 hover:bg-primary/10 hover:text-primary sm:inline-flex"
            >
              Analyze a brief
              <span className="text-[11px] text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary">
                →
              </span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => logout()}
                title={`Signed in as ${user.email || user.full_name || "you"} · sign out`}
                className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1 pr-2.5 transition-colors hover:border-white/25"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/[0.08] font-heading text-[10px] font-semibold text-foreground/80">
                  {initials(user)}
                </span>
                <LogOut className="h-3 w-3 text-muted-foreground transition-colors group-hover:text-foreground" />
              </button>
            )}
          </div>

        </div>
      </header>
    </>
  );
}
