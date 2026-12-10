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

      <header className="glass-nav sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="relative grid h-7 w-7 grid-cols-2 gap-[3px]">
              <span className="rounded-[3px] bg-white/25 transition-colors group-hover:bg-primary" />
              <span className="rounded-[3px] bg-white/25 transition-colors duration-200 group-hover:bg-white/70" />
              <span className="rounded-[3px] bg-white/25 transition-colors duration-300 group-hover:bg-white/70" />
              <span className="rounded-[3px] bg-primary" />
            </span>
            <span className="font-heading text-[17px] font-semibold tracking-tight">BriefReady</span>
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
