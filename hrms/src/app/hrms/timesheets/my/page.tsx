'use client';

/**
 * My Timesheet — personal week-view wired to /api/hrms/timesheets.
 * Loads / saves the current week's timesheet for the signed-in employee.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Plus, ChevronLeft, ChevronRight, Play, Pause, Save, Trash2, CheckCircle2, Briefcase, Loader2, XCircle,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, Button, Modal, Field, inputClass, EmptyState, Skeleton, cx, Combobox, type PillTone,
} from '@/components/hrms/ui';
import { api, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse, type CurrentEmployee } from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

type TStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

interface TimesheetRecord {
  id: string;
  employeeId: string;
  weekStartDate: string;
  totalHours: number;
  billableHours: number;
  status: TStatus;
  notes: string | null;
  entries: ProjectRow[];
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const TONES = [
  'from-brand-500 to-teal-600',
  'from-violet-500 to-fuchsia-600',
  'from-amber-500 to-orange-600',
  'from-emerald-500 to-green-600',
  'from-sky-500 to-indigo-600',
  'from-pink-500 to-rose-600',
];
function toneFor(i: number) { return TONES[i % TONES.length]; }

interface ProjectRow {
  id: string;
  project: string;
  task: string;
  hours: number[]; // 7 days
  billable?: boolean;
}

function fmtTimer(s: number) {
  const h = Math.floor(s / 3600).toString().padStart(2, '0');
  const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

function startOfWeek(date: Date, offset = 0) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - ((day + 6) % 7) + offset * 7);
  d.setHours(0, 0, 0, 0);
  return d;
}

function weekLabel(offset: number) {
  const monday = startOfWeek(new Date(), offset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  return `${fmt(monday)} – ${fmt(sunday)}, ${sunday.getFullYear()}`;
}

function newRowId() { return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`; }

export default function MyTimesheetPage() {
  const { t } = useLocale();
  const [me, setMe] = useState<CurrentEmployee | null>(null);
  const [timesheetId, setTimesheetId] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<TStatus>('DRAFT');
  const [rows, setRows] = useState<ProjectRow[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add-row modal
  const [addingRow, setAddingRow] = useState(false);
  const [rowDraft, setRowDraft] = useState({ project: '', task: '' });

  // Quick-log modal (log X hours to a project/day)
  const [loggingEntry, setLoggingEntry] = useState(false);
  const [entryDraft, setEntryDraft] = useState({ projectId: '', day: 0, hours: 1 });

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Submit modal
  const [submitting, setSubmitting] = useState(false);

  // Timer
  const tableScrollRef = useDragScroll<HTMLDivElement>();
  const [timer, setTimer] = useState<{ projectId: string; startedAt: number } | null>(null);
  const [tick, setTick] = useState(0);
  const [startingTimer, setStartingTimer] = useState(false);
  const [timerDraft, setTimerDraft] = useState({ projectId: '' });
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!timer) return;
    tickRef.current = setInterval(() => setTick(Math.floor((Date.now() - timer.startedAt) / 1000)), 1000);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [timer]);

  // Resolve current employee
  useEffect(() => {
    fetchCurrentEmployee().then((emp) => {
      setMe(emp);
      if (!emp) {
        toastError('Sign in required', 'Please sign in to view your timesheet.');
        setLoading(false);
      }
    });
  }, []);

  const weekStart = useMemo(() => startOfWeek(new Date(), weekOffset), [weekOffset]);

  const fetchWeek = useCallback(async () => {
    if (!me) return;
    setLoading(true);
    setError(null);
    try {
      const r = await api.get<ApiListResponse<TimesheetRecord>>('/api/hrms/timesheets', {
        page: 1,
        limit: 1,
        employeeId: me.id,
        weekStartDate: weekStart.toISOString(),
      });
      const existing = (r.data ?? [])[0];
      if (existing) {
        setTimesheetId(existing.id);
        setServerStatus(existing.status);
        const entries = Array.isArray(existing.entries) ? existing.entries : [];
        const normalised = entries.map((e: ProjectRow) => ({
          id: e.id || newRowId(),
          project: e.project || '',
          task: e.task || '',
          billable: e.billable ?? true,
          hours: Array.isArray(e.hours) && e.hours.length === 7
            ? e.hours.map((h) => Number(h) || 0)
            : [0, 0, 0, 0, 0, 0, 0],
        }));
        setRows(normalised);
      } else {
        setTimesheetId(null);
        setServerStatus('DRAFT');
        setRows([]);
      }
    } catch (err) {
      const msg = (err as Error).message || 'Failed to load timesheet';
      setError(msg);
      toastError('Failed to load timesheet', msg);
    } finally {
      setLoading(false);
    }
  }, [me, weekStart]);

  useEffect(() => { if (me) fetchWeek(); }, [me, fetchWeek]);

  const totals = useMemo(() => DAYS.map((_, d) => rows.reduce((a, r) => a + r.hours[d], 0)), [rows]);
  const grand = totals.reduce((a, b) => a + b, 0);
  const expected = 40;
  const pct = Math.min(100, Math.round((grand / expected) * 100));
  const submitted = serverStatus !== 'DRAFT';
  const readOnly = serverStatus === 'APPROVED' || serverStatus === 'REJECTED' || serverStatus === 'SUBMITTED';

  // ─────────────────────── handlers ───────────────────────
  function updateCell(rowId: string, day: number, value: number) {
    setRows((xs) => xs.map((r) => (r.id === rowId ? { ...r, hours: r.hours.map((h, i) => (i === day ? value : h)) } : r)));
  }
  function addRow() {
    if (!rowDraft.project.trim()) return;
    const created: ProjectRow = {
      id: newRowId(),
      project: rowDraft.project.trim(),
      task: rowDraft.task.trim() || 'General',
      hours: [0, 0, 0, 0, 0, 0, 0],
      billable: true,
    };
    setRows((xs) => [...xs, created]);
    setRowDraft({ project: '', task: '' });
    setAddingRow(false);
  }
  function removeRow(id: string) {
    setRows((xs) => xs.filter((r) => r.id !== id));
    setDeletingId(null);
    if (timer?.projectId === id) stopTimer(false);
  }
  function logEntry() {
    if (!entryDraft.projectId) return;
    updateCell(entryDraft.projectId, entryDraft.day, (rows.find((r) => r.id === entryDraft.projectId)?.hours[entryDraft.day] ?? 0) + entryDraft.hours);
    setEntryDraft({ projectId: '', day: 0, hours: 1 });
    setLoggingEntry(false);
  }
  function startTimer() {
    if (!timerDraft.projectId) return;
    setTimer({ projectId: timerDraft.projectId, startedAt: Date.now() });
    setTick(0);
    setStartingTimer(false);
    setTimerDraft({ projectId: '' });
  }
  function stopTimer(commit = true) {
    if (!timer) return;
    if (commit) {
      const elapsedHours = Math.max(0, tick / 3600);
      const today = (new Date().getDay() + 6) % 7; // Mon = 0
      updateCell(timer.projectId, today, Math.round(((rows.find((r) => r.id === timer.projectId)?.hours[today] ?? 0) + elapsedHours) * 10) / 10);
    }
    setTimer(null);
    setTick(0);
  }
  async function persist(status: TStatus): Promise<boolean> {
    if (!me) {
      toastError('Sign in required');
      return false;
    }
    setSaving(true);
    try {
      const totalHours = totals.reduce((a, b) => a + b, 0);
      const billable = rows.reduce((a, r) => a + (r.billable !== false ? r.hours.reduce((x, y) => x + y, 0) : 0), 0);
      const payload = {
        employeeId: me.id,
        weekStartDate: weekStart.toISOString(),
        entries: rows,
        totalHours,
        billableHours: billable,
        status,
      };
      if (timesheetId) {
        await api.put(`/api/hrms/timesheets/${timesheetId}`, payload);
      } else {
        const r = await api.post<{ data: TimesheetRecord }>(`/api/hrms/timesheets`, payload);
        if (r.data?.id) setTimesheetId(r.data.id);
      }
      setServerStatus(status);
      // Refresh data from server to confirm save
      await fetchWeek();
      return true;
    } catch (err) {
      toastError('Save failed', (err as Error).message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveDraft() {
    const ok = await persist('DRAFT');
    if (ok) toastSuccess('Draft saved');
  }

  async function submitWeek() {
    const ok = await persist('SUBMITTED');
    setSubmitting(false);
    if (ok) toastSuccess('Week submitted', 'Your manager has been notified.');
  }

  const runningRow = timer ? rows.find((r) => r.id === timer.projectId) : null;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('timesheetsMy.eyebrow')}
        title={t('timesheetsMy.title')}
        description={t('timesheetsMy.description')}
        icon={Clock}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Timesheets', href: '/hrms/timesheets' },
          { label: 'My timesheet' },
        ]}
        actions={
          <>
            {timer ? (
              <Button variant="danger" icon={Pause} onClick={() => stopTimer(true)}>
                Stop · {fmtTimer(tick)}
              </Button>
            ) : (
              <Button variant="secondary" icon={Play} onClick={() => setStartingTimer(true)} disabled={readOnly || !me}>Start timer</Button>
            )}
            <Button variant="secondary" icon={Save} onClick={saveDraft} disabled={saving || readOnly || !me}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Saving…</span> : 'Save draft'}
            </Button>
            <Button variant="primary" icon={Save} onClick={() => setSubmitting(true)} disabled={saving || readOnly || !me || rows.length === 0}>
              {serverStatus === 'SUBMITTED' ? 'Submitted' : serverStatus === 'APPROVED' ? 'Approved' : serverStatus === 'REJECTED' ? 'Rejected' : 'Submit week'}
            </Button>
          </>
        }
      />

      {readOnly && (
        <div className={cx(
          'rounded-2xl border p-3 text-sm font-semibold',
          serverStatus === 'APPROVED' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' :
          serverStatus === 'REJECTED' ? 'border-rose-200 bg-rose-50 text-rose-800' :
          'border-sky-200 bg-sky-50 text-sky-800'
        )}>
          {serverStatus === 'APPROVED' && '✓ This week has been approved — entries are read-only.'}
          {serverStatus === 'REJECTED' && 'This week was rejected. Contact your manager and resubmit.'}
          {serverStatus === 'SUBMITTED' && 'This week is submitted and awaiting approval.'}
        </div>
      )}

      {/* Running timer strip */}
      <AnimatePresence>
        {timer && runningRow && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="relative flex h-3 w-3 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">Tracking</p>
                <p className="text-sm font-bold text-stone-900 truncate">{runningRow.project} · {runningRow.task}</p>
              </div>
            </div>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-stone-900">{fmtTimer(tick)}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Week selector */}
      <SectionCard padding="sm">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <button onClick={() => setWeekOffset((w) => w - 1)} className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50 flex-shrink-0" aria-label="Previous week">
              <ChevronLeft className="w-4 h-4 text-stone-600" />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Week of</p>
              <p className="text-xs sm:text-sm font-bold text-stone-900 truncate">{weekLabel(weekOffset)}</p>
            </div>
            <button onClick={() => setWeekOffset((w) => w + 1)} className="p-2 rounded-lg border border-stone-200 hover:bg-stone-50 flex-shrink-0" aria-label="Next week">
              <ChevronRight className="w-4 h-4 text-stone-600" />
            </button>
            {weekOffset !== 0 && (
              <button onClick={() => setWeekOffset(0)} className="text-[10px] sm:text-xs font-semibold text-brand-700 hover:text-brand-800 flex-shrink-0 whitespace-nowrap">
                Today
              </button>
            )}
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden min-w-0">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6 }}
                className={cx(
                  'h-full rounded-full',
                  pct >= 100 ? 'bg-emerald-500' : pct >= 75 ? 'bg-brand-500' : 'bg-amber-500'
                )}
              />
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Pill tone={pct >= 100 ? 'emerald' : pct >= 75 ? 'brand' : 'amber' as PillTone} className="whitespace-nowrap">
                {grand} / {expected} h
              </Pill>
              <Button variant="secondary" size="sm" icon={Plus} onClick={() => { setEntryDraft({ projectId: rows[0]?.id ?? '', day: 0, hours: 1 }); setLoggingEntry(true); }} className="flex-shrink-0">
                Add entry
              </Button>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Error state */}
      {error && !loading && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rose-800">Failed to load timesheet</p>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => me && fetchWeek()}>Retry</Button>
        </div>
      )}

      <SectionCard title="Weekly entries" description="Click a cell to edit · use Add entry for quick log" padding="none">
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Clock} title="No entries this week" description="Add a project row to start logging your hours." />
        ) : (
          <>
            {/* Desktop table */}
            <div ref={tableScrollRef} className="hidden md:block overflow-x-auto drag-scroll scrollbar-thin">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50/60 text-[11px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold min-w-[200px]">Project / task</th>
                    {DAYS.map((d) => (
                      <th key={d} className="px-3 py-3 text-center font-semibold w-14">{d}</th>
                    ))}
                    <th className="px-4 py-3 text-right font-semibold">Total</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {rows.map((r, idx) => {
                      const rowTotal = r.hours.reduce((a, b) => a + b, 0);
                      return (
                        <motion.tr
                          key={r.id}
                          layout
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -8 }}
                          transition={{ delay: idx * 0.04 }}
                          className={cx('border-t border-stone-100', timer?.projectId === r.id && 'bg-emerald-50/40')}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className={cx('w-2 h-8 rounded-full bg-gradient-to-b', toneFor(idx))} />
                              <div className="min-w-0">
                                <p className="font-semibold text-stone-900 truncate">{r.project}</p>
                                <p className="text-[11px] text-stone-500 truncate">{r.task}</p>
                              </div>
                            </div>
                          </td>
                          {r.hours.map((h, di) => (
                            <td key={di} className="px-3 py-3 text-center">
                              <input
                                type="number"
                                value={h || ''}
                                min={0}
                                max={24}
                                step={0.5}
                                onChange={(e) => updateCell(r.id, di, Number(e.target.value) || 0)}
                                className={cx(
                                  'w-12 h-9 text-center rounded-lg border text-sm font-mono font-semibold transition',
                                  h > 0 ? 'border-stone-200 text-stone-900 bg-white' : 'border-stone-100 text-stone-400 bg-stone-50/50',
                                  'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none',
                                  readOnly && 'pointer-events-none opacity-60'
                                )}
                                readOnly={readOnly}
                              />
                            </td>
                          ))}
                          <td className="px-4 py-3 text-right">
                            <span className="font-mono font-bold text-stone-900">{rowTotal}h</span>
                          </td>
                          <td className="px-2 py-3">
                            <button
                              onClick={() => setDeletingId(r.id)}
                              disabled={readOnly}
                              className="p-1.5 text-stone-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition disabled:opacity-50"
                              title="Remove row"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
                <tfoot className="bg-stone-50/70 text-xs font-bold text-stone-800">
                  <tr className="border-t-2 border-stone-200">
                    <td className="px-4 py-3">Daily total</td>
                    {totals.map((t, di) => (
                      <td key={di} className="px-3 py-3 text-center font-mono">{t}</td>
                    ))}
                    <td className="px-4 py-3 text-right font-mono text-sm">{grand}h</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile card view */}
            <ul className="md:hidden divide-y divide-stone-100">
              {rows.map((r, idx) => {
                const rowTotal = r.hours.reduce((a, b) => a + b, 0);
                return (
                  <li key={r.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-stone-900 truncate">{r.project}</p>
                        <p className="text-[11px] text-stone-500 truncate">{r.task}</p>
                      </div>
                      <button
                        onClick={() => setDeletingId(r.id)}
                        disabled={readOnly}
                        className="p-1.5 text-stone-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition disabled:opacity-50 flex-shrink-0"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {r.hours.map((h, di) => (
                        <div key={di} className="flex flex-col items-center gap-1">
                          <p className="text-[10px] font-semibold text-stone-500">{DAYS[di]}</p>
                          <input
                            type="number"
                            value={h || ''}
                            min={0}
                            max={24}
                            step={0.5}
                            onChange={(e) => updateCell(r.id, di, Number(e.target.value) || 0)}
                            className={cx(
                              'w-10 h-8 text-center rounded-lg border text-xs font-mono font-semibold transition',
                              h > 0 ? 'border-stone-200 text-stone-900 bg-white' : 'border-stone-100 text-stone-400 bg-stone-50/50',
                              'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none',
                              readOnly && 'pointer-events-none opacity-60'
                            )}
                            readOnly={readOnly}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                      <span className="text-xs font-semibold text-stone-600">Total</span>
                      <span className="font-mono font-bold text-stone-900">{rowTotal}h</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <div className="p-4 border-t border-stone-100 flex items-center justify-between gap-3 flex-wrap">
          <button
            onClick={() => { setRowDraft({ project: '', task: '' }); setAddingRow(true); }}
            disabled={readOnly}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Add project row
          </button>
          <p className="text-[11px] text-stone-500">
            {loading ? 'Loading…' : submitted ? `Status: ${serverStatus}` : 'Click Save draft to persist your hours'}
          </p>
        </div>
      </SectionCard>

      {/* Add row modal */}
      <Modal
        open={addingRow}
        onClose={() => setAddingRow(false)}
        title="Add project row"
        description="Track time against a new project or task this week."
        icon={Briefcase}
        accent="brand"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddingRow(false)}>Cancel</Button>
            <Button variant="primary" onClick={addRow} disabled={!rowDraft.project.trim()}>Add row</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Project" required>
            <input
              className={cx(inputClass, 'transition-all duration-200')}
              placeholder="e.g. HRMS 2.0"
              value={rowDraft.project}
              onChange={(e) => setRowDraft({ ...rowDraft, project: e.target.value })}
              autoFocus
            />
          </Field>
          <Field label="Task">
            <input
              className={cx(inputClass, 'transition-all duration-200')}
              placeholder="e.g. Payroll engine"
              value={rowDraft.task}
              onChange={(e) => setRowDraft({ ...rowDraft, task: e.target.value })}
            />
          </Field>
        </div>
      </Modal>

      {/* Add entry (quick log) modal */}
      <Modal
        open={loggingEntry}
        onClose={() => setLoggingEntry(false)}
        title="Log time"
        description="Add hours to any project / day this week."
        icon={Clock}
        accent="brand"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setLoggingEntry(false)}>Cancel</Button>
            <Button variant="primary" onClick={logEntry} disabled={!entryDraft.projectId || entryDraft.hours <= 0}>Log time</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Project" required>
            <Combobox
              value={entryDraft.projectId}
              onChange={(val) => setEntryDraft({ ...entryDraft, projectId: val })}
              options={rows.map((r) => ({ value: r.id, label: `${r.project} · ${r.task}` }))}
              placeholder="Select a project…"
              emptyMessage="No projects found"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Day">
              <Combobox
                value={entryDraft.day.toString()}
                onChange={(val) => setEntryDraft({ ...entryDraft, day: Number(val) })}
                options={DAYS.map((d, i) => ({ value: i.toString(), label: d }))}
                placeholder="Select day…"
              />
            </Field>
            <Field label="Hours" hint="Use 0.5 increments">
              <input
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                className={cx(inputClass, 'transition-all duration-200')}
                value={entryDraft.hours}
                onChange={(e) => setEntryDraft({ ...entryDraft, hours: Number(e.target.value) || 0 })}
              />
            </Field>
          </div>
        </div>
      </Modal>

      {/* Timer modal */}
      <Modal
        open={startingTimer}
        onClose={() => setStartingTimer(false)}
        title="Start timer"
        description="Track time live against a project. Stop the timer to commit hours."
        icon={Play}
        accent="emerald"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStartingTimer(false)}>Cancel</Button>
            <Button variant="primary" icon={Play} onClick={startTimer} disabled={!timerDraft.projectId}>Start</Button>
          </>
        }
      >
        <Field label="Project" required>
          <Combobox
            value={timerDraft.projectId}
            onChange={(val) => setTimerDraft({ projectId: val })}
            options={rows.map((r) => ({ value: r.id, label: `${r.project} · ${r.task}` }))}
            placeholder="Select a project to track…"
            emptyMessage="No projects available. Add a project row first."
          />
        </Field>
      </Modal>

      {/* Submit week modal */}
      <Modal
        open={submitting}
        onClose={() => setSubmitting(false)}
        title="Submit this week?"
        description={`You're about to submit ${grand}h across ${rows.length} projects.`}
        icon={Save}
        accent="brand"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSubmitting(false)}>Cancel</Button>
            <Button variant="primary" icon={CheckCircle2} onClick={submitWeek}>Submit week</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-stone-600">
          <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3 grid grid-cols-2 gap-3">
            <Kv label="Period"     value={weekLabel(weekOffset)} />
            <Kv label="Total"      value={`${grand} / ${expected} h`} />
            <Kv label="Projects"   value={`${rows.length}`} />
            <Kv label="Attainment" value={`${pct}%`} />
          </div>
          <p>Once submitted, your manager will be notified for approval. Rows become read-only until the week is unlocked.</p>
        </div>
      </Modal>

      {/* Delete confirm */}
      <Modal
        open={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Remove project row?"
        description="All hours logged under this row will be lost."
        icon={Trash2}
        accent="rose"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeletingId(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => deletingId && removeRow(deletingId)}>Remove row</Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">This action cannot be undone.</p>
      </Modal>

    </div>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500">{label}</p>
      <p className="text-sm font-bold text-stone-900 mt-0.5">{value}</p>
    </div>
  );
}
