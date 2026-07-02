'use client';

/**
 * Asset register — full-stack CRUD wired to /api/hrms/assets.
 * Includes assign / return flows that call PATCH ?action=assign|return.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Laptop, Smartphone, Armchair, Car, Wrench, KeyRound, Package,
  Plus, Search, Download, Edit2, Trash2, Loader2, ChevronLeft, ChevronRight,
  CheckCircle2, ArrowDownToLine, ArrowUpFromLine, Shield, Wallet, ChevronsLeft, ChevronsRight,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Avatar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, emitAudit, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import { fmtCurrency } from '@/lib/hrms-format';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type AssetCategory = 'LAPTOP' | 'MOBILE' | 'FURNITURE' | 'VEHICLE' | 'EQUIPMENT' | 'ACCESS_CARD' | 'OTHER';
type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNDER_REPAIR' | 'DISPOSED' | 'LOST';
type AssetCondition = 'NEW' | 'GOOD' | 'FAIR' | 'POOR';

interface ActiveAssignment {
  id: string;
  employeeId: string;
  assignmentDate: string;
  expectedReturnDate?: string | null;
  conditionAtAssignment: string;
  purpose: string;
  status: string;
  employee: {
    id: string; firstName: string; lastName: string; employeeCode: string; email: string;
    department?: { id: string; name: string } | null;
  };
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
  purchaseValue: number;
  warrantyExpiry?: string | null;
  status: AssetStatus;
  condition: AssetCondition;
  location: string;
  notes?: string | null;
  assignments: ActiveAssignment[];
}

interface AssetListResponse extends ApiListResponse<AssetItem> {
  stats?: {
    total: number;
    assigned: number;
    available: number;
    underRepair: number;
    totalValue: number;
    statusBreakdown: { status: string; count: number }[];
    categoryBreakdown: { category: string; count: number }[];
  };
}

interface LookupEmployee {
  id: string; firstName: string; lastName: string; employeeCode: string;
  department?: { name: string } | null;
}
interface LookupsResp { data: { employees: LookupEmployee[] }; }

const STATUS_TONE: Record<AssetStatus, PillTone> = {
  AVAILABLE: 'emerald',
  ASSIGNED: 'sky',
  UNDER_REPAIR: 'amber',
  DISPOSED: 'stone',
  LOST: 'rose',
};

const CATEGORY_ICON: Record<AssetCategory, typeof Laptop> = {
  LAPTOP: Laptop,
  MOBILE: Smartphone,
  FURNITURE: Armchair,
  VEHICLE: Car,
  EQUIPMENT: Wrench,
  ACCESS_CARD: KeyRound,
  OTHER: Package,
};

const PAGE_SIZE = 15;

const STATUS_ACTIVE_CLS: Record<AssetStatus | 'brand', string> = {
  brand:       'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20',
  AVAILABLE:   'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/20',
  ASSIGNED:    'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/20',
  UNDER_REPAIR:'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-500/20',
  DISPOSED:    'bg-stone-700 text-white border-stone-700 shadow-sm',
  LOST:        'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-500/20',
};

const formatINR = (n: number) => fmtCurrency(n);

const todayISO = () => new Date().toISOString().slice(0, 10);

interface CreateDraft {
  assetCode: string; name: string; description: string;
  category: AssetCategory; brand: string; model: string; serialNumber: string;
  purchaseDate: string; purchaseValue: string; warrantyExpiry: string;
  status: AssetStatus; condition: AssetCondition; location: string; notes: string;
}

const EMPTY_CREATE: CreateDraft = {
  assetCode: '', name: '', description: '',
  category: 'LAPTOP', brand: '', model: '', serialNumber: '',
  purchaseDate: todayISO(), purchaseValue: '0', warrantyExpiry: '',
  status: 'AVAILABLE', condition: 'NEW', location: 'Bengaluru HQ', notes: '',
};

interface AssignDraft {
  employeeId: string; expectedReturnDate: string;
  conditionAtAssignment: AssetCondition; purpose: string; notes: string;
}

interface ReturnDraft {
  conditionAtReturn: AssetCondition; nextStatus: AssetStatus; notes: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AssetsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<AssetItem[]>([]);
  const [stats, setStats] = useState<AssetListResponse['stats'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssetCategory>('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AssetItem | null>(null);
  const [editDraft, setEditDraft] = useState<CreateDraft | null>(null);
  const [assigning, setAssigning] = useState<AssetItem | null>(null);
  const [returning, setReturning] = useState<AssetItem | null>(null);
  const [deleting, setDeleting] = useState<AssetItem | null>(null);

  const [createDraft, setCreateDraft] = useState<CreateDraft>(EMPTY_CREATE);
  const [assignDraft, setAssignDraft] = useState<AssignDraft>({
    employeeId: '', expectedReturnDate: '', conditionAtAssignment: 'GOOD', purpose: 'General use', notes: '',
  });
  const [returnDraft, setReturnDraft] = useState<ReturnDraft>({
    conditionAtReturn: 'GOOD', nextStatus: 'AVAILABLE', notes: '',
  });

  // Init
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole(getActiveRole());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else void fetchCurrentEmployee().then((me) => { if (me?.id) setCurrentUserId(me.id); });
    (async () => {
      try {
        const r = await api.get<LookupsResp>('/api/hrms/lookups');
        setEmployees(r.data.employees ?? []);
      } catch (err) {
        toastError('Could not load employees', (err as Error).message);
      }
    })();
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<AssetListResponse>('/api/hrms/assets', {
        page, limit: PAGE_SIZE,
        status: statusFilter === 'all' ? undefined : statusFilter,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        search: query.trim() || undefined,
        includeStats: 'true',
      });
      setItems(r.data);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
    } catch (err) {
      toastError('Failed to load assets', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, query]);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { setPage(1); }, [statusFilter, categoryFilter, query]);

  // Anyone allowed to add/edit/assign assets. PAYROLL_ADMIN previously
  // appeared here by accident — `MANAGE_ASSETS` is the canonical right and
  // is held by SUPER_ADMIN + HR_ADMIN only (HR_MANAGER intentionally excluded).
  const isHR = hasHrmsPermission(role, 'MANAGE_ASSETS');

  // Create
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.assetCode || !createDraft.name) {
      toastError('Missing fields', 'Asset code and name are required');
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<AssetItem>>('/api/hrms/assets', {
        assetCode: createDraft.assetCode,
        name: createDraft.name,
        description: createDraft.description || null,
        category: createDraft.category,
        brand: createDraft.brand || null,
        model: createDraft.model || null,
        serialNumber: createDraft.serialNumber || null,
        purchaseDate: createDraft.purchaseDate || null,
        purchaseValue: parseFloat(createDraft.purchaseValue || '0'),
        warrantyExpiry: createDraft.warrantyExpiry || null,
        status: createDraft.status,
        condition: createDraft.condition,
        location: createDraft.location,
        notes: createDraft.notes || null,
      });
      toastSuccess('Asset created', createDraft.assetCode);
      emitAudit({ action: 'CREATE', module: 'Assets', entityType: 'Asset', description: `Created asset ${createDraft.assetCode}` });
      setCreating(false);
      setCreateDraft(EMPTY_CREATE);
      await fetchList();
    } catch (err) {
      const msg = (err as Error).message || 'Unknown error';
      console.error('Create asset error:', err);
      toastError('Create failed', msg);
    } finally {
      setSaving(false);
    }
  }

  // Edit
  function openEdit(a: AssetItem) {
    setEditing(a);
    setEditDraft({
      assetCode: a.assetCode,
      name: a.name,
      description: a.description ?? '',
      category: a.category,
      brand: a.brand ?? '',
      model: a.model ?? '',
      serialNumber: a.serialNumber ?? '',
      purchaseDate: a.purchaseDate ? a.purchaseDate.slice(0, 10) : '',
      purchaseValue: String(a.purchaseValue),
      warrantyExpiry: a.warrantyExpiry ? a.warrantyExpiry.slice(0, 10) : '',
      status: a.status,
      condition: a.condition,
      location: a.location,
      notes: a.notes ?? '',
    });
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editDraft) return;
    setSaving(true);
    try {
      await api.patch<ApiItemResponse<AssetItem>>(`/api/hrms/assets/${editing.id}`, {
        assetCode: editDraft.assetCode,
        name: editDraft.name,
        description: editDraft.description || null,
        category: editDraft.category,
        brand: editDraft.brand || null,
        model: editDraft.model || null,
        serialNumber: editDraft.serialNumber || null,
        purchaseDate: editDraft.purchaseDate || null,
        purchaseValue: parseFloat(editDraft.purchaseValue || '0'),
        warrantyExpiry: editDraft.warrantyExpiry || null,
        status: editDraft.status,
        condition: editDraft.condition,
        location: editDraft.location,
        notes: editDraft.notes || null,
      });
      toastSuccess('Asset updated', editing.assetCode);
      emitAudit({ action: 'UPDATE', module: 'Assets', entityType: 'Asset', entityId: editing.id, description: `Updated asset ${editing.assetCode}` });
      setEditing(null);
      setEditDraft(null);
      await fetchList();
    } catch (err) {
      toastError('Update failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // Assign
  async function submitAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assigning || !assignDraft.employeeId) {
      toastError('Missing employee', 'Pick who you are assigning this asset to');
      return;
    }
    setSaving(true);
    try {
      let assignedBy = currentUserId;
      if (!assignedBy) {
        const me = await fetchCurrentEmployee();
        assignedBy = me?.id ?? '';
        if (assignedBy) setCurrentUserId(assignedBy);
      }
      await api.patch<ApiItemResponse<AssetItem>>(`/api/hrms/assets/${assigning.id}`, {
        action: 'assign',
        employeeId: assignDraft.employeeId,
        expectedReturnDate: assignDraft.expectedReturnDate || null,
        conditionAtAssignment: assignDraft.conditionAtAssignment,
        purpose: assignDraft.purpose,
        notes: assignDraft.notes || null,
        assignedBy: assignedBy || undefined,
      });
      toastSuccess('Asset assigned', assigning.assetCode);
      emitAudit({ action: 'ASSIGN', module: 'Assets', entityType: 'Asset', entityId: assigning.id, description: `Assigned ${assigning.assetCode}` });
      setAssigning(null);
      setAssignDraft({ employeeId: '', expectedReturnDate: '', conditionAtAssignment: 'GOOD', purpose: 'General use', notes: '' });
      await fetchList();
    } catch (err) {
      const msg = (err as Error).message || 'Unknown error';
      console.error('Assign asset error:', err);
      toastError('Assign failed', msg);
    } finally {
      setSaving(false);
    }
  }

  // Return
  async function submitReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returning) return;
    setSaving(true);
    try {
      let returnedTo = currentUserId;
      if (!returnedTo) {
        const me = await fetchCurrentEmployee();
        returnedTo = me?.id ?? '';
        if (returnedTo) setCurrentUserId(returnedTo);
      }
      await api.patch<ApiItemResponse<AssetItem>>(`/api/hrms/assets/${returning.id}`, {
        action: 'return',
        conditionAtReturn: returnDraft.conditionAtReturn,
        nextStatus: returnDraft.nextStatus,
        notes: returnDraft.notes || null,
        returnedTo: returnedTo || undefined,
      });
      toastSuccess('Asset returned', returning.assetCode);
      emitAudit({ action: 'RETURN', module: 'Assets', entityType: 'Asset', entityId: returning.id, description: `Returned ${returning.assetCode}` });
      setReturning(null);
      setReturnDraft({ conditionAtReturn: 'GOOD', nextStatus: 'AVAILABLE', notes: '' });
      await fetchList();
    } catch (err) {
      const msg = (err as Error).message || 'Unknown error';
      console.error('Return asset error:', err);
      toastError('Return failed', msg);
    } finally {
      setSaving(false);
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/assets/${deleting.id}`);
      toastSuccess('Asset removed', deleting.assetCode);
      emitAudit({ action: 'DELETE', module: 'Assets', entityType: 'Asset', entityId: deleting.id, description: `Deleted asset ${deleting.assetCode}` });
      setDeleting(null);
      await fetchList();
    } catch (err) {
      console.error('Delete asset error:', err);
      const msg = (err as Error).message || 'Unknown error';
      toastError('Delete failed', msg);
    }
  }

  const statuses: AssetStatus[] = ['AVAILABLE', 'ASSIGNED', 'UNDER_REPAIR', 'DISPOSED', 'LOST'];
  const categories: AssetCategory[] = ['LAPTOP', 'MOBILE', 'FURNITURE', 'VEHICLE', 'EQUIPMENT', 'ACCESS_CARD', 'OTHER'];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('assets.eyebrow')}
        title={t('assets.title')}
        description={t('assets.description')}
        icon={Laptop}
        accent="sky"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Assets' }]}
        actions={
          isHR ? (
            <Button variant="primary" size="md" icon={Plus} onClick={() => setCreating(true)}>Add asset</Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Inventory value" value={formatINR(stats?.totalValue ?? 0)} icon={Wallet}    accent="brand" hint="Sum of purchase value" />
        <StatCard label="Assigned"        value={stats?.assigned ?? 0}              icon={CheckCircle2} accent="sky" />
        <StatCard label="Available pool"  value={stats?.available ?? 0}             icon={Package}   accent="emerald" hint="Ready to allocate" />
        <StatCard label="Under repair"    value={stats?.underRepair ?? 0}           icon={Wrench}    accent="amber" />
      </div>

      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by code, name, model, serial…"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium placeholder:text-stone-400"
            />
          </div>
          <div className="w-full sm:w-52">
            <Combobox
              value={categoryFilter}
              onChange={(v) => setCategoryFilter(v as 'all' | AssetCategory)}
              options={[
                { value: 'all', label: 'All categories' },
                ...categories.map((c) => ({ value: c, label: prettyStatus(c) })),
              ]}
              placeholder="All categories"
              clearable
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-thin scrollbar-thumb-brand-400 scrollbar-track-transparent">
          <FilterChip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} tone="brand">All</FilterChip>
          {statuses.map((s) => (
            <FilterChip key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)} tone={s}>{prettyStatus(s)}</FilterChip>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title={`${total} asset${total === 1 ? '' : 's'}`}
        description={loading ? 'Loading…' : `Page ${page} of ${totalPages} · ${PAGE_SIZE} per page`}
        padding="none"
      >
        {loading ? (
          <div className="space-y-3 p-4 sm:p-5">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No assets match"
            description="Try widening filters or add the first asset."
            action={isHR ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add asset</Button> : undefined}
          />
        ) : (
          <>
            {/* Desktop */}
            <AssetTable
              items={items}
              isHR={isHR}
              onEdit={(a: AssetItem) => openEdit(a)}
              onAssign={(a: AssetItem) => setAssigning(a)}
              onReturn={(a: AssetItem) => setReturning(a)}
              onDelete={(a: AssetItem) => setDeleting(a)}
            />
            {/* Mobile */}
            <ul className="md:hidden divide-y divide-stone-100">
              {items.map((a) => (
                <AssetMobileCard
                  key={a.id} asset={a}
                  isHR={isHR}
                  onEdit={() => openEdit(a)}
                  onAssign={() => setAssigning(a)}
                  onReturn={() => setReturning(a)}
                  onDelete={() => setDeleting(a)}
                />
              ))}
            </ul>
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-t border-stone-100">
                <p className="text-xs text-stone-500">
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" icon={ChevronsLeft} disabled={page === 1 || loading} onClick={() => setPage(1)} />
                  <Button variant="ghost" size="sm" icon={ChevronLeft} disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} />
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                    return start + i;
                  }).map((pg) => (
                    <button
                      key={pg}
                      onClick={() => setPage(pg)}
                      disabled={loading}
                      className={cx(
                        'w-8 h-8 rounded-lg text-xs font-semibold transition-all',
                        pg === page
                          ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                          : 'text-stone-600 hover:bg-stone-100',
                      )}
                    >{pg}</button>
                  ))}
                  <Button variant="ghost" size="sm" icon={ChevronRight} disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} />
                  <Button variant="ghost" size="sm" icon={ChevronsRight} disabled={page >= totalPages || loading} onClick={() => setPage(totalPages)} />
                </div>
              </div>
            )}
          </>
        )}
      </SectionCard>

      {/* Create modal */}
      <Modal open={creating} onClose={() => setCreating(false)} title="Add asset" icon={Plus} accent="sky" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating</> : 'Create asset'}
            </Button>
          </>
        }
      >
        <AssetForm draft={createDraft} setDraft={setCreateDraft} onSubmit={submitCreate} />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => { setEditing(null); setEditDraft(null); }}
        title={editing ? `Edit · ${editing.assetCode}` : 'Edit asset'}
        icon={Edit2} accent="sky" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setEditing(null); setEditDraft(null); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitEdit} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving</> : 'Save changes'}
            </Button>
          </>
        }
      >
        {editDraft && <AssetForm draft={editDraft} setDraft={setEditDraft as (d: CreateDraft) => void} onSubmit={submitEdit} />}
      </Modal>

      {/* Assign modal */}
      <Modal open={!!assigning} onClose={() => setAssigning(null)}
        title={assigning ? `Assign ${assigning.assetCode}` : 'Assign asset'}
        icon={ArrowDownToLine} accent="emerald" size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssigning(null)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitAssign} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Assigning</> : 'Assign'}
            </Button>
          </>
        }
      >
        <form onSubmit={submitAssign} className="space-y-4">
          <Field label="Employee" required>
            <Combobox
              value={assignDraft.employeeId}
              onChange={(v) => setAssignDraft({ ...assignDraft, employeeId: v })}
              options={employees.map((emp) => ({
                value: emp.id,
                label: `${emp.firstName} ${emp.lastName}`,
                description: emp.employeeCode,
              }))}
              placeholder="Search by name or code…"
              clearable
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Expected return">
              <input type="date" value={assignDraft.expectedReturnDate}
                onChange={(e) => setAssignDraft({ ...assignDraft, expectedReturnDate: e.target.value })}
                className={inputClass} />
            </Field>
            <Field label="Condition at handover">
              <select value={assignDraft.conditionAtAssignment}
                onChange={(e) => setAssignDraft({ ...assignDraft, conditionAtAssignment: e.target.value as AssetCondition })}
                className={inputClass}>
                {(['NEW', 'GOOD', 'FAIR', 'POOR'] as AssetCondition[]).map((c) =>
                  <option key={c} value={c}>{prettyStatus(c)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Purpose" required>
            <input value={assignDraft.purpose}
              onChange={(e) => setAssignDraft({ ...assignDraft, purpose: e.target.value })}
              className={inputClass} required />
          </Field>
          <Field label="Notes">
            <textarea rows={2} value={assignDraft.notes}
              onChange={(e) => setAssignDraft({ ...assignDraft, notes: e.target.value })}
              className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Return modal */}
      <Modal open={!!returning} onClose={() => setReturning(null)}
        title={returning ? `Return ${returning.assetCode}` : 'Return asset'}
        icon={ArrowUpFromLine} accent="amber" size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReturning(null)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitReturn} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Returning</> : 'Mark returned'}
            </Button>
          </>
        }
        className="max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={submitReturn} className="space-y-4">
          {returning && returning.assignments[0]?.employee && (
            <div className="rounded-xl border border-stone-200 p-3 flex items-center gap-3 bg-stone-50/60">
              <Avatar name={`${returning.assignments[0].employee.firstName} ${returning.assignments[0].employee.lastName}`} size={36} />
              <div className="min-w-0">
                <p className="font-semibold text-stone-900 text-sm">
                  {returning.assignments[0].employee.firstName} {returning.assignments[0].employee.lastName}
                </p>
                <p className="text-[11px] text-stone-500 truncate">
                  {returning.assignments[0].employee.employeeCode} · since {new Date(returning.assignments[0].assignmentDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Condition at return">
              <select value={returnDraft.conditionAtReturn}
                onChange={(e) => setReturnDraft({ ...returnDraft, conditionAtReturn: e.target.value as AssetCondition })}
                className={inputClass}>
                {(['NEW', 'GOOD', 'FAIR', 'POOR'] as AssetCondition[]).map((c) =>
                  <option key={c} value={c}>{prettyStatus(c)}</option>)}
              </select>
            </Field>
            <Field label="Next status">
              <select value={returnDraft.nextStatus}
                onChange={(e) => setReturnDraft({ ...returnDraft, nextStatus: e.target.value as AssetStatus })}
                className={inputClass}>
                {(['AVAILABLE', 'UNDER_REPAIR', 'DISPOSED', 'LOST'] as AssetStatus[]).map((s) =>
                  <option key={s} value={s}>{prettyStatus(s)}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Notes">
            <textarea rows={2} value={returnDraft.notes}
              onChange={(e) => setReturnDraft({ ...returnDraft, notes: e.target.value })}
              className={inputClass} />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title={deleting ? `Delete ${deleting.assetCode}?` : 'Delete asset'}
        description="This permanently removes the asset from the register. Assigned assets cannot be deleted. This action cannot be undone."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function AssetForm({ draft, setDraft, onSubmit }: { draft: CreateDraft; setDraft: (d: CreateDraft) => void; onSubmit: (e: React.FormEvent) => void }) {
  const categories: AssetCategory[] = ['LAPTOP', 'MOBILE', 'FURNITURE', 'VEHICLE', 'EQUIPMENT', 'ACCESS_CARD', 'OTHER'];
  const statuses: AssetStatus[] = ['AVAILABLE', 'ASSIGNED', 'UNDER_REPAIR', 'DISPOSED', 'LOST'];
  const conditions: AssetCondition[] = ['NEW', 'GOOD', 'FAIR', 'POOR'];

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Asset code" required>
          <input value={draft.assetCode}
            onChange={(e) => setDraft({ ...draft, assetCode: e.target.value })}
            className={inputClass} placeholder="e.g. LAP-2026-0042" required />
        </Field>
        <Field label="Name" required>
          <input value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={inputClass} placeholder='e.g. MacBook Pro 14"' required />
        </Field>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Category" required>
          <select value={draft.category}
            onChange={(e) => setDraft({ ...draft, category: e.target.value as AssetCategory })}
            className={inputClass}>
            {categories.map((c) => <option key={c} value={c}>{prettyStatus(c)}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select value={draft.status}
            onChange={(e) => setDraft({ ...draft, status: e.target.value as AssetStatus })}
            className={inputClass}>
            {statuses.map((s) => <option key={s} value={s}>{prettyStatus(s)}</option>)}
          </select>
        </Field>
        <Field label="Condition">
          <select value={draft.condition}
            onChange={(e) => setDraft({ ...draft, condition: e.target.value as AssetCondition })}
            className={inputClass}>
            {conditions.map((c) => <option key={c} value={c}>{prettyStatus(c)}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Brand"><input value={draft.brand}
          onChange={(e) => setDraft({ ...draft, brand: e.target.value })} className={inputClass} /></Field>
        <Field label="Model"><input value={draft.model}
          onChange={(e) => setDraft({ ...draft, model: e.target.value })} className={inputClass} /></Field>
        <Field label="Serial number"><input value={draft.serialNumber}
          onChange={(e) => setDraft({ ...draft, serialNumber: e.target.value })} className={inputClass} /></Field>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Purchase date"><input type="date" value={draft.purchaseDate}
          onChange={(e) => setDraft({ ...draft, purchaseDate: e.target.value })} className={inputClass} /></Field>
        <Field label="Purchase value (₹)" required>
          <input type="number" min="0" step="0.01" value={draft.purchaseValue}
            onChange={(e) => setDraft({ ...draft, purchaseValue: e.target.value })} className={inputClass} required />
        </Field>
        <Field label="Warranty expiry"><input type="date" value={draft.warrantyExpiry}
          onChange={(e) => setDraft({ ...draft, warrantyExpiry: e.target.value })} className={inputClass} /></Field>
      </div>
      <Field label="Location" required>
        <input value={draft.location}
          onChange={(e) => setDraft({ ...draft, location: e.target.value })} className={inputClass} required />
      </Field>
      <Field label="Description">
        <textarea rows={2} value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={inputClass} />
      </Field>
      <Field label="Notes">
        <textarea rows={2} value={draft.notes}
          onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className={inputClass} />
      </Field>
    </form>
  );
}

interface RowActions {
  isHR: boolean;
  onEdit: (a: AssetItem) => void;
  onAssign: (a: AssetItem) => void;
  onReturn: (a: AssetItem) => void;
  onDelete: (a: AssetItem) => void;
}

function AssetTable({ items, isHR, onEdit, onAssign, onReturn, onDelete }: { items: AssetItem[] } & RowActions) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  function onMouseDown(e: React.MouseEvent) {
    if (!wrapRef.current) return;
    isDragging.current = true;
    startX.current = e.pageX - wrapRef.current.offsetLeft;
    scrollLeft.current = wrapRef.current.scrollLeft;
    wrapRef.current.style.cursor = 'grabbing';
  }
  function onMouseMove(e: React.MouseEvent) {
    if (!isDragging.current || !wrapRef.current) return;
    e.preventDefault();
    const x = e.pageX - wrapRef.current.offsetLeft;
    wrapRef.current.scrollLeft = scrollLeft.current - (x - startX.current);
  }
  function onMouseUp() {
    isDragging.current = false;
    if (wrapRef.current) wrapRef.current.style.cursor = 'grab';
  }

  return (
    <div
      ref={wrapRef}
      className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent cursor-grab select-none"
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-stone-500 bg-stone-50/70 border-y border-stone-100">
            <th className="px-5 py-3">Asset</th>
            <th className="px-3 py-3">Category</th>
            <th className="px-3 py-3">Assigned to</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Warranty</th>
            <th className="px-3 py-3 text-right">Value</th>
            <th className="px-3 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((a, i) => (
            <AssetRow
              key={a.id}
              asset={a}
              rowIndex={i}
              isHR={isHR}
              onEdit={() => onEdit(a)}
              onAssign={() => onAssign(a)}
              onReturn={() => onReturn(a)}
              onDelete={() => onDelete(a)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AssetRow({ asset, rowIndex, isHR, onEdit, onAssign, onReturn, onDelete }: { asset: AssetItem; rowIndex: number } & Omit<RowActions, 'onEdit' | 'onAssign' | 'onReturn' | 'onDelete'> & { onEdit: () => void; onAssign: () => void; onReturn: () => void; onDelete: () => void }) {
  const Icon = CATEGORY_ICON[asset.category];
  const active = asset.assignments[0];
  const warrantyLabel = asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }) : '—';
  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: rowIndex * 0.03 }}
      className={cx(
        'hover:bg-brand-50/30 transition-colors cursor-default',
        rowIndex % 2 === 0 ? 'bg-white' : 'bg-stone-50/50',
      )}
    >
      <td className="px-5 py-3 border-b border-stone-100">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-sm flex-shrink-0">
            <Icon className="w-5 h-5 text-white" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-stone-900 truncate">{asset.name}</p>
            <p className="text-[11px] text-stone-400 truncate">
              {asset.assetCode}{asset.serialNumber ? ` · ${asset.serialNumber}` : ''}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 border-b border-stone-100"><Pill tone="sky">{prettyStatus(asset.category)}</Pill></td>
      <td className="px-3 py-3 border-b border-stone-100">
        {active ? (
          <div className="flex items-center gap-2 min-w-0">
            <Avatar name={`${active.employee.firstName} ${active.employee.lastName}`} size={28} />
            <div className="min-w-0">
              <p className="truncate text-stone-800 font-medium text-sm">
                {active.employee.firstName} {active.employee.lastName}
              </p>
              <p className="text-[11px] text-stone-400 truncate">{active.employee.employeeCode}</p>
            </div>
          </div>
        ) : <span className="text-stone-300">—</span>}
      </td>
      <td className="px-3 py-3 border-b border-stone-100"><Pill tone={STATUS_TONE[asset.status]}>{prettyStatus(asset.status)}</Pill></td>
      <td className="px-3 py-3 border-b border-stone-100 text-stone-500 whitespace-nowrap text-xs">{warrantyLabel}</td>
      <td className="px-3 py-3 border-b border-stone-100 text-stone-900 font-semibold whitespace-nowrap text-right">{formatINR(asset.purchaseValue)}</td>
      <td className="px-3 py-3 border-b border-stone-100 whitespace-nowrap">
        <div className="flex items-center gap-1 justify-end">
          {isHR && asset.status === 'ASSIGNED' && (
            <Button size="sm" variant="ghost" icon={ArrowUpFromLine} onClick={onReturn}>Return</Button>
          )}
          {isHR && (asset.status === 'AVAILABLE' || asset.status === 'UNDER_REPAIR') && (
            <Button size="sm" variant="ghost" icon={ArrowDownToLine} onClick={onAssign}>Assign</Button>
          )}
          {isHR && <Button size="sm" variant="ghost" icon={Edit2} onClick={onEdit}>Edit</Button>}
          {isHR && asset.status !== 'ASSIGNED' && <Button size="sm" variant="ghost" icon={Trash2} onClick={onDelete}>Delete</Button>}
        </div>
      </td>
    </motion.tr>
  );
}

function AssetMobileCard({ asset, isHR, onEdit, onAssign, onReturn, onDelete }: { asset: AssetItem } & Omit<RowActions, 'onEdit' | 'onAssign' | 'onReturn' | 'onDelete'> & { onEdit: () => void; onAssign: () => void; onReturn: () => void; onDelete: () => void }) {
  const Icon = CATEGORY_ICON[asset.category];
  const active = asset.assignments[0];
  return (
    <li className="px-4 py-4 hover:bg-stone-50/60 transition-colors">
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-sm flex-shrink-0">
          <Icon className="w-5 h-5 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-stone-900 text-sm truncate">{asset.name}</p>
              <p className="text-[11px] text-stone-400 truncate mt-0.5">{asset.assetCode}{asset.serialNumber ? ` · ${asset.serialNumber}` : ''}</p>
            </div>
            <Pill tone={STATUS_TONE[asset.status]}>{prettyStatus(asset.status)}</Pill>
          </div>
          <div className="flex items-center gap-2 mt-2.5 flex-wrap">
            <Pill tone="sky">{prettyStatus(asset.category)}</Pill>
            {active && (
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-600 bg-stone-100 rounded-full px-2 py-0.5">
                <Avatar name={`${active.employee.firstName} ${active.employee.lastName}`} size={16} />
                {active.employee.firstName} {active.employee.lastName}
              </span>
            )}
            <span className="text-xs text-stone-700 font-bold ml-auto">{formatINR(asset.purchaseValue)}</span>
          </div>
          {isHR && (
            <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-stone-100">
              {asset.status === 'ASSIGNED' && <Button size="sm" variant="ghost" icon={ArrowUpFromLine} onClick={onReturn}>Return</Button>}
              {(asset.status === 'AVAILABLE' || asset.status === 'UNDER_REPAIR') && <Button size="sm" variant="ghost" icon={ArrowDownToLine} onClick={onAssign}>Assign</Button>}
              <Button size="sm" variant="ghost" icon={Edit2} onClick={onEdit}>Edit</Button>
              {asset.status !== 'ASSIGNED' && <Button size="sm" variant="ghost" icon={Trash2} onClick={onDelete}>Delete</Button>}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function FilterChip({ active, onClick, tone = 'brand', children }: { active: boolean; onClick: () => void; tone?: AssetStatus | 'brand'; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-200 whitespace-nowrap',
        active
          ? STATUS_ACTIVE_CLS[tone]
          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300',
      )}
    >
      {children}
    </button>
  );
}

function prettyStatus(s: string) {
  return s.split('_').map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}
