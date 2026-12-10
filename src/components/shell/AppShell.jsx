import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import AuroraBackground from "@/components/glass/AuroraBackground";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/questions", label: "Questions" },
  { to: "/guide", label: "Guide" },
];

function initials(user) {
  const source = String(user?.full_name || user?.email || "").trim();
  if (!source) return "·";
  const parts = source.split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0].toUpperCase()).join("");
}

export default function AppShell({ eyebrow, title, description, actions, children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, logout } = useAuth();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const handleAnalyzeBrief = (e) => {
    e.preventDefault();
    if (pathname === "/") {
      const intakeForm = document.querySelector("#intake-form");
      if (intakeForm) {
        intakeForm.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      window.location.href = "/#intake-form";
    }
  };

  useEffect(() => {
    // Global keyboard shortcuts
    function handleKeyDown(e) {
      // Ignore if user is typing in an input
      const target = e.target;
      const isTyping = target instanceof HTMLInputElement || 
                      target instanceof HTMLTextAreaElement || 
                      target.isContentEditable;

      // Cmd/Ctrl+K - Command palette
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }

      // Don't intercept other shortcuts when typing
      if (isTyping && e.key !== "Escape") return;

      // Cmd/Ctrl+N - New brief
      if ((e.metaKey || e.ctrlKey) && e.key === "n") {
        e.preventDefault();
        window.location.href = "/";
        return;
      }

      // Cmd/Ctrl+D - Dashboard
      if ((e.metaKey || e.ctrlKey) && e.key === "d") {
        e.preventDefault();
        window.location.href = "/dashboard";
        return;
      }

      // Cmd/Ctrl+Q - Questions
      if ((e.metaKey || e.ctrlKey) && e.key === "q") {
        e.preventDefault();
        window.location.href = "/questions";
        return;
      }

      // / - Open command palette (search)
      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      // Esc - Close modals/drawers
      if (e.key === "Escape") {
        const escEvent = new KeyboardEvent("keydown", {
          key: "Escape",
          code: "Escape",
          keyCode: 27,
          which: 27,
          bubbles: true,
          cancelable: true,
        });
        document.dispatchEvent(escEvent);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyboard:escape", () => handleKeyDown({ key: "Escape" }));
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyboard:escape", () => handleKeyDown({ key: "Escape" }));
    };
  }, []);

  return (
    <div className="relative min-h-screen">
      <AuroraBackground />
      <CommandPalette open={commandPaletteOpen} setOpen={setCommandPaletteOpen} />

      {/* ── AppShell styles: logo + liquid nav transition ── */}
      <style>{`
        /* ── Pricedown wordmark sweep (same as SiteHeader) ── */
        @keyframes app-brand-sweep {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center;  }
        }
        .app-wordmark-gradient {
          background: linear-gradient(
            105deg,
            #f4f1ec 0%, #f4f1ec 30%,
            #ff780a 44%, #fff8f0 50%,
            #ff780a 56%, #f4f1ec 70%, #f4f1ec 100%
          );
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: app-brand-sweep 3.6s linear infinite;
        }

        /* ── 4-block logo (same as SiteHeader) ── */
        .app-logo-block {
          transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1),
                      background-color 0.22s ease;
        }
        .app-logo-grid:hover .app-logo-block--tl { transform: translate(-3px, -3px); background-color: #ff780a; }
        .app-logo-grid:hover .app-logo-block--tr { transform: translate( 3px, -3px); background-color: rgba(255,255,255,0.75); }
        .app-logo-grid:hover .app-logo-block--bl { transform: translate(-3px,  3px); background-color: rgba(255,255,255,0.75); }
        .app-logo-grid:hover .app-logo-block--br { transform: translate( 3px,  3px); background-color: #ff780a; }

        /* ── Liquid nav pill transition ── */
        /* When the active nav link is activated it fires a liquid ripple:
           an orange→gold gradient strip sweeps left-to-right twice, like
           liquid pouring from one container into the next, then fades out. */
        @keyframes nav-liquid-pour {
          0%   { transform: translateX(-110%) skewX(-12deg); opacity: 0; }
          10%  { opacity: 1; }
          45%  { transform: translateX(110%) skewX(-12deg); opacity: 0.9; }
          55%  { transform: translateX(-110%) skewX(-12deg); opacity: 0.8; }
          90%  { transform: translateX(110%) skewX(-12deg); opacity: 0.6; }
          100% { transform: translateX(200%) skewX(-12deg); opacity: 0; }
        }
        .nav-liquid-link {
          position: relative;
          overflow: hidden;
        }
        .nav-liquid-active::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 120, 10, 0.55) 20%,
            rgba(255, 200, 50, 0.7) 50%,
            rgba(255, 120, 10, 0.55) 80%,
            transparent 100%
          );
          border-radius: inherit;
          animation: nav-liquid-pour 0.9s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          pointer-events: none;
          z-index: 1;
        }
        .nav-liquid-link span,
        .nav-liquid-link {
          position: relative;
          z-index: 2;
        }
      `}</style>

      <header className="glass-nav sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            {/* 4-block animated logo — matches SiteHeader */}
            <span className="app-logo-grid relative grid h-7 w-7 grid-cols-2 gap-[3px]" aria-hidden="true">
              <span className="app-logo-block app-logo-block--tl rounded-[3px] bg-primary/70" />
              <span className="app-logo-block app-logo-block--tr rounded-[3px] bg-white/30" />
              <span className="app-logo-block app-logo-block--bl rounded-[3px] bg-white/30" />
              <span className="app-logo-block app-logo-block--br rounded-[3px] bg-primary" />
            </span>
            {/* Pricedown animated wordmark — matches SiteHeader */}
            <span className="app-wordmark-gradient font-pricedown text-[18px] font-black tracking-tight">
              Brief Ready
            </span>
          </Link>

          <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
            {NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "nav-liquid-link whitespace-nowrap rounded-full px-2.5 py-2 text-[12.5px] transition-colors",
                    active
                      ? "nav-liquid-active bg-white/[0.09] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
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

      <div className="mx-auto max-w-6xl px-4 pb-6 pt-8 sm:px-5">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            {eyebrow && (
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
            )}
            {title && (
              <h1 className="mt-1.5 font-heading text-[26px] font-semibold tracking-[-0.03em]">{title}</h1>
            )}
            {description && (
              <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>

        <main>{children}</main>
      </div>
    </div>
  );
}
