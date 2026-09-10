'use client';

import {
  useCallback,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';

export type EntTone = 'default' | 'ok' | 'warn' | 'danger' | 'info';

export type EntToastItem = {
  id: string;
  title?: string;
  message: string;
  tone?: EntTone;
  requestId?: string | null;
};

const IMPERSONATION_KEY = 'dlq_ops_impersonation';

export type ImpersonationSession = {
  tenantId: string;
  tenantName: string;
  app: 'ATS' | 'HRMS';
  asUser?: string | null;
  startedAt: string;
  redirectUrl?: string;
};

export function readImpersonationSession(): ImpersonationSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(IMPERSONATION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ImpersonationSession;
  } catch {
    return null;
  }
}

export function writeImpersonationSession(session: ImpersonationSession) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(IMPERSONATION_KEY, JSON.stringify(session));
}

export function clearImpersonationSession() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(IMPERSONATION_KEY);
}

export function extractRequestId(res: Response | null | undefined): string | null {
  if (!res) return null;
  return (
    res.headers.get('x-request-id') ||
    res.headers.get('x-vercel-id') ||
    res.headers.get('cf-ray') ||
    null
  );
}

export function downloadCsv(filename: string, rows: string[][]) {
  const esc = (v: string) => {
    const s = String(v ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function useEntToasts() {
  const [toasts, setToasts] = useState<EntToastItem[]>([]);

  const pushToast = useCallback(
    (message: string, opts?: { title?: string; tone?: EntTone; requestId?: string | null; ttlMs?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const item: EntToastItem = {
        id,
        message,
        title: opts?.title,
        tone: opts?.tone || 'default',
        requestId: opts?.requestId || null,
      };
      setToasts((prev) => [...prev.slice(-4), item]);
      const ttl = opts?.ttlMs ?? 5200;
      if (ttl > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, ttl);
      }
      return id;
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, pushToast, dismissToast };
}

function toneIcon(tone: EntTone) {
  if (tone === 'ok') return CheckCircle2;
  if (tone === 'warn') return AlertTriangle;
  if (tone === 'danger') return XCircle;
  return Info;
}

export function EntToastStack({
  toasts,
  onDismiss,
  variant = 'ops',
}: {
  toasts: EntToastItem[];
  onDismiss: (id: string) => void;
  variant?: 'ops' | 'ws';
}) {
  if (!toasts.length) return null;
  const prefix = variant === 'ws' ? 'ws' : 'ops';
  return (
    <div className="ent-toast-stack" aria-live="polite" aria-relevant="additions text">
      {toasts.map((t) => {
        const Icon = toneIcon(t.tone || 'default');
        return (
          <div key={t.id} className={`ent-toast ent-toast-${t.tone || 'default'} ${prefix}-toast-skin`} role="status">
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-xs font-semibold mb-0.5">{t.title}</p>}
              <p className="text-sm leading-snug">{t.message}</p>
              {t.requestId && (
                <p className="text-[10px] mt-1 font-mono opacity-70">Ref · {t.requestId}</p>
              )}
            </div>
            <button type="button" className="ent-icon-btn" onClick={() => onDismiss(t.id)} aria-label="Dismiss notification">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function EntSkeleton({
  rows = 4,
  className = '',
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`ent-skeleton-stack ${className}`} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ent-skeleton-row" style={{ width: `${88 - (i % 3) * 12}%` }} />
      ))}
    </div>
  );
}

export function EntEmpty({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="ent-empty">
      {icon && <div className="ent-empty-icon">{icon}</div>}
      <p className="ent-empty-title">{title}</p>
      {body && <p className="ent-empty-body">{body}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function EntConfirmModal({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  requireText,
  busy,
  onCancel,
  onConfirm,
  variant = 'ops',
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  /** When set, user must type this exact string to enable confirm (destructive safety). */
  requireText?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  variant?: 'ops' | 'ws';
}) {
  const [typed, setTyped] = useState('');
  const titleId = useId();
  const prefix = variant === 'ws' ? 'ws' : 'ops';

  useEffect(() => {
    if (open) setTyped('');
  }, [open, requireText, title]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const canConfirm = !requireText || typed.trim() === requireText;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="absolute inset-0 border-0"
        style={{ background: `var(--${prefix}-overlay, rgba(2,10,9,0.72))` }}
        aria-label="Close dialog"
        disabled={busy}
        onClick={() => !busy && onCancel()}
      />
      <div className={`ent-modal relative w-full max-w-md p-5 ${prefix}-modal-skin`}>
        <div className="flex items-start gap-3 mb-2">
          {tone === 'danger' && (
            <div className="ent-modal-warn-icon">
              <AlertTriangle className="w-4 h-4" />
            </div>
          )}
          <h3 id={titleId} className="text-base font-semibold flex-1" style={{ color: `var(--${prefix}-fg, inherit)` }}>
            {title}
          </h3>
          <button type="button" className="ent-icon-btn" disabled={busy} onClick={onCancel} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed mb-4" style={{ color: `var(--${prefix}-fg-muted, inherit)` }}>
          {body}
        </p>
        {requireText && (
          <div className="mb-4">
            <label className="block text-xs font-semibold mb-1.5" style={{ color: `var(--${prefix}-fg-subtle, inherit)` }}>
              Type <span className="font-mono">{requireText}</span> to confirm
            </label>
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className={variant === 'ws' ? 'ws-input' : 'ops-input'}
              placeholder={requireText}
              disabled={busy}
            />
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={variant === 'ws' ? 'ws-btn' : 'ops-btn'}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy || !canConfirm}
            onClick={() => void onConfirm()}
            className={
              variant === 'ws'
                ? `ws-btn ${tone === 'danger' ? 'ws-btn-danger' : 'ws-btn-primary'}`
                : `ops-btn ${tone === 'danger' ? 'ops-btn-danger-solid' : 'ops-btn-primary'}`
            }
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImpersonationBanner({
  variant = 'ops',
}: {
  variant?: 'ops' | 'ws';
}) {
  const [session, setSession] = useState<ImpersonationSession | null>(null);

  useEffect(() => {
    setSession(readImpersonationSession());
    const onStorage = () => setSession(readImpersonationSession());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  if (!session) return null;

  return (
    <div className={`ent-impersonation-banner ent-impersonation-${variant}`} role="status">
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">
          You are viewing as {session.tenantName} · {session.app}
          {session.asUser ? ` · ${session.asUser}` : ''}
        </p>
        <p className="text-[11px] opacity-90">
          Support impersonation session started {new Date(session.startedAt).toLocaleString()}. Close the app tab when finished, then exit.
        </p>
      </div>
      {session.redirectUrl && (
        <a href={session.redirectUrl} target="_blank" rel="noreferrer" className="ent-banner-link">
          Re-open
        </a>
      )}
      <button
        type="button"
        className="ent-banner-exit"
        onClick={() => {
          clearImpersonationSession();
          setSession(null);
        }}
      >
        Exit
      </button>
    </div>
  );
}

export function EntEnvBadge({
  host,
  variant = 'ops',
}: {
  host?: string | null;
  variant?: 'ops' | 'ws';
}) {
  const hostLower = (host || '').toLowerCase();
  const explicit =
    process.env.NEXT_PUBLIC_DEPLOY_ENV ||
    process.env.NEXT_PUBLIC_APP_ENV ||
    '';
  let env = 'Development';
  if (/^(prod|production)$/i.test(explicit)) env = 'Production';
  else if (/^(stag|staging|stage)$/i.test(explicit)) env = 'Staging';
  else if (/^(dev|development|local)$/i.test(explicit)) env = 'Development';
  else if (process.env.NODE_ENV === 'production') {
    env = /stag|preview|dev|test|local/.test(hostLower) ? 'Staging' : 'Production';
  } else if (/stag|preview/.test(hostLower)) {
    env = 'Staging';
  }
  const tone = env === 'Production' ? 'ok' : env === 'Staging' ? 'warn' : 'info';
  return (
    <span className={`ent-env-badge ent-env-${tone}`} title={host || undefined}>
      {env}
      {host ? ` · ${host}` : ''}
    </span>
  );
}
