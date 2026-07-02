'use client';

/**
 * My leaves — self-service leave dashboard wired to /api/hrms/leave +
 * /api/hrms/leave/balances. Real apply / cancel flows persist via the API.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays, Plus, CheckCircle2, XCircle, Clock, ArrowRight, Trash2, Info, Loader2,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Modal, Field, inputClass, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse, type CurrentEmployee } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

type Status = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'WITHDRAWN';

interface Balance {
  id: string;
  leaveTypeId: string;
  totalQuota: number;
  used: number;
  pending: number;
  available: number;
  carriedForward: number;
  encashed: number;
  leaveType: {
    id: string;
    name: string;
    code: string;
    color: string;
    paid: boolean;
    description: string | null;
  };
}

interface HistoryItem {
  id: string;
  startDate: string;
  endDate: string;
  days: number;
  status: Status;
  reason: string;
  approverComments: string | null;
  createdAt: string;
  leaveType: {
    id: string;
    name: string;
    code: string;
    color: string;
  };
}

const STATUS_TONE: Record<Status, PillTone> = {
  DRAFT: 'stone', PENDING: 'amber', APPROVED: 'emerald',
  REJECTED: 'rose', CANCELLED: 'stone', WITHDRAWN: 'stone',
};

// Map a leave type code (or name) to a stable gradient class
const CODE_TONES: Record<string, { tone: string; accent: string }> = {
  CL:  { tone: 'from-sky-500 to-indigo-600',      accent: '#0ea5e9' },
  SL:  { tone: 'from-rose-500 to-pink-600',       accent: '#f43f5e' },
  EL:  { tone: 'from-emerald-500 to-green-600',   accent: '#10b981' },
  CO:  { tone: 'from-amber-500 to-orange-600',    accent: '#f59e0b' },
  COMP:{ tone: 'from-amber-500 to-orange-600',    accent: '#f59e0b' },
  ML:  { tone: 'from-violet-500 to-fuchsia-600',  accent: '#a855f7' },
  PL:  { tone: 'from-cyan-500 to-teal-600',       accent: '#06b6d4' },
  BL:  { tone: 'from-stone-500 to-stone-700',     accent: '#78716c' },
  LOP: { tone: 'from-stone-400 to-stone-600',     accent: '#a8a29e' },
};
function toneFor(code: string) {
  return CODE_TONES[code] || { tone: 'from-brand-500 to-teal-600', accent: '#14b8a6' };
}

interface Draft { leaveTypeId: string; from: string; to: string; reason: string; }
const today = new Date().toISOString().slice(0, 10);
const EMPTY: Draft = { leaveTypeId: '', from: today, to: today, reason: '' };

function daysBetween(a: string, b: string) {
  const diff = Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
  return Math.max(1, diff + 1);
}

export default function MyLeavePage() {
  const { t } = useLocale();
  const [me, setMe] = useState<CurrentEmployee | null>(null);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [applying, setApplying] = useState(false);
  const [cancelling, setCancelling] = useState<HistoryItem | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);

  useEffect(() => { fetchCurrentEmployee().then(setMe); }, []);

  const fetchAll = useCallback(async () => {
    if (!me) return;
    setLoading(true);
    setError(null);
    try {
      const [bal, hist] = await Promise.all([
        api.get<{ data: Balance[] }>('/api/hrms/leave/balances', { employeeId: me.id }),
        api.get<ApiListResponse<HistoryItem>>('/api/hrms/leave', {
          page: 1,
          limit: 100,
          employeeId: me.id,
        }),
      ]);
      setBalances(bal.data);
      setHistory(hist.data);
      if ((bal.data ?? [])[0]) setDraft((d) => ({ ...d, leaveTypeId: d.leaveTypeId || (bal.data ?? [])[0].leaveTypeId }));
    } catch (err) {
      const msg = (err as Error).message || t('leave.toast.loadLeavesFailed');
      setError(msg);
      toastError(t('leave.toast.loadLeavesFailed'), msg);
    } finally {
      setLoading(false);
    }
  }, [me]);

  useEffect(() => { if (me) fetchAll(); }, [me, fetchAll]);

  const days = useMemo(() => draft.from && draft.to ? daysBetween(draft.from, draft.to) : 0, [draft]);
  const selected = balances.find((b) => b.leaveTypeId === draft.leaveTypeId);
  const remaining = selected ? selected.available : 0;
  const insufficient = days > remaining;

  async function submitLeave() {
    if (!me || !selected || insufficient || !draft.reason.trim()) {
      toastError(t('leave.toast.applyAllFields'));
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/hrms/leave', {
        employeeId: me.id,
        leaveTypeId: selected.leaveTypeId,
        startDate: draft.from,
        endDate: draft.to,
        durationType: 'FULL_DAY',
        days,
        reason: draft.reason.trim(),
      });
      toastSuccess(t('leave.toast.applied'), t('leave.toast.daysOfType', { count: String(days), type: selected.leaveType.name }));
      setApplying(false);
      setDraft({ ...EMPTY, leaveTypeId: balances[0]?.leaveTypeId ?? '' });
      await fetchAll();
    } catch (err) {
      toastError(t('leave.toast.applyFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function cancelRequest() {
    if (!cancelling || !me) return;
    setActing(true);
    try {
      const url = `/api/hrms/leave/${cancelling.id}`;
      await api.put(url, { action: 'cancel' });
      toastSuccess(t('leave.toast.cancelled'));
      setCancelling(null);
      await fetchAll();
    } catch (err) {
      toastError(t('leave.toast.cancelFailed'), (err as Error).message);
    } finally {
      setActing(false);
    }
  }

  const totalUsed = balances.reduce((a, b) => a + b.used, 0);
  const totalQuota = balances.reduce((a, b) => a + b.totalQuota, 0);
  const totalAvailable = balances.reduce((a, b) => a + b.available, 0);
  const pending = history.filter((h) => h.status === 'PENDING').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('leave.eyebrow')}
        title={t('leave.my.title')}
        description={t('leave.my.description')}
        icon={CalendarDays}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('leave.eyebrow') }, { label: t('leave.my.breadcrumb') }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => {
          setDraft({ ...EMPTY, leaveTypeId: balances[0]?.leaveTypeId ?? '' });
          setApplying(true);
        }} disabled={!me || balances.length === 0}>{t('leave.my.applyLeave')}</Button>}
        stats={[
          { label: t('leave.my.stats.totalQuota'), value: totalQuota },
          { label: t('leave.my.stats.used'),        value: totalUsed },
          { label: t('leave.my.stats.remaining'),   value: totalAvailable },
          { label: t('leave.my.stats.pending'),     value: pending },
        ]}
      />

      {/* Error state */}
      {error && !loading && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rose-800">{t('leave.toast.loadLeavesFailed')}</p>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => me && fetchAll()}>{t('leave.my.retry')}</Button>
        </div>
      )}

      {/* KPI strip */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[112px] rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard label={t('leave.my.stats.totalQuota')}   value={totalQuota}     icon={CalendarDays} accent="emerald" hint={t('leave.my.hint.allocatedDays')} />
          <StatCard label={t('leave.my.stats.used')}         value={totalUsed}      icon={CheckCircle2}  accent="sky"     hint={t('leave.my.hint.approvedDays')} />
          <StatCard label={t('leave.my.stats.remaining')}    value={totalAvailable} icon={Clock}         accent="brand"   hint={t('leave.my.hint.availableBalance')} />
          <StatCard label={t('leave.my.stats.pending')}       value={pending}        icon={Info}          accent="amber"   hint={t('leave.my.hint.awaitingApproval')} />
        </div>
      )}

      {/* Balance rings */}
      {loading && balances.length === 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[112px] rounded-2xl" />)}
        </div>
      ) : balances.length === 0 ? (
        <SectionCard><EmptyState icon={CalendarDays} title={t('leave.my.noBalances')} description={t('leave.my.noBalancesDesc')} /></SectionCard>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {balances.map((b, i) => {
            const pct = b.totalQuota > 0 ? Math.round(((b.used + b.pending) / b.totalQuota) * 100) : 0;
            const tone = toneFor(b.leaveType.code);
            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-5 flex items-center gap-4"
              >
                <div className={cx('absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl opacity-20 bg-gradient-to-br group-hover:opacity-30 transition-opacity duration-300', tone.tone)} />
                <Ring pct={pct} color={tone.accent} label={b.leaveType.code} />
                <div className="relative min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 truncate">{b.leaveType.name}</p>
                  <p className="text-2xl font-extrabold text-stone-900 leading-tight mt-0.5">
                    {b.available}<span className="text-sm font-semibold text-stone-400"> / {b.totalQuota}</span>
                  </p>
                  <p className="text-[11px] text-stone-500">{t('leave.my.daysRemaining')}{b.pending > 0 ? ` · ${t('leave.my.pendingSuffix', { count: String(b.pending) })}` : ''}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* History */}
      <SectionCard title={t('leave.my.history')} description={loading ? t('employees.loadingEllipsis') : t('leave.my.requestsThisYear', { count: String(history.length) })} padding="none">
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        ) : history.length === 0 ? (
          <EmptyState icon={CalendarDays} title={t('leave.my.noHistory')} description={t('leave.my.applyFirstHint')} />
        ) : (
          <ul className="divide-y divide-stone-100">
            <AnimatePresence>
              {history.map((h, i) => (
                <motion.li
                  key={h.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ delay: i * 0.03 }}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={cx(
                      'w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm flex-shrink-0',
                      h.status === 'APPROVED'  ? 'bg-gradient-to-br from-emerald-500 to-green-600' :
                      h.status === 'PENDING'   ? 'bg-gradient-to-br from-amber-500 to-orange-600'  :
                      h.status === 'REJECTED'  ? 'bg-gradient-to-br from-rose-500 to-pink-600'     :
                                                 'bg-stone-300'
                    )}>
                      {h.status === 'APPROVED' ? <CheckCircle2 className="w-5 h-5" /> :
                       h.status === 'PENDING'  ? <Clock className="w-5 h-5" /> :
                       h.status === 'REJECTED' ? <XCircle className="w-5 h-5" /> :
                                                 <Trash2 className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900">{h.leaveType.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-stone-500 font-mono">
                        <span className="inline-flex items-center gap-1.5">
                          {new Date(h.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                          <ArrowRight className="w-3 h-3 text-stone-300" />
                          {new Date(h.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                        </span>
                        <span className="font-bold text-stone-800">{t('leave.daysSuffix', { count: String(h.days) })}</span>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5 truncate">“{h.reason}” · {t('leave.my.appliedOn', { date: new Date(h.createdAt).toLocaleDateString() })}</p>
                      {h.approverComments && (
                        <p className="text-[11px] text-stone-500 mt-0.5 italic">{t('leave.my.approver', { comment: h.approverComments })}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Pill tone={STATUS_TONE[h.status]}>{t(`leave.status.${h.status}`)}</Pill>
                    {h.status === 'PENDING' && (
                      <button
                        onClick={() => setCancelling(h)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 text-[11px] font-bold text-stone-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition"
                      >
                        <Trash2 className="w-3 h-3" /> {t('leave.my.cancel')}
                      </button>
                    )}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </SectionCard>

      {/* Apply leave modal */}
      <Modal
        open={applying}
        onClose={() => { setApplying(false); setDraft(EMPTY); }}
        title={t('leave.my.modal.applyTitle')}
        description={t('leave.my.modal.applyDesc')}
        icon={CalendarDays}
        accent="emerald"
        size="md"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => { setApplying(false); setDraft(EMPTY); }}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submitLeave}
              disabled={saving || !draft.reason.trim() || insufficient || days <= 0}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('leave.submitting')}</span> : t('leave.submitRequest')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {/* Type chips */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-2">{t('leave.my.leaveTypeLabel')}</p>
            <div className="grid grid-cols-2 gap-2">
              {balances.map((b) => {
                const rem = b.available;
                const active = draft.leaveTypeId === b.leaveTypeId;
                const tone = toneFor(b.leaveType.code);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, leaveTypeId: b.leaveTypeId })}
                    className={cx(
                      'text-left rounded-xl border p-3 transition-all',
                      active ? 'border-emerald-300 bg-emerald-50/50 shadow-sm' : 'border-stone-200 bg-white hover:border-stone-300'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-stone-900 text-sm truncate">{b.leaveType.name}</p>
                        <p className="text-[11px] text-stone-500 mt-0.5 font-mono">{t('leave.my.daysLeftOf', { remaining: String(rem), total: String(b.totalQuota) })}</p>
                      </div>
                      <span className={cx('w-7 h-7 rounded-lg flex items-center justify-center text-white text-[10px] font-extrabold flex-shrink-0 bg-gradient-to-br', tone.tone)}>
                        {b.leaveType.code}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t('leave.kv.from')} required>
              <input
                type="date"
                className={cx(inputClass, 'transition-all duration-200')}
                value={draft.from}
                onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              />
            </Field>
            <Field label={t('leave.kv.to')} required>
              <input
                type="date"
                className={cx(inputClass, 'transition-all duration-200')}
                value={draft.to}
                min={draft.from}
                onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              />
            </Field>
          </div>

          <Field label={t('leave.field.reason')} required>
            <textarea
              rows={3}
              className={cx(inputClass, 'resize-none transition-all duration-200 min-h-[120px]')}
              placeholder={t('leave.my.reasonPlaceholder')}
              value={draft.reason}
              onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
            />
          </Field>

          {/* Summary bar */}
          <div className={cx(
            'rounded-xl border p-3 flex items-center justify-between gap-3 flex-wrap',
            insufficient ? 'bg-rose-50 border-rose-200' : 'bg-stone-50 border-stone-200'
          )}>
            <div className="inline-flex items-center gap-2 text-sm">
              <Info className={cx('w-4 h-4', insufficient ? 'text-rose-600' : 'text-stone-500')} />
              <span className={insufficient ? 'text-rose-700 font-semibold' : 'text-stone-700'}>
                {insufficient
                  ? t('leave.my.insufficientBalance', { remaining: String(remaining), type: selected?.leaveType.name ?? '' })
                  : t('leave.my.willBeDeducted', { count: String(days), type: selected?.leaveType.name ?? t('leave.my.theSelectedType') })}
              </span>
            </div>
            <Pill tone={insufficient ? 'rose' : 'emerald'}>{t('leave.my.daysAbbrev', { count: String(days) })}</Pill>
          </div>
        </div>
      </Modal>

      {/* Cancel confirm */}
      <Modal
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        title={t('leave.my.cancelModalTitle')}
        description={cancelling ? `${cancelling.leaveType.name} · ${t('leave.daysSuffix', { count: String(cancelling.days) })}` : ''}
        icon={Trash2}
        accent="rose"
        size="sm"
        footer={
          <>
            <Button variant="secondary" disabled={acting} onClick={() => setCancelling(null)}>{t('leave.my.keepRequest')}</Button>
            <Button variant="danger" disabled={acting} onClick={cancelRequest}>
              {acting ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('leave.my.cancelling')}</span> : t('leave.my.cancelRequest')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">{t('leave.my.cancelRestoreNote')}</p>
      </Modal>
    </div>
  );
}

function Ring({ pct, color, label }: { pct: number; color: string; label: string }) {
  const size = 64;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (pct / 100) * c;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e7e5e4" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: off }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ strokeDasharray: c }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[10px] font-extrabold text-stone-700 tracking-wider">{label}</span>
      </div>
    </div>
  );
}
