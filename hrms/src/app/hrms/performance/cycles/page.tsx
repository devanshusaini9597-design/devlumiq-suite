'use client';

/**
 * Review Cycles — manage performance review cycles.
 * Aggregates unique reviewCycle values from /api/hrms/performance?includeStats=true.
 * HR can create new review cycles (which schedules reviews for employees).
 * Permission: CONFIGURE_REVIEW_CYCLES
 */

import { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw, Plus, Users, Star, AlertTriangle,
  Loader2, ChevronRight, Search,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, LinkButton, Modal, Field, inputClass,
  Skeleton, EmptyState, cx, type PillTone, Combobox,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess, type ApiItemResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Types ───────────────────────────────────────────────────────────────────

interface ReviewItem {
  id: string;
  reviewCycle: string;
  reviewType: string;
  status: string;
  overallRating: number | null;
  reviewPeriodStart: string;
  reviewPeriodEnd: string;
  dueDate: string;
  employee: { id: string; firstName: string; lastName: string; };
}

interface ReviewListResp {
  data: ReviewItem[];
  pagination?: { total: number; page: number; totalPages: number };
  stats?: {
    total: number;
    statusBreakdown: { status: string; count: number }[];
    cycleBreakdown: { cycle: string; count: number }[];
    ratingStats: { average: number; min: number; max: number };
    overdueReviews: number;
  };
  filters?: { reviewCycles: string[]; reviewTypes: string[]; statuses: string[] };
}

interface CycleSummary {
  name: string;
  total: number;
  completed: number;
  overdue: number;
  avgRating: number | null;
  minDate: string;
  maxDate: string;
}

interface LookupEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  designation?: { title: string } | null;
}

interface LookupsResp { data: { employees: LookupEmployee[] } }

interface CreateDraft {
  cycleName: string;
  reviewType: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  ratingScale: number;
  employeeIds: string[];
  reviewerId: string;
}

