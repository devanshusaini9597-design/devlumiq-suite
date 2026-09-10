'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Lock } from 'lucide-react';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [forced, setForced] = useState(false);
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/platform/session')
      .then((r) => r.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/login?redirect=/portal/change-password');
          return;
        }
        setEmail(data.user.email);
        setForced(!!data.user.mustChangePassword);
        if (!data.user.mustChangePassword) {
          router.replace('/portal');
        }
      })
      .catch(() => router.replace('/login?redirect=/portal'))
      .finally(() => setLoading(false));
  }, [router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/platform/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newPassword,
          ...(forced ? {} : { currentPassword }),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not update password.');
        return;
      }
      router.replace(data.redirect || '/portal');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="ws-shell" data-ws-theme="dark">
        <div className="ws-loading">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--ws-accent)' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="ws-shell" data-ws-theme="dark">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="ws-card w-full max-w-md p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="ws-icon-tile ws-icon-tile-lg">
              <Lock className="w-5 h-5" style={{ color: 'var(--ws-warn)' }} />
            </div>
            <div>
              <h1 className="text-lg font-bold" style={{ color: 'var(--ws-fg)' }}>
                Password update required
              </h1>
              <p className="text-xs" style={{ color: 'var(--ws-fg-subtle)' }}>{email}</p>
            </div>
          </div>
          <p className="text-sm mb-5 leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
            For security, you must set a new password before continuing to your workspace portal,
            ATS, or HRMS.
          </p>
          <form onSubmit={onSubmit} className="space-y-3">
            {!forced && (
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                  Current password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="ws-input"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                New password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="ws-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                Confirm new password
              </label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="ws-input"
              />
            </div>
            {error && (
              <p className="text-sm" style={{ color: 'var(--ws-danger)' }}>{error}</p>
            )}
            <button type="submit" disabled={saving} className="ws-btn ws-btn-primary w-full justify-center py-3">
              {saving ? 'Saving…' : 'Save password & continue'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}