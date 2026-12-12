import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Loader2, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/shell/AppShell";
import AccentPicker from "@/components/settings/AccentPicker";
import ExportFormatPicker from "@/components/settings/ExportFormatPicker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_PREFS, applyAccent, readPrefs, writePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({
    meta: [
      { title: "Settings — BriefReady" },
      { name: "description", content: "Choose your accent theme and the default format briefs copy out in." },
      { property: "og:title", content: "Settings — BriefReady" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Settings — BriefReady" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");

  useEffect(() => { setPrefs(readPrefs()); }, []);

  function update(patch) {
    const next = writePrefs(patch);
    setPrefs(next);
    if (patch.accent) applyAccent(next.accent);
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwError("");
    if (newPw.length < 8) { setPwError("New password must be at least 8 characters."); return; }
    if (newPw !== confirmPw) { setPwError("Passwords do not match."); return; }
    setPwBusy(true);
    try {
      await base44.auth.changePassword({ currentPassword: currentPw, newPassword: newPw });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      toast.success("Password updated successfully.");
    } catch (err) {
      setPwError(err.message || "Failed to update password. Check your current password.");
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <AppShell
      eyebrow="Preferences"
      title="Settings"
      description="Preferences and account settings for your BriefReady workspace."
    >
      <div className="space-y-3">
        {/* Accent */}
        <section className="glass rounded-3xl p-5 sm:p-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Accent</p>
          <h2 className="mt-2 font-heading text-lg font-medium">UI theme</h2>
          <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
            The colour that carries buttons, highlights and the risk radar.
          </p>
          <div className="mt-4">
            <AccentPicker value={prefs.accent} onChange={(accent) => update({ accent })} />
          </div>
        </section>

        {/* Export */}
        <section className="glass rounded-3xl p-5 sm:p-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Export</p>
          <h2 className="mt-2 font-heading text-lg font-medium">Default export format</h2>
          <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
            What the copy button on a brief puts on your clipboard.
          </p>
          <div className="mt-4">
            <ExportFormatPicker value={prefs.exportFormat} onChange={(exportFormat) => update({ exportFormat })} />
          </div>
        </section>

        {/* Change password */}
        <section className="glass rounded-3xl p-5 sm:p-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">Security</p>
          <h2 className="mt-2 flex items-center gap-2 font-heading text-lg font-medium">
            <KeyRound className="h-4 w-4 text-primary" />
            Change password
          </h2>
          <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
            Update your account password. You will stay signed in after changing it.
          </p>
          <form onSubmit={handleChangePassword} className="mt-5 max-w-sm space-y-4">
            {pwError && (
              <div className="rounded-xl bg-destructive/10 px-4 py-3 text-[12.5px] text-destructive">{pwError}</div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="current-pw" className="text-[12.5px]">Current password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input id="current-pw" type="password" autoComplete="current-password" placeholder="••••••••"
                  value={currentPw} onChange={(e) => setCurrentPw(e.target.value)}
                  className="h-10 pl-9 text-[13px]" required disabled={pwBusy} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-pw" className="text-[12.5px]">New password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input id="new-pw" type="password" autoComplete="new-password" placeholder="Min. 8 characters"
                  value={newPw} onChange={(e) => setNewPw(e.target.value)}
                  className="h-10 pl-9 text-[13px]" required disabled={pwBusy} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-pw" className="text-[12.5px]">Confirm new password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input id="confirm-pw" type="password" autoComplete="new-password" placeholder="••••••••"
                  value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)}
                  className="h-10 pl-9 text-[13px]" required disabled={pwBusy} />
              </div>
            </div>
            <button type="submit" disabled={pwBusy || !currentPw || !newPw || !confirmPw}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50">
              {pwBusy
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating…</>
                : <><KeyRound className="h-3.5 w-3.5" /> Update password</>}
            </button>
          </form>
        </section>

        {/* Reset preferences */}
        <section className="glass-soft flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
          <p className="text-[12px] text-muted-foreground">
            Reset the accent and export format. Briefs and templates are untouched.
          </p>
          <button type="button" onClick={() => update({ ...DEFAULT_PREFS })}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3.5 py-2 text-[12px] text-muted-foreground transition-colors hover:border-white/25 hover:text-foreground">
            <RotateCcw className="h-3 w-3" />
            Reset to defaults
          </button>
        </section>
      </div>
    </AppShell>
  );
}