const STATUS_TONE: Record<string, PillTone> = {
  SCHEDULED: 'stone', SELF_REVIEW: 'amber', MANAGER_REVIEW: 'sky',
  CALIBRATION: 'violet', COMPLETED: 'emerald', CLOSED: 'brand',
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const futureISO = (days: number) => {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

// ─── Page ────────────────────────────────────────────────────────────────────

export default function PerformanceCyclesPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState('');

  const [allReviews, setAllReviews] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState<ReviewListResp['stats'] | null>(null);
  const [cycles, setCycles] = useState<CycleSummary[]>([]);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');

  const now = new Date();
  const qLabel = `Q${Math.ceil((now.getMonth() + 1) / 3)} ${now.getFullYear()}`;

  const [draft, setDraft] = useState<CreateDraft>({
    cycleName: qLabel,
    reviewType: 'MANAGER',
    periodStart: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`,
    periodEnd: todayISO(),
    dueDate: futureISO(30),
    ratingScale: 5,
    employeeIds: [],
    reviewerId: '',
  });

  // ── Init ──
  useEffect(() => {
    setRole(getActiveRole());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else void fetchCurrentEmployee().then((me) => { if (me?.id) setCurrentUserId(me.id); });
    (async () => {
      try {
        const r = await api.get<LookupsResp>('/api/hrms/lookups');
        setEmployees(r.data.employees ?? []);
      } catch { /* ignore */ }
    })();
  }, []);

  const canConfigure = hasHrmsPermission(role, 'CONFIGURE_REVIEW_CYCLES');

  // ── Fetch reviews & aggregate cycles ──
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ReviewListResp>('/api/hrms/performance', {
        limit: 500, includeStats: 'true',
      });
      setAllReviews(r.data ?? []);
      setStats(r.stats ?? null);

      // Build cycle summaries from raw reviews
      const reviewsByCycle: Record<string, ReviewItem[]> = {};
      (r.data ?? []).forEach((rev) => {
        if (!reviewsByCycle[rev.reviewCycle]) reviewsByCycle[rev.reviewCycle] = [];
        reviewsByCycle[rev.reviewCycle].push(rev);
      });

      const summaries: CycleSummary[] = Object.entries(reviewsByCycle).map(([name, revs]) => {
        const completed = revs.filter((rv) => rv.status === 'COMPLETED' || rv.status === 'CLOSED').length;
        const today = new Date();
        const overdue = revs.filter((rv) => new Date(rv.dueDate) < today && rv.status !== 'COMPLETED' && rv.status !== 'CLOSED').length;
        const rated = revs.filter((rv) => rv.overallRating != null);
        const avgRating = rated.length > 0 ? rated.reduce((a, b) => a + (b.overallRating ?? 0), 0) / rated.length : null;
        const dates = revs.map((rv) => rv.reviewPeriodStart).sort();
        return {
          name,
          total: revs.length,
          completed,
          overdue,
          avgRating,
          minDate: dates[0] ?? '',
          maxDate: dates[dates.length - 1] ?? '',
        };
      }).sort((a, b) => b.minDate.localeCompare(a.minDate));

      setCycles(summaries);
    } catch (err) {
      toastError('Failed to load cycles', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Create cycle (bulk-schedule reviews) ──
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.cycleName.trim()) { toastError('Cycle name required'); return; }
    if (draft.employeeIds.length === 0) { toastError('Select at least one employee'); return; }
    if (!draft.reviewerId) { toastError('Select a reviewer'); return; }
    setSaving(true);
    let created = 0;
    let failed = 0;
    try {
      for (const empId of draft.employeeIds) {
        try {
          await api.post<ApiItemResponse<unknown>>('/api/hrms/performance', {
            employeeId: empId,
            reviewerId: draft.reviewerId,
            reviewCycle: draft.cycleName.trim(),
            reviewType: draft.reviewType,
            reviewPeriodStart: draft.periodStart,
            reviewPeriodEnd: draft.periodEnd,
            dueDate: draft.dueDate,
            ratingScale: draft.ratingScale,
            status: 'SCHEDULED',
          });
          created++;
        } catch {
          failed++;
        }
      }
      toastSuccess('Cycle created', `${created} reviews scheduled${failed > 0 ? `, ${failed} skipped (may already exist)` : ''}`);
      setCreating(false);
      setDraft((d) => ({ ...d, employeeIds: [], reviewerId: '' }));
      await fetchData();
    } catch (err) {
      toastError('Create failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // ── Guard ──
  if (role && !canConfigure) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState icon={AlertTriangle} title="Access denied" description="You need CONFIGURE_REVIEW_CYCLES permission to manage cycles." />
      </div>
    );
  }

  const totalReviews = stats?.total ?? 0;
  const overdueCount = stats?.overdueReviews ?? 0;
  const avgRating = stats?.ratingStats?.average ?? 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('performanceCycles.eyebrow')}
        title={t('performanceCycles.title')}
        description={t('performanceCycles.description')}
        icon={RefreshCw}
        accent="violet"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Performance', href: '/hrms/performance' },
          { label: 'Cycles' },
        ]}
        actions={
          canConfigure ? (
            <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New cycle</Button>
          ) : undefined
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Active cycles" value={cycles.length} icon={RefreshCw} accent="violet" />
        <StatCard label="Total reviews" value={totalReviews} icon={Users} accent="sky" />
        <StatCard label="Avg rating" value={avgRating ? avgRating.toFixed(1) : '—'} icon={Star} accent="amber" />
        <StatCard label="Overdue" value={overdueCount} icon={AlertTriangle} accent={overdueCount > 0 ? 'rose' : 'emerald'} hint={overdueCount > 0 ? 'Needs attention' : 'All on track'} />
      </div>

      {/* Cycle cards */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      ) : cycles.length === 0 ? (
        <EmptyState
          icon={RefreshCw}
          title="No review cycles"
          description="Create a cycle to start scheduling performance reviews."
          action={canConfigure ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Create first cycle</Button> : undefined}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cycles.map((c) => {
            const completionPct = c.total > 0 ? Math.round((c.completed / c.total) * 100) : 0;
            return (
              <div
                key={c.name}
                className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 hover:shadow-md transition group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-stone-900">{c.name}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {c.minDate ? new Date(c.minDate).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '—'}
                      {c.maxDate && c.maxDate !== c.minDate ? ` – ${new Date(c.maxDate).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` : ''}
                    </p>
                  </div>
                  <Pill tone={completionPct === 100 ? 'emerald' : completionPct > 50 ? 'sky' : 'amber'}>
                    {completionPct}%
                  </Pill>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className={cx(
                      'h-full rounded-full transition-all',
                      completionPct === 100 ? 'bg-emerald-500' : completionPct > 50 ? 'bg-sky-500' : 'bg-amber-500',
                    )}
                    style={{ width: `${completionPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="font-bold text-stone-900">{c.total}</p>
                    <p className="text-stone-500">Reviews</p>
                  </div>
                  <div>
                    <p className="font-bold text-stone-900">{c.completed}</p>
                    <p className="text-stone-500">Done</p>
                  </div>
                  <div>
                    <p className={cx('font-bold', c.overdue > 0 ? 'text-rose-600' : 'text-stone-900')}>{c.overdue}</p>
                    <p className="text-stone-500">Overdue</p>
                  </div>
                </div>

                {c.avgRating != null && (
                  <div className="flex items-center gap-1 text-xs">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span className="font-bold text-stone-900">{c.avgRating.toFixed(1)}</span>
                    <span className="text-stone-400">avg rating</span>
                  </div>
                )}

                <LinkButton
                  href={`/hrms/performance/reviews?cycle=${encodeURIComponent(c.name)}`}
                  variant="ghost"
                  size="sm"
                  iconRight={ChevronRight}
                >
                  View reviews
                </LinkButton>
              </div>
            );
          })}
        </div>
      )}

      {/* Create cycle modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Create review cycle"
        description="Schedule reviews for a group of employees within a named cycle."
        icon={Plus}
        accent="violet"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving || draft.employeeIds.length === 0}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Scheduling…</> : `Schedule ${draft.employeeIds.length} reviews`}
            </Button>
          </>
        }
      >
        <form onSubmit={submitCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Cycle name" required hint="e.g. Q2 2025 or Annual 2025">
              <input className={inputClass} value={draft.cycleName} onChange={(e) => setDraft({ ...draft, cycleName: e.target.value })} required />
            </Field>
            <Field label="Review type" required>
              <Combobox
                value={draft.reviewType}
                onChange={(v) => setDraft({ ...draft, reviewType: v })}
                options={['MANAGER','SELF','360','PEER','GOAL_BASED'].map((t) => ({ value: t, label: t.replace('_', ' ') }))}
                ariaLabel="Select review type"
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Period start" required>
              <input type="date" className={inputClass} value={draft.periodStart} onChange={(e) => setDraft({ ...draft, periodStart: e.target.value })} required />
            </Field>
            <Field label="Period end" required>
              <input type="date" className={inputClass} value={draft.periodEnd} onChange={(e) => setDraft({ ...draft, periodEnd: e.target.value })} required />
            </Field>
            <Field label="Due date" required>
              <input type="date" className={inputClass} value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} required />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Rating scale" hint="1-5 or 1-10">
              <input type="number" min={1} max={10} className={inputClass} value={draft.ratingScale} onChange={(e) => setDraft({ ...draft, ratingScale: parseInt(e.target.value) || 5 })} />
            </Field>
            <Field label="Reviewer" required>
              <Combobox
                value={draft.reviewerId}
                onChange={(v) => setDraft({ ...draft, reviewerId: v })}
                placeholder="Select reviewer…"
                options={employees.map((emp) => ({
                  value: emp.id,
                  label: `${emp.firstName} ${emp.lastName}`,
                  description: emp.designation?.title ?? emp.employeeCode,
                }))}
                ariaLabel="Select reviewer"
              />
            </Field>
          </div>
          <Field label="Employees" required hint={`${draft.employeeIds.length} selected — check to include in cycle`}>
            <div className="rounded-xl border border-stone-200 overflow-hidden">
              <div className="px-3 py-2 border-b border-stone-100 bg-stone-50/60">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search employees…"
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 text-xs bg-white rounded-lg border border-stone-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none transition"
                  />
                </div>
              </div>
              <div className="max-h-[200px] overflow-y-auto divide-y divide-stone-50">
                {employees
                  .filter((emp) => {
                    if (!employeeSearch.trim()) return true;
                    const q = employeeSearch.toLowerCase();
                    return `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(q) || emp.employeeCode.toLowerCase().includes(q);
                  })
                  .map((emp) => (
                    <label
                      key={emp.id}
                      className="flex items-center gap-2.5 px-3 py-2 hover:bg-stone-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={draft.employeeIds.includes(emp.id)}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...draft.employeeIds, emp.id]
                            : draft.employeeIds.filter((id) => id !== emp.id);
                          setDraft({ ...draft, employeeIds: next });
                        }}
                        className="rounded border-stone-300 text-brand-600 focus:ring-brand-500/30 flex-shrink-0"
                      />
                      <span className="text-sm font-medium text-stone-900 flex-1 min-w-0 truncate">
                        {emp.firstName} {emp.lastName}
                      </span>
                      <span className="text-xs text-stone-400 font-mono flex-shrink-0">{emp.employeeCode}</span>
                    </label>
                  ))}
              </div>
            </div>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
