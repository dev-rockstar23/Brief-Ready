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
// A single blob that physically morphs:
//   pill shape → collapses into a circle → travels → expands back into pill
// Rendered as a position:absolute element inside the nav container.

function LiquidNav({ pathname }) {
  const navRef = useRef(null);
  const blobRef = useRef(null);
  const linkRefs = useRef({});
  const prevPathRef = useRef(null);

  // Register each link ref
  const setLinkRef = (to) => (el) => { linkRefs.current[to] = el; };

  // Measure a nav link's rect relative to the nav container
  const getRect = (to) => {
    const link = linkRefs.current[to];
    const nav = navRef.current;
    if (!link || !nav) return null;
    const lr = link.getBoundingClientRect();
    const nr = nav.getBoundingClientRect();
    return { left: lr.left - nr.left, width: lr.width, height: lr.height, top: lr.top - nr.top };
  };

  // Apply geometry to blob directly (no transition — we drive it in JS)
  const applyBlob = (left, top, width, height, borderRadius) => {
    const b = blobRef.current;
    if (!b) return;
    b.style.left = `${left}px`;
    b.style.top = `${top}px`;
    b.style.width = `${width}px`;
    b.style.height = `${height}px`;
    b.style.borderRadius = borderRadius;
  };

  useEffect(() => {
    const blob = blobRef.current;
    if (!blob) return;

    const activeRect = getRect(pathname);
    if (!activeRect) return;

    const prev = prevPathRef.current;
    prevPathRef.current = pathname;

    // First render — snap into place with no animation
    if (!prev || prev === pathname) {
      blob.style.transition = "none";
      applyBlob(
        activeRect.left, activeRect.top,
        activeRect.width, activeRect.height,
        "999px"
      );
      blob.style.opacity = "1";
      return;
    }

    const fromRect = getRect(prev) || activeRect;
    const h = activeRect.height;

    // ── Phase 1: collapse current pill → small circle (110ms) ──────────────
    blob.style.transition = "left 0.11s ease-in, top 0.11s ease-in, width 0.11s ease-in, height 0.11s ease-in, border-radius 0.11s ease-in";
    const collapseX = fromRect.left + fromRect.width / 2 - h / 2;
    applyBlob(collapseX, fromRect.top, h, h, "50%");

    // ── Phase 2: travel to target as a circle (280ms spring) ───────────────
    const travelDelay = 120;
    const targetX = activeRect.left + activeRect.width / 2 - h / 2;
    setTimeout(() => {
      blob.style.transition = "left 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)";
      blob.style.left = `${targetX}px`;
      blob.style.top = `${activeRect.top}px`;
    }, travelDelay);

    // ── Phase 3: expand back into pill shape (160ms) ────────────────────────
    const expandDelay = travelDelay + 260;
    setTimeout(() => {
      blob.style.transition = "left 0.16s ease-out, width 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), border-radius 0.18s ease-out";
      blob.style.left = `${activeRect.left}px`;
      blob.style.width = `${activeRect.width}px`;
      blob.style.borderRadius = "999px";
    }, expandDelay);

    // ── Phase 4: orange→gold shimmer flash ─────────────────────────────────
    setTimeout(() => {
      blob.classList.add("blob-flash");
      setTimeout(() => blob.classList.remove("blob-flash"), 500);
    }, expandDelay + 100);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div ref={navRef} className="liquid-nav-wrap">
      {/* The morphing blob */}
      <span ref={blobRef} className="liquid-blob" aria-hidden="true" />

      {/* Nav links — text sits above the blob via z-index */}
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

        /* The single morphing blob — resting = glass pill, same as original nav */
        .liquid-blob {
          position: absolute;
          top: 0;
          left: 0;
          pointer-events: none;
          z-index: 0;
          border-radius: 999px;
          opacity: 0;
          /* Glass pill — matches original active nav style */
          background: rgba(255, 255, 255, 0.09);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.14),
            0 1px 3px rgba(0, 0, 0, 0.12);
        }

        /* Orange+gold shimmer strips sweep left→right TWICE on landing */
        @keyframes blob-flash-anim {
          /* strip 1 enters from left */
          0%   { background: rgba(255,255,255,0.09); }
          8%   { background: linear-gradient(90deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.09) 15%, rgba(255,160,30,0.7) 30%, rgba(255,210,70,0.85) 45%, rgba(255,160,30,0.7) 60%, rgba(255,255,255,0.09) 75%); }
          /* strip 1 exits right, strip 2 enters from left */
          30%  { background: linear-gradient(90deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.09) 55%, rgba(255,140,20,0.65) 70%, rgba(255,200,60,0.8) 82%, rgba(255,140,20,0.65) 92%, rgba(255,255,255,0.09) 100%); }
          /* strip 2 sweeps through */
          55%  { background: linear-gradient(90deg, rgba(255,140,20,0.6) 0%, rgba(255,200,60,0.75) 15%, rgba(255,140,20,0.6) 30%, rgba(255,255,255,0.09) 45%); }
          /* strip 2 exits, return to glass */
          80%  { background: rgba(255,255,255,0.09); }
          100% { background: rgba(255,255,255,0.09); }
        }
        .liquid-blob.blob-flash {
          animation: blob-flash-anim 0.72s ease forwards;
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.14),
            0 1px 3px rgba(0, 0, 0, 0.12);
        }

        /* Nav link text above the blob */
        .liquid-nav-link {
          position: relative;
          z-index: 10;
          white-space: nowrap;
          border-radius: 999px;
          padding: 8px 10px;
          font-size: 12.5px;
          transition: color 0.2s ease;
          text-decoration: none;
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
