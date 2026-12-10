import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
  return source.split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

// ── LiquidNav ────────────────────────────────────────────────────────────────
// Active pill indicator with two effects:
//   1. SHAPE: Pill shatters into 3 small oval drops → drops travel → reassemble
//   2. TEXT: On landing, orange+gold strips sweep through the active text twice

function LiquidNav({ pathname }) {
  const wrapRef = useRef(null);
  const pillRef = useRef(null);           // the main sliding pill
  const dropsRef = useRef([]);            // 3 satellite drop spans
  const linkRefs = useRef({});
  const prevPathRef = useRef(null);
  const shimmerTimerRef = useRef(null);
  const [shimmerActive, setShimmerActive] = useState(false);

  const setLinkRef = (to) => (el) => { linkRefs.current[to] = el; };

  const getRect = (to) => {
    const link = linkRefs.current[to];
    const wrap = wrapRef.current;
    if (!link || !wrap) return null;
    const lr = link.getBoundingClientRect();
    const nr = wrap.getBoundingClientRect();
    return { left: lr.left - nr.left, top: lr.top - nr.top, width: lr.width, height: lr.height };
  };

  const setDrop = (el, x, y, w, h, opacity, transition) => {
    if (!el) return;
    el.style.transition = transition || "none";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.opacity = String(opacity);
  };

  useEffect(() => {
    const pill = pillRef.current;
    const drops = dropsRef.current;
    if (!pill) return;

    const toRect = getRect(pathname);
    if (!toRect) return;

    const prev = prevPathRef.current;
    prevPathRef.current = pathname;

    // ── First load: snap, no animation ──────────────────────────────────────
    if (!prev || prev === pathname) {
      pill.style.transition = "none";
      pill.style.left = `${toRect.left}px`;
      pill.style.top = `${toRect.top}px`;
      pill.style.width = `${toRect.width}px`;
      pill.style.height = `${toRect.height}px`;
      pill.style.borderRadius = "999px";
      pill.style.opacity = "1";
      drops.forEach((d) => { if (d) d.style.opacity = "0"; });
      return;
    }

    const fromRect = getRect(prev) || toRect;
    const h = fromRect.height;
    const fromCx = fromRect.left + fromRect.width / 2;
    const toCx = toRect.left + toRect.width / 2;
    const midX = (fromCx + toCx) / 2;
    const cy = fromRect.top + h / 2;
    const goingRight = toCx > fromCx;

    // ── Phase 1 (0–130ms): main pill collapses to small circle ──────────────
    const spring = "cubic-bezier(0.34, 1.56, 0.64, 1)";
    pill.style.transition = `left 0.13s ease-in, width 0.13s ease-in, height 0.13s ease-in, border-radius 0.13s ease-in, top 0.13s ease-in`;
    pill.style.left = `${fromCx - h * 0.4}px`;
    pill.style.width = `${h * 0.8}px`;
    pill.style.height = `${h * 0.8}px`;
    pill.style.top = `${fromRect.top + h * 0.1}px`;
    pill.style.borderRadius = "50%";

    // Show 3 satellite drops scattered around the mid-point
    // Drop positions: left of mid, centre-below, right of mid
    const dropConfigs = [
      { dx: goingRight ? -24 : 24, dy: 6,  w: h * 0.45, h: h * 0.55 },
      { dx: 0,                     dy: 10, w: h * 0.6,  h: h * 0.5  },
      { dx: goingRight ? 20 : -20, dy: 5,  w: h * 0.38, h: h * 0.5  },
    ];
    drops.forEach((d, i) => {
      const cfg = dropConfigs[i];
      if (!d || !cfg) return;
      d.style.transition = "none";
      d.style.left = `${fromCx - cfg.w / 2 + cfg.dx * 0.3}px`;
      d.style.top = `${cy - cfg.h / 2 + cfg.dy * 0.3}px`;
      d.style.width = `${cfg.w}px`;
      d.style.height = `${cfg.h}px`;
      d.style.opacity = "0";
      d.style.borderRadius = "50%";
    });

    // ── Phase 2 (130–280ms): drops appear + scatter toward midpoint ─────────
    setTimeout(() => {
      drops.forEach((d, i) => {
        const cfg = dropConfigs[i];
        if (!d || !cfg) return;
        d.style.transition = `left 0.15s ${spring}, top 0.15s ${spring}, opacity 0.1s ease`;
        d.style.left = `${midX - cfg.w / 2 + cfg.dx}px`;
        d.style.top = `${cy - cfg.h / 2 + cfg.dy}px`;
        d.style.opacity = "0.75";
      });
    }, 100);

    // ── Phase 3 (280–460ms): drops + pill travel to target ──────────────────
    setTimeout(() => {
      const easeTravel = "0.18s cubic-bezier(0.4, 0, 0.6, 1)";
      pill.style.transition = `left ${easeTravel}, top ${easeTravel}`;
      pill.style.left = `${toCx - h * 0.4}px`;
      pill.style.top = `${toRect.top + h * 0.1}px`;

      drops.forEach((d, i) => {
        const cfg = dropConfigs[i];
        if (!d || !cfg) return;
        d.style.transition = `left 0.18s ${spring}, top 0.18s ${spring}, opacity 0.12s ease`;
        d.style.left = `${toCx - cfg.w / 2 + cfg.dx}px`;
        d.style.top = `${toRect.top + toRect.height / 2 - cfg.h / 2 + cfg.dy}px`;
        d.style.opacity = "0.6";
      });
    }, 280);

    // ── Phase 4 (460–600ms): drops converge into pill, pill expands ─────────
    setTimeout(() => {
      const absorb = `0.14s ${spring}`;
      drops.forEach((d) => {
        if (!d) return;
        d.style.transition = `left ${absorb}, top ${absorb}, width ${absorb}, height ${absorb}, opacity 0.12s ease`;
        d.style.left = `${toCx - h * 0.3}px`;
        d.style.top = `${toRect.top + h * 0.2}px`;
        d.style.width = `${h * 0.6}px`;
        d.style.height = `${h * 0.6}px`;
        d.style.opacity = "0";
      });
      pill.style.transition = `left 0.15s ${spring}, top 0.15s ${spring}, width 0.15s ${spring}, height 0.15s ${spring}, border-radius 0.15s ${spring}`;
      pill.style.left = `${toRect.left}px`;
      pill.style.top = `${toRect.top}px`;
      pill.style.width = `${toRect.width}px`;
      pill.style.height = `${toRect.height}px`;
      pill.style.borderRadius = "999px";
    }, 460);

    // ── Phase 5 (620ms): orange+gold strip sweeps through active TEXT twice ──
    if (shimmerTimerRef.current) clearTimeout(shimmerTimerRef.current);
    shimmerTimerRef.current = setTimeout(() => {
      setShimmerActive(true);
      setTimeout(() => setShimmerActive(false), 900);
    }, 580);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div ref={wrapRef} className="liquid-nav-wrap">
      {/* Main pill that morphs */}
      <span ref={pillRef} className="liquid-pill" aria-hidden="true" />
      {/* 3 satellite drop elements */}
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          ref={(el) => { dropsRef.current[i] = el; }}
          className="liquid-drop-sat"
          aria-hidden="true"
        />
      ))}

      {/* Nav links */}
      {NAV.map((item) => {
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            ref={setLinkRef(item.to)}
            className={cn(
              "liquid-nav-link",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              active && shimmerActive ? "text-shimmer" : "",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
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
    function handleKeyDown(e) {
      const target = e.target;
      const isTyping = target instanceof HTMLInputElement ||
                      target instanceof HTMLTextAreaElement ||
                      target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }
      if (isTyping && e.key !== "Escape") return;
      if ((e.metaKey || e.ctrlKey) && e.key === "n") { e.preventDefault(); window.location.href = "/"; return; }
      if ((e.metaKey || e.ctrlKey) && e.key === "d") { e.preventDefault(); window.location.href = "/dashboard"; return; }
      if ((e.metaKey || e.ctrlKey) && e.key === "q") { e.preventDefault(); window.location.href = "/questions"; return; }
      if (e.key === "/" && !isTyping) { e.preventDefault(); setCommandPaletteOpen(true); return; }
      if (e.key === "Escape") {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true }));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="relative min-h-screen">
      <AuroraBackground />
      <CommandPalette open={commandPaletteOpen} setOpen={setCommandPaletteOpen} />

      <style>{`
        /* ── Pricedown wordmark (same as SiteHeader) ── */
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

        /* ── Liquid nav ── */
        .liquid-nav-wrap {
          position: relative;
          display: flex;
          align-items: center;
          gap: 2px;
          min-width: 0;
          overflow-x: auto;
        }

        /* Main pill — glass, same as original active nav */
        .liquid-pill {
          position: absolute;
          pointer-events: none;
          z-index: 0;
          border-radius: 999px;
          opacity: 0;
          background: rgba(255, 255, 255, 0.09);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
        }

        /* 3 satellite drop elements — same glass style, oval shaped */
        .liquid-drop-sat {
          position: absolute;
          pointer-events: none;
          z-index: 0;
          opacity: 0;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.13);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }

        /* Nav link text above everything */
        .liquid-nav-link {
          position: relative;
          z-index: 10;
          white-space: nowrap;
          border-radius: 999px;
          padding: 8px 10px;
          font-size: 12.5px;
          transition: color 0.2s ease;
          text-decoration: none;
          overflow: hidden;
        }

        /* ── Orange+gold strip sweeps through TEXT twice on landing ── */
        /* Done with background-clip:text so it only colours the letters */
        @keyframes text-shimmer-sweep {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        .text-shimmer {
          background: linear-gradient(
            90deg,
            #ffffff 0%,
            #ffffff 20%,
            #ff9a2e 35%,
            #ffd060 50%,
            #ff9a2e 65%,
            #ffffff 80%,
            #ffffff 100%
          );
          background-size: 300% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          /* 2 full sweeps in 900ms */
          animation: text-shimmer-sweep 0.45s linear 2;
        }
      `}</style>

      <header className="glass-nav sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">

          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="app-logo-grid relative grid h-7 w-7 grid-cols-2 gap-[3px]" aria-hidden="true">
              <span className="app-logo-block app-logo-block--tl rounded-[3px] bg-primary/70" />
              <span className="app-logo-block app-logo-block--tr rounded-[3px] bg-white/30" />
              <span className="app-logo-block app-logo-block--bl rounded-[3px] bg-white/30" />
              <span className="app-logo-block app-logo-block--br rounded-[3px] bg-primary" />
            </span>
            <span className="app-wordmark-gradient font-pricedown text-[18px] font-black tracking-tight">
              Brief Ready
            </span>
          </Link>

          <LiquidNav pathname={pathname} />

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
