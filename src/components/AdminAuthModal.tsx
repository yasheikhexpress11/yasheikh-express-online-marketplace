import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { GoogleSignInButton } from './tools/WorkspaceHubTab.tsx';

export interface AdminSecurityStatus {
  configured: boolean;
  source: 'env' | 'claimed' | 'unset';
  sessionValid: boolean;
  expiresAt: number | null;
  lockedOut: boolean;
  retryAfterSec: number;
  remainingAttempts: number;
  maxAttempts: number;
  sessionTtlMinutes: number;
}

export function evaluatePasswordRules(password: string) {
  const rules = [
    { key: 'len', label: 'At least 10 characters', ok: password.length >= 10 },
    { key: 'upper', label: 'One uppercase letter (A–Z)', ok: /[A-Z]/.test(password) },
    { key: 'lower', label: 'One lowercase letter (a–z)', ok: /[a-z]/.test(password) },
    { key: 'num', label: 'One number (0–9)', ok: /[0-9]/.test(password) },
    { key: 'sym', label: 'One symbol (!@#$%^&*)', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = rules.filter((r) => r.ok).length;
  const label =
    score <= 1
      ? 'Very Weak'
      : score === 2
      ? 'Weak'
      : score === 3
      ? 'Fair'
      : score === 4
      ? 'Good'
      : 'Strong';
  const color =
    score <= 2 ? '#B91C1C' : score === 3 ? '#D97706' : score === 4 ? '#2563EB' : '#15803D';
  return { rules, score, label, color, isStrong: score === 5 };
}

function PasswordStrengthMeter({ password }: { password: string }) {
  const { rules, score, label, color } = useMemo(
    () => evaluatePasswordRules(password),
    [password]
  );
  if (!password) return null;
  return (
    <div className="mt-2 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2.5 text-xs">
      <div className="mb-1.5 flex items-center justify-between font-bold">
        <span className="text-[var(--muted)]">Password Strength</span>
        <span style={{ color }}>{label}</span>
      </div>
      <div className="mb-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={{ background: n <= score ? color : 'var(--border)' }}
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {rules.map((r) => (
          <div
            key={r.key}
            className="flex items-center gap-1.5 text-[11px]"
            style={{ color: r.ok ? 'var(--success)' : 'var(--muted)' }}
          >
            {r.ok ? (
              <CheckCircle2 size={12} aria-hidden="true" />
            ) : (
              <XCircle size={12} aria-hidden="true" />
            )}
            <span>{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatCountdown(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AdminAuthModal({
  open,
  status,
  onRefreshStatus,
  onClose,
  onUnlocked,
  onGoogleAdminSignIn,
}: {
  open: boolean;
  status: AdminSecurityStatus | null;
  onRefreshStatus: () => Promise<void>;
  onClose: () => void;
  onUnlocked: (token: string, expiresAt: number, source: 'env' | 'claimed') => void;
  onGoogleAdminSignIn: () => Promise<void>;
}) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (!open) {
      setPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      setShowPass(false);
      return;
    }
    void onRefreshStatus();
  }, [open, onRefreshStatus]);

  useEffect(() => {
    if (status?.lockedOut && status.retryAfterSec > 0) {
      setLockSeconds(status.retryAfterSec);
    } else if (status && !status.lockedOut) {
      setLockSeconds(0);
    }
  }, [status]);

  useEffect(() => {
    if (!open || lockSeconds <= 0) return;
    const t = window.setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [open, lockSeconds]);

  if (!open) return null;

  const needsSetup = status ? !status.configured : false;
  const isLocked = lockSeconds > 0;
  const strength = evaluatePasswordRules(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isLocked) return;
    setErrorMsg(null);

    if (needsSetup) {
      if (!strength.isStrong) {
        setErrorMsg('Please meet all 5 strong password rules before continuing.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match. Please re-type carefully.');
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        expiresAt?: number;
        source?: 'env' | 'claimed';
        error?: string;
        lockedOut?: boolean;
        retryAfterSec?: number;
        needsSetup?: boolean;
      };
      if (!res.ok || !data.token || !data.expiresAt) {
        setErrorMsg(data.error || 'Authentication failed. Please try again.');
        if (data.lockedOut && typeof data.retryAfterSec === 'number') {
          setLockSeconds(data.retryAfterSec);
        }
        if (data.needsSetup) {
          await onRefreshStatus();
        }
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      onUnlocked(data.token, data.expiresAt, data.source || 'claimed');
    } catch {
      setErrorMsg('Could not reach the server to verify your password. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adminAuthTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel overflow-hidden" style={{ maxWidth: 460, padding: 0 }}>
        <div
          className="flex items-start justify-between gap-3 px-5 py-4 text-white"
          style={{
            background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
            borderBottom: '2.5px solid var(--orange)',
          }}
        >
          <div className="min-w-0">
            <h3
              id="adminAuthTitle"
              className="m-0 flex items-center gap-2 text-base font-extrabold leading-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <ShieldCheck size={17} aria-hidden="true" className="text-[#FDBA74]" />
              <span>{needsSetup ? 'Set Strong Admin Password' : 'Admin Room Login'}</span>
            </h3>
            <p className="m-0 mt-0.5 text-xs text-slate-200">
              Restricted access for Yasheikh Express administration
            </p>
          </div>
          <button
            type="button"
            aria-label="Close admin login"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">

        <div className="mb-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2.5 text-xs text-[var(--muted)]">
          <div className="flex items-start gap-2">
            <Lock size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--orange)]" />
            <span>
              {needsSetup
                ? 'First-run security setup: Create a strong password (hashed securely on the server). You can also set ADMIN_PASSWORD in Settings → Secrets for permanent protection across restarts.'
                : 'Protected with server-side verification, lockout after 5 wrong tries, and 30-minute auto-lock sessions.'}
            </span>
          </div>
        </div>

        {isLocked && (
          <div className="status-banner status-banner-danger mb-3" style={{ fontSize: '0.82rem' }}>
            <strong>Temporarily Locked:</strong> Too many failed password attempts. Try again in{' '}
            <strong>{formatCountdown(lockSeconds)}</strong> (or sign in below with your verified Admin Google account).
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="form-group">
            <label htmlFor="adminPassInput">
              {needsSetup ? 'Create Strong Admin Password' : 'Admin Password'}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                id="adminPassInput"
                required
                disabled={isLocked || busy}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'Min 10 chars, upper, lower, number, symbol' : 'Enter Admin Password'}
                style={{ paddingRight: '2.5rem' }}
              />
              <button
                type="button"
                aria-label={showPass ? 'Hide password' : 'Show password'}
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  padding: 4,
                  cursor: 'pointer',
                  color: 'var(--muted)',
                }}
              >
                {showPass ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
            {needsSetup && <PasswordStrengthMeter password={password} />}
          </div>

          {needsSetup && (
            <div className="form-group">
              <label htmlFor="adminPassConfirm">Confirm Strong Password</label>
              <input
                type={showPass ? 'text' : 'password'}
                id="adminPassConfirm"
                required
                disabled={isLocked || busy}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your strong password"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLocked || busy}
            className="btn btn-navy"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <KeyRound size={14} aria-hidden="true" />
            {busy
              ? 'Verifying...'
              : needsSetup
              ? 'Save Strong Password & Unlock'
              : 'Unlock Admin Room'}
          </button>
        </form>

        <div className="mt-4">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium text-[var(--muted)]">
            <span className="h-px flex-1 bg-[var(--divider)]" />
            <span>or sign in with Google</span>
            <span className="h-px flex-1 bg-[var(--divider)]" />
          </div>
          <div className="ysx-auth-google">
            <GoogleSignInButton
              label="Sign in as Verified Admin Google Account"
              onClick={() => {
                setErrorMsg(null);
                void onGoogleAdminSignIn().catch((err) =>
                  setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.')
                );
              }}
            />
          </div>
        </div>

        {errorMsg && (
          <div className="status-banner status-banner-danger mt-3" style={{ fontSize: '0.82rem' }}>
            {errorMsg}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

export function ChangeAdminPasswordModal({
  open,
  status,
  adminToken,
  onClose,
  onPasswordChanged,
}: {
  open: boolean;
  status: AdminSecurityStatus | null;
  adminToken: string | null;
  onClose: () => void;
  onPasswordChanged: (token: string, expiresAt: number) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setErrorMsg(null);
      setOkMsg(null);
      setShowPass(false);
    }
  }, [open]);

  if (!open) return null;

  const isEnvManaged = status?.source === 'env';
  const isClaimed = status?.source === 'claimed';
  const strength = evaluatePasswordRules(newPassword);

  async function handleChange(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setOkMsg(null);
    if (!strength.isStrong) {
      setErrorMsg('Please meet all 5 strong password rules.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        expiresAt?: number;
        error?: string;
      };
      if (!res.ok || !data.token || !data.expiresAt) {
        setErrorMsg(data.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      onPasswordChanged(data.token, data.expiresAt);
      setOkMsg('Strong Admin password updated! Your session has been refreshed.');
    } catch {
      setErrorMsg('Network error while updating password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="changeAdminPassTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 460 }}>
        <div className="modal-head">
          <div className="flex items-center gap-2">
            <KeyRound size={17} aria-hidden="true" className="text-[var(--orange)]" />
            <h3 id="changeAdminPassTitle">Admin Password Security</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {isEnvManaged ? (
          <div className="status-banner" style={{ fontSize: '0.84rem' }}>
            Your Admin password is securely managed via the <strong>ADMIN_PASSWORD</strong> server secret. To change it permanently, update <strong>ADMIN_PASSWORD</strong> in <strong>Settings &rarr; Secrets</strong> and restart the app.
          </div>
        ) : (
          <form onSubmit={(e) => void handleChange(e)}>
            <div className="mb-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2.5 text-xs text-[var(--muted)]">
              For permanent protection across server restarts, also add <strong>ADMIN_PASSWORD</strong> in <strong>Settings &rarr; Secrets</strong>.
            </div>
            {isClaimed && (
              <div className="form-group">
                <label htmlFor="curAdminPass">Current Password</label>
                <input
                  type={showPass ? 'text' : 'password'}
                  id="curAdminPass"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current Admin password"
                />
              </div>
            )}
            <div className="form-group">
              <label htmlFor="newAdminPass">New Strong Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  id="newAdminPass"
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 10 chars, upper, lower, number, symbol"
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPass((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    padding: 4,
                    cursor: 'pointer',
                    color: 'var(--muted)',
                  }}
                >
                  {showPass ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
              <PasswordStrengthMeter password={newPassword} />
            </div>
            <div className="form-group">
              <label htmlFor="confirmNewAdminPass">Confirm New Password</label>
              <input
                type={showPass ? 'text' : 'password'}
                id="confirmNewAdminPass"
                required
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new strong password"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="btn btn-orange"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              {busy ? 'Saving...' : 'Update Strong Password'}
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="status-banner status-banner-danger mt-3" style={{ fontSize: '0.82rem' }}>
            {errorMsg}
          </div>
        )}
        {okMsg && (
          <div className="status-banner mt-3" style={{ fontSize: '0.82rem' }}>
            {okMsg}
          </div>
        )}
      </div>
    </div>
  );
}
