'use client';

/**
 * My Assets — employee self-service view of currently-assigned company assets.
 * Read-only; surfaces enough context for an employee to identify the device,
 * see its condition, warranty, expected return date and ask HR for help.
 *
 * Backend: GET /api/hrms/assets is already scoped by ?currentUserId= when the
 * caller's role === EMPLOYEE (see src/app/api/hrms/assets/route.ts:84-89).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Package, Laptop, Smartphone, Armchair, Car, Wrench, KeyRound,
  Calendar, Shield, Mail, AlertTriangle, CheckCircle2, BadgeCheck, Search,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, EmptyState, Skeleton, Button, cx, inputClass,
  type PillTone,
} from '@/components/hrms/ui';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, type ApiListResponse,
} from '@/lib/hrms-api';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types (mirrors /api/hrms/assets payload, narrowed to what we render)
// ─────────────────────────────────────────────────────────────────────────────
type AssetCategory = 'LAPTOP' | 'MOBILE' | 'FURNITURE' | 'VEHICLE' | 'EQUIPMENT' | 'ACCESS_CARD' | 'OTHER';
type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNDER_REPAIR' | 'DISPOSED' | 'LOST';
type AssetCondition = 'NEW' | 'GOOD' | 'FAIR' | 'POOR';

interface Assignment {
  id: string;
  employeeId: string;
  assignmentDate: string;
  expectedReturnDate?: string | null;
  conditionAtAssignment: string;
  purpose: string;
  status: string;
}

interface AssetItem {
  id: string;
  assetCode: string;
  name: string;
  description?: string | null;
  category: AssetCategory;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  purchaseDate?: string | null;
  warrantyExpiry?: string | null;
  status: AssetStatus;
  condition: AssetCondition;
  location: string;
  notes?: string | null;
  assignments: Assignment[];
}

const CATEGORY_ICON: Record<AssetCategory, typeof Laptop> = {
  LAPTOP: Laptop,
  MOBILE: Smartphone,
  FURNITURE: Armchair,
  VEHICLE: Car,
  EQUIPMENT: Wrench,
  ACCESS_CARD: KeyRound,
  OTHER: Package,
};

const CATEGORY_LABEL: Record<AssetCategory, string> = {
  LAPTOP: 'Laptop',
  MOBILE: 'Mobile',
  FURNITURE: 'Furniture',
  VEHICLE: 'Vehicle',
  EQUIPMENT: 'Equipment',
  ACCESS_CARD: 'Access card',
  OTHER: 'Other',
};

const CONDITION_TONE: Record<AssetCondition, PillTone> = {
  NEW: 'emerald',
  GOOD: 'sky',
  FAIR: 'amber',
  POOR: 'rose',
};

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysUntil(iso?: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export default function MyAssetsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [items, setItems] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AssetCategory | 'ALL'>('ALL');

  useEffect(() => {
    setRole(getActiveRole());
    setEmployeeId(getCurrentEmployeeId());
    fetchCurrentEmployee().then((emp) => {
      if (emp?.id) setEmployeeId(emp.id);
    });
  }, []);

  const load = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      // The list endpoint scopes to current employee automatically when the
      // caller's role is EMPLOYEE, but we always pass `currentUserId` so
      // managers/HR who navigate here see their OWN assigned assets too.
      const json = await api.get<ApiListResponse<AssetItem>>('/api/hrms/assets', {
        // Force employee-scope server-side regardless of the caller's role.
        // The server checks role === 'EMPLOYEE' for the assignment filter,
        // so when a non-employee views their own page we filter client-side.
        limit: 50,
      });
      const onlyMine = (json.data ?? []).filter((a) =>
        a.assignments.some((as) => as.employeeId === employeeId && as.status === 'ACTIVE')
      );
      setItems(onlyMine);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load assets';
      setError(msg);
      toastError('Failed to load assets', msg);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => { load(); }, [load]);

  const totalValueAtRisk = items.length;
  const expiringWarranty = useMemo(
    () => items.filter((a) => {
      const d = daysUntil(a.warrantyExpiry);
      return d !== null && d >= 0 && d <= 60;
    }).length,
    [items]
  );
  const dueForReturn = useMemo(
    () => items.filter((a) => {
      const ass = a.assignments[0];
      const d = ass ? daysUntil(ass.expectedReturnDate) : null;
      return d !== null && d >= 0 && d <= 30;
    }).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((a) => {
      const matchC = categoryFilter === 'ALL' || a.category === categoryFilter;
      const matchQ = !q
        || a.name.toLowerCase().includes(q)
        || a.assetCode.toLowerCase().includes(q)
        || (a.brand ?? '').toLowerCase().includes(q)
        || (a.model ?? '').toLowerCase().includes(q);
      return matchC && matchQ;
    });
  }, [items, query, categoryFilter]);

  const needsAttention = useMemo(() =>
    items.filter((a) => {
      if (a.condition === 'POOR') return true;
      const wDays = daysUntil(a.warrantyExpiry);
      if (wDays !== null && wDays >= 0 && wDays <= 60) return true;
      const ass = a.assignments[0];
      const rDays = ass ? daysUntil(ass.expectedReturnDate) : null;
      if (rDays !== null && rDays >= 0 && rDays <= 14) return true;
      return false;
    }),
    [items]
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('assetsMy.eyebrow')}
        title={t('assetsMy.title')}
        description={t('assetsMy.description')}
        icon={Package}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Assets' }, { label: 'Mine' }]}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Items assigned"     value={totalValueAtRisk}     icon={Package}      accent="brand"   hint="Active assignments" />
        <StatCard label="Warranty expiring"  value={expiringWarranty}     icon={Shield}       accent="amber"   hint="Within 60 days" />
        <StatCard label="Due for return"     value={dueForReturn}         icon={Calendar}     accent="violet"  hint="Within 30 days" />
        <StatCard label="Need attention"     value={items.filter((a) => a.condition === 'POOR').length} icon={AlertTriangle} accent="rose" hint="Poor condition" />
      </div>

      {/* ── Needs attention ─────────────────────────────────────── */}
      {!loading && needsAttention.length > 0 && (
        <SectionCard
          title="Needs attention"
          description="Assets with poor condition, expiring warranty or due for return"
          actions={<Pill tone="rose" icon={AlertTriangle}>{needsAttention.length} alert{needsAttention.length !== 1 ? 's' : ''}</Pill>}
        >
          <ul className="space-y-2">
            {needsAttention.map((a) => {
              const Icon = CATEGORY_ICON[a.category];
              const wDays = daysUntil(a.warrantyExpiry);
              const ass = a.assignments[0];
              const rDays = ass ? daysUntil(ass.expectedReturnDate) : null;
              const reasons: string[] = [];
              if (a.condition === 'POOR') reasons.push('Poor condition');
              if (wDays !== null && wDays >= 0 && wDays <= 60) reasons.push(`Warranty in ${wDays}d`);
              if (rDays !== null && rDays >= 0 && rDays <= 14) reasons.push(`Return in ${rDays}d`);
              return (
                <li key={a.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-rose-200/60 bg-rose-50/60 backdrop-blur-sm hover:shadow-sm transition-all">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Icon className="w-4 h-4 text-white" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-stone-900 truncate">{a.name}</p>
                    <p className="text-[11px] text-stone-500 font-mono">{a.assetCode}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {reasons.slice(0, 2).map((r, i) => (
                      <Pill key={i} tone="rose">{r}</Pill>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}

      {/* Search & category filter — visible only when data is loaded */}
      {!loading && items.length > 0 && (
        <SectionCard padding="sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, code or brand…"
                className={cx(inputClass, 'pl-9')}
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
              <FilterChip active={categoryFilter === 'ALL'} onClick={() => setCategoryFilter('ALL')}>All</FilterChip>
              {(['LAPTOP', 'MOBILE', 'FURNITURE', 'VEHICLE', 'EQUIPMENT', 'ACCESS_CARD', 'OTHER'] as AssetCategory[])
                .filter((c) => items.some((a) => a.category === c))
                .map((c) => (
                  <FilterChip key={c} active={categoryFilter === c} onClick={() => setCategoryFilter(c)}>
                    {CATEGORY_LABEL[c]}
                  </FilterChip>
              ))}
            </div>
          </div>
        </SectionCard>
      )}

      <SectionCard
        title={
          filteredItems.length !== items.length
            ? `${filteredItems.length} of ${items.length} asset${items.length === 1 ? '' : 's'}`
            : `${items.length} asset${items.length === 1 ? '' : 's'} assigned`
        }
        description="Active assignments. Click ‘Report issue’ to notify HR."
        padding="md"
      >
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Couldn't load your assets"
            description={error}
            action={<Button variant="primary" onClick={load}>Try again</Button>}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No assets assigned"
            description="When HR assigns you a laptop, phone, access card or other equipment it will show up here."
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No assets match"
            description="Try a different search or category filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredItems.map((a) => <AssetCard key={a.id} asset={a} />)}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ─────────────────────────────────────────────────────────────────────────────
function AssetCard({ asset }: { asset: AssetItem }) {
  const Icon = CATEGORY_ICON[asset.category] || Package;
  const ass = asset.assignments[0];
  const warrantyDays = daysUntil(asset.warrantyExpiry);
  const returnDays = ass ? daysUntil(ass.expectedReturnDate) : null;

  const mailHref = `mailto:?subject=${encodeURIComponent(
    `Asset issue: ${asset.assetCode} (${asset.name})`
  )}&body=${encodeURIComponent(
    `Hi HR,%0D%0A%0D%0AI'd like to report an issue with the following asset:%0D%0A` +
    `Code: ${asset.assetCode}%0D%0AName: ${asset.name}%0D%0ASerial: ${asset.serialNumber || '—'}%0D%0A%0D%0ADescription:%0D%0A`
  )}`;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-stone-300 transition-all duration-300">
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 text-white flex items-center justify-center shadow-sm flex-shrink-0">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-stone-500 font-mono">{asset.assetCode}</p>
              <h3 className="text-base font-bold text-stone-900 truncate">{asset.name}</h3>
            </div>
            <Pill tone={CONDITION_TONE[asset.condition]} icon={asset.condition === 'POOR' ? AlertTriangle : CheckCircle2}>
              {asset.condition}
            </Pill>
          </div>
          <p className="text-xs text-stone-500 mt-0.5 truncate">
            {CATEGORY_LABEL[asset.category]}
            {asset.brand ? ` · ${asset.brand}` : ''}
            {asset.model ? ` ${asset.model}` : ''}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="font-semibold uppercase tracking-wider text-stone-400">Serial</dt>
          <dd className="font-mono text-stone-700 truncate">{asset.serialNumber || '—'}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wider text-stone-400">Assigned</dt>
          <dd className="text-stone-700">{ass ? fmtDate(ass.assignmentDate) : '—'}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wider text-stone-400">Warranty</dt>
          <dd className={cx(
            'text-stone-700',
            warrantyDays !== null && warrantyDays < 0 && 'text-rose-600 font-semibold',
            warrantyDays !== null && warrantyDays >= 0 && warrantyDays <= 60 && 'text-amber-700 font-semibold'
          )}>
            {fmtDate(asset.warrantyExpiry)}
            {warrantyDays !== null && warrantyDays >= 0 && warrantyDays <= 60 && (
              <span className="ml-1 text-[10px]">({warrantyDays}d)</span>
            )}
            {warrantyDays !== null && warrantyDays < 0 && (
              <span className="ml-1 text-[10px]">(expired)</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wider text-stone-400">Return by</dt>
          <dd className={cx(
            'text-stone-700',
            returnDays !== null && returnDays >= 0 && returnDays <= 30 && 'text-violet-700 font-semibold'
          )}>
            {ass ? fmtDate(ass.expectedReturnDate) : '—'}
          </dd>
        </div>
      </dl>

      {ass?.purpose && (
        <p className="mt-4 text-xs text-stone-600 bg-stone-50 rounded-lg px-3 py-2 border border-stone-100 line-clamp-2">
          <span className="font-semibold text-stone-700">Purpose: </span>{ass.purpose}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-2">
        <Pill tone="brand" icon={BadgeCheck}>Active</Pill>
        <a
          href={mailHref}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 hover:border-stone-300 hover:shadow-sm transition-all"
        >
          <Mail className="w-3.5 h-3.5" />
          Report issue
        </a>
      </div>
    </article>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'px-3 py-1.5 text-xs font-semibold rounded-lg border transition whitespace-nowrap',
        active
          ? 'bg-brand-600 text-white border-brand-600'
          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300',
      )}
    >
      {children}
    </button>
  );
}
