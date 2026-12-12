import { ArrowLeft, Lock, Mail } from "lucide-react";
import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";

// Simplified reset: enter email + new password directly (no email token needed for local auth)
export function ForgotPasswordPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (newPassword !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      await base44.auth.resetPassword({ email, newPassword });
      setDone(true);
    } catch (err) {
      setError(err.message || "Could not reset password. Check that this email is registered.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout icon={Mail} title="Reset password" subtitle="Enter your email and choose a new password">
      {done ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-foreground">Password reset successfully! You can now log in with your new password.</p>
          <AuthLink to="/login" returnTo={returnTo}
            className="inline-flex h-12 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Go to log in
          </AuthLink>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <AuthError>{error}</AuthError>
          <div className="space-y-2">
            <Label htmlFor="forgot-email">Email address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="forgot-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required disabled={busy} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="forgot-new-pw">New password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="forgot-new-pw" type="password" autoComplete="new-password" placeholder="Min. 8 characters"
                value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-12 pl-10" required disabled={busy} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="forgot-confirm">Confirm new password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="forgot-confirm" type="password" autoComplete="new-password" placeholder="••••••••"
                value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" required disabled={busy} />
            </div>
          </div>
          <SubmitButton busy={busy} busyLabel="Resetting...">Reset password</SubmitButton>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <AuthLink to="/login" returnTo={returnTo}>
          <ArrowLeft className="mr-1 inline h-3 w-3" aria-hidden="true" />
          Back to log in
        </AuthLink>
      </p>
    </AuthLayout>
  );
}
