'use client';

/**
 * Documents — full-stack file library wired to /api/hrms/documents.
 *
 * Notes:
 *  - fileUrl accepts a paste-in URL (upload pipeline not included).
 *  - Server-side enforces confidential gating; UI shows a Lock icon for
 *    confidential records and respects 403 from single-GET if accessed.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FolderOpen, FileText, FileSpreadsheet, FileArchive, ShieldCheck, Upload,
  Download, Search, Lock, Edit2, Trash2, Loader2,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, AlertTriangle,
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
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type DocCategory = 'HR_POLICY' | 'CONTRACT' | 'CERTIFICATE' | 'ID' | 'PAYSLIP' | 'TAX' | 'OTHER';

interface DocumentItem {
  id: string;
  employeeId: string;
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  category: DocCategory;
  tags: string[];
  confidential: boolean;
  accessibleBy: string[];
  uploadedBy: string;
  uploadedAt: string;
  expiresAt?: string | null;
  version: number;
  employee: {
    id: string; firstName: string; lastName: string; employeeCode: string; email: string;
    department?: { id: string; name: string } | null;
  };
}

interface DocumentListResponse extends ApiListResponse<DocumentItem> {
  stats?: {
    total: number;
    totalSizeBytes: number;
    confidential: number;
    expiringSoon: number;
    expired: number;
    categoryBreakdown: { category: string; count: number }[];
  };
}

interface LookupEmployee {
  id: string; firstName: string; lastName: string; employeeCode: string;
  department?: { name: string } | null;
}
interface LookupsResp { data: { employees: LookupEmployee[] }; }

const CATEGORY_TONE: Record<DocCategory, { tone: PillTone; grad: string }> = {
  HR_POLICY:   { tone: 'brand',   grad: 'from-brand-500 to-teal-600' },
  CONTRACT:    { tone: 'violet',  grad: 'from-violet-500 to-fuchsia-600' },
  CERTIFICATE: { tone: 'emerald', grad: 'from-emerald-500 to-green-600' },
  ID:          { tone: 'rose',    grad: 'from-pink-500 to-rose-600' },
  PAYSLIP:     { tone: 'sky',     grad: 'from-sky-500 to-indigo-600' },
  TAX:         { tone: 'amber',   grad: 'from-amber-500 to-orange-600' },
  OTHER:       { tone: 'stone',   grad: 'from-stone-400 to-stone-600' },
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

function iconForName(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.zip') || lower.endsWith('.rar')) return FileArchive;
  if (lower.endsWith('.xlsx') || lower.endsWith('.csv') || lower.endsWith('.xls')) return FileSpreadsheet;
  return FileText;
}

function humanSize(bytes: number) {
  if (!bytes) return '0 KB';
  const kb = bytes / 1024;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

interface CreateDraft {
  employeeId: string;
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: string;
  category: DocCategory;
  tags: string;
  confidential: boolean;
  expiresAt: string;
}

const EMPTY_CREATE: CreateDraft = {
  employeeId: '', name: '', fileUrl: '', fileType: 'pdf', fileSize: '102400',
  category: 'OTHER', tags: '', confidential: false, expiresAt: '',
};

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function DocumentsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<DocumentItem[]>([]);
  const [stats, setStats] = useState<DocumentListResponse['stats'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DocCategory>('all');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<DocumentItem | null>(null);
  const [editDraft, setEditDraft] = useState<CreateDraft | null>(null);
  const [deleting, setDeleting] = useState<DocumentItem | null>(null);

  const [createDraft, setCreateDraft] = useState<CreateDraft>(EMPTY_CREATE);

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
    setError(null);
    try {
      const r = await api.get<DocumentListResponse>('/api/hrms/documents', {
        page, limit: pageSize,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        search: query.trim() || undefined,
        includeStats: 'true',
      });
      setItems(r.data);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
    } catch (err) {
      const msg = (err as Error).message || 'Unknown error';
      toastError('Failed to load documents', msg);
      setItems([]);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, categoryFilter, query]);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { setPage(1); }, [categoryFilter, query, pageSize]);

  const isHR = role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';
  // Use the canonical permission check so the UI matches what the server will
  // actually accept and what `HRMS_ROLE_PERMISSIONS` advertises (MANAGER does
  // NOT have UPLOAD_DOCUMENTS; previously the UI exposed Upload buttons for
  // managers that the API would reject).
  const canUpload = hasHrmsPermission(role, 'UPLOAD_DOCUMENTS');

  // Create
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.employeeId || !createDraft.name || !createDraft.fileUrl) {
      toastError('Missing fields', 'Owner, name and file URL are required');
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<DocumentItem>>('/api/hrms/documents', {
        employeeId: createDraft.employeeId,
        name: createDraft.name,
        fileUrl: createDraft.fileUrl,
        fileType: createDraft.fileType || 'pdf',
        fileSize: parseInt(createDraft.fileSize || '0', 10),
        category: createDraft.category,
        tags: createDraft.tags ? createDraft.tags.split(',').map((s) => s.trim()).filter(Boolean) : [],
        confidential: createDraft.confidential,
        expiresAt: createDraft.expiresAt || null,
        uploadedBy: currentUserId,
      });
      toastSuccess('Document uploaded', createDraft.name);
      emitAudit({ action: 'CREATE', module: 'Documents', entityType: 'Document', description: `Uploaded ${createDraft.name}` });
      setCreating(false);
      setCreateDraft(EMPTY_CREATE);
      await fetchList();
    } catch (err) {
      toastError('Upload failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function openEdit(d: DocumentItem) {
    setEditing(d);
    setEditDraft({
      employeeId: d.employeeId,
      name: d.name,
      fileUrl: d.fileUrl,
      fileType: d.fileType,
      fileSize: String(d.fileSize),
      category: d.category,
      tags: (d.tags ?? []).join(', '),
      confidential: d.confidential,
      expiresAt: d.expiresAt ? d.expiresAt.slice(0, 10) : '',
    });
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editDraft) return;
    setSaving(true);
    try {
      await api.patch<ApiItemResponse<DocumentItem>>(`/api/hrms/documents/${editing.id}`, {
        name: editDraft.name,
        fileUrl: editDraft.fileUrl,
        fileType: editDraft.fileType,
        fileSize: parseInt(editDraft.fileSize || '0', 10),
        category: editDraft.category,
        tags: editDraft.tags ? editDraft.tags.split(',').map((s) => s.trim()).filter(Boolean) : [],
        confidential: editDraft.confidential,
        expiresAt: editDraft.expiresAt || null,
      });
      toastSuccess('Document updated', editing.name);
      emitAudit({ action: 'UPDATE', module: 'Documents', entityType: 'Document', entityId: editing.id, description: `Updated ${editing.name}` });
      setEditing(null);
      setEditDraft(null);
      await fetchList();
    } catch (err) {
      toastError('Update failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/documents/${deleting.id}`);
      toastSuccess('Document removed', deleting.name);
      emitAudit({ action: 'DELETE', module: 'Documents', entityType: 'Document', entityId: deleting.id, description: `Deleted ${deleting.name}` });
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  const categories: DocCategory[] = ['HR_POLICY', 'CONTRACT', 'CERTIFICATE', 'ID', 'PAYSLIP', 'TAX', 'OTHER'];
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    (stats?.categoryBreakdown ?? []).forEach((c) => map.set(c.category, c.count));
    return map;
  }, [stats]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('documents.eyebrow')}
        title={t('documents.title')}
        description={t('documents.description')}
        icon={FolderOpen}
        accent="amber"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Documents' }]}
        actions={
          canUpload ? (
            <Button variant="primary" size="md" icon={Upload} onClick={() => setCreating(true)}>Upload</Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total documents"  value={stats?.total ?? total}              icon={FileText}    accent="amber" />
        <StatCard label="Storage used"     value={humanSize(stats?.totalSizeBytes ?? 0)} icon={FileArchive} accent="brand" hint="Across visible scope" />
        <StatCard label="Confidential"     value={stats?.confidential ?? 0}            icon={ShieldCheck} accent="rose" />
        <StatCard label="Expired"          value={stats?.expired ?? 0}                 icon={AlertTriangle} accent="rose" />
      </div>

      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents by name, owner or tag…"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium placeholder:text-stone-400"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-thin scrollbar-thumb-brand-400 scrollbar-track-transparent">
          <CategoryChip
            active={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            label="All"
            count={stats?.total ?? total}
          />
          {categories.map((c) => (
            <CategoryChip
              key={c}
              active={categoryFilter === c}
              onClick={() => setCategoryFilter(c)}
              label={prettyStatus(c)}
              count={categoryCounts.get(c) ?? 0}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title={categoryFilter === 'all' ? 'All documents' : prettyStatus(categoryFilter)}
        description={loading ? 'Loading…' : `${total} document${total === 1 ? '' : 's'} · page ${page} of ${totalPages} · ${pageSize} per page`}
        padding="none"
        actions={
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 hidden sm:block">Per page</label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none transition cursor-pointer"
            >
              {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        }
      >
            {loading ? (
              <div className="space-y-3 p-4 sm:p-5">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
              </div>
            ) : error ? (
              <EmptyState
                icon={AlertTriangle}
                title="Couldn’t load documents"
                description={error}
                action={<Button variant="primary" onClick={fetchList}>Retry</Button>}
              />
            ) : items.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="No documents match"
                description={query || categoryFilter !== 'all' ? 'Try widening filters or clearing the search.' : 'Upload the first document to get started.'}
                action={canUpload ? <Button variant="primary" icon={Upload} onClick={() => setCreating(true)}>Upload</Button> : undefined}
              />
            ) : (
              <>
                {/* Desktop */}
                <DocsTable items={items} isHR={isHR} canEdit={canUpload} onEdit={openEdit} onDelete={setDeleting} />
                {/* Mobile */}
                <ul className="md:hidden divide-y divide-stone-100">
                  {items.map((d) => <DocMobile key={d.id} doc={d} canEdit={canUpload} isHR={isHR} onEdit={() => openEdit(d)} onDelete={() => setDeleting(d)} />)}
                </ul>
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-stone-100">
                    <p className="text-xs text-stone-500 whitespace-nowrap">
                      Showing <span className="font-semibold text-stone-700">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}</span> of {total}
                    </p>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" icon={ChevronsLeft} disabled={page === 1 || loading} onClick={() => setPage(1)} />
                      <Button variant="ghost" size="sm" icon={ChevronLeft} disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} />
                      <div className="hidden sm:flex items-center gap-1">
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
                      </div>
                      <span className="sm:hidden text-xs font-semibold text-stone-700 px-2">{page}/{totalPages}</span>
                      <Button variant="ghost" size="sm" icon={ChevronRight} disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} />
                      <Button variant="ghost" size="sm" icon={ChevronsRight} disabled={page >= totalPages || loading} onClick={() => setPage(totalPages)} />
                    </div>
                  </div>
                )}
              </>
            )}
      </SectionCard>

      {/* Create modal */}
      <Modal open={creating} onClose={() => setCreating(false)} title="Upload document"
        description="For this demo, paste a public URL. A real upload flow would target storage (S3/Blob)."
        icon={Upload} accent="amber" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading</> : 'Upload'}
            </Button>
          </>
        }
      >
        <DocForm draft={createDraft} setDraft={setCreateDraft} employees={employees} onSubmit={submitCreate} ownerLocked={false} />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => { setEditing(null); setEditDraft(null); }}
        title={editing ? `Edit · ${editing.name}` : 'Edit document'}
        icon={Edit2} accent="amber" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setEditing(null); setEditDraft(null); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitEdit} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving</> : 'Save changes'}
            </Button>
          </>
        }
      >
        {editDraft && (
          <DocForm draft={editDraft} setDraft={setEditDraft as (d: CreateDraft) => void} employees={employees} onSubmit={submitEdit} ownerLocked />
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title={deleting ? `Delete document "${deleting.name}"?` : 'Delete document?'}
        description="This permanently removes the file metadata."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function DocForm({
  draft, setDraft, employees, onSubmit, ownerLocked,
}: {
  draft: CreateDraft;
  setDraft: (d: CreateDraft) => void;
  employees: LookupEmployee[];
  onSubmit: (e: React.FormEvent) => void;
  ownerLocked: boolean;
}) {
  const categories: DocCategory[] = ['HR_POLICY', 'CONTRACT', 'CERTIFICATE', 'ID', 'PAYSLIP', 'TAX', 'OTHER'];
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Owner (employee)" required>
        <Combobox
          value={draft.employeeId}
          onChange={(v) => setDraft({ ...draft, employeeId: v })}
          options={employees.map((emp) => ({
            value: emp.id,
            label: `${emp.firstName} ${emp.lastName}`,
            description: `${emp.employeeCode}${emp.department?.name ? ' · ' + emp.department.name : ''}`,
          }))}
          placeholder="Search by name or code…"
          disabled={ownerLocked}
          clearable
        />
      </Field>
      <Field label="Document name" required>
        <input value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          className={inputClass} placeholder="e.g. Offer Letter - 2026.pdf" required />
      </Field>
      <Field label="File URL" required hint="A public or pre-signed URL pointing to the file">
        <input value={draft.fileUrl}
          onChange={(e) => setDraft({ ...draft, fileUrl: e.target.value })}
          className={inputClass} placeholder="https://…" required />
      </Field>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Category">
          <Combobox
            value={draft.category}
            onChange={(v) => setDraft({ ...draft, category: v as DocCategory })}
            options={categories.map((c) => ({ value: c, label: prettyStatus(c) }))}
            placeholder="Select category…"
          />
        </Field>
        <Field label="File type" hint="pdf, png, xlsx…">
          <input value={draft.fileType}
            onChange={(e) => setDraft({ ...draft, fileType: e.target.value })}
            className={inputClass} />
        </Field>
        <Field label="File size (bytes)">
          <input type="number" min="0" value={draft.fileSize}
            onChange={(e) => setDraft({ ...draft, fileSize: e.target.value })}
            className={inputClass} />
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Tags" hint="Comma-separated">
          <input value={draft.tags}
            onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
            className={inputClass} placeholder="onboarding, signed" />
        </Field>
        <Field label="Expires on">
          <input type="date" value={draft.expiresAt}
            onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
            className={inputClass} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-stone-700 cursor-pointer select-none">
        <input type="checkbox" checked={draft.confidential}
          onChange={(e) => setDraft({ ...draft, confidential: e.target.checked })}
          className="w-4 h-4 rounded border-stone-300 text-brand-600 focus:ring-2 focus:ring-brand-500/15 accent-brand-600" />
        Confidential — only HR &amp; the owner can view
      </label>
    </form>
  );
}

function DocsTable({
  items, isHR, canEdit, onEdit, onDelete,
}: {
  items: DocumentItem[];
  isHR: boolean;
  canEdit: boolean;
  onEdit: (d: DocumentItem) => void;
  onDelete: (d: DocumentItem) => void;
}) {
  const dragRef = useDragScroll<HTMLDivElement>();
  return (
    <div
      ref={dragRef}
      className="hidden md:block overflow-x-auto cursor-grab active:cursor-grabbing scrollbar-thin scrollbar-thumb-stone-300 scrollbar-track-transparent"
    >
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-stone-500 bg-stone-50/70 border-y border-stone-100">
            <th className="px-5 py-3">Name</th>
            <th className="px-3 py-3">Type</th>
            <th className="px-3 py-3">Owner</th>
            <th className="px-3 py-3">Size</th>
            <th className="px-3 py-3">Uploaded</th>
            <th className="px-3 py-3">Expires</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {items.map((d) => (
            <DocRow key={d.id} doc={d} isHR={isHR} canEdit={canEdit} onEdit={() => onEdit(d)} onDelete={() => onDelete(d)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CategoryChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all whitespace-nowrap',
        active
          ? 'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-500/20'
          : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300 hover:text-stone-800',
      )}
    >
      <span>{label}</span>
      <span
        className={cx(
          'text-[10px] font-bold px-1.5 py-0.5 rounded-md leading-none',
          active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500',
        )}
      >
        {count}
      </span>
    </button>
  );
}

function expiryBadge(expiresAt?: string | null): { tone: PillTone; label: string } | null {
  if (!expiresAt) return null;
  const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000);
  if (days < 0) return { tone: 'rose', label: `Expired ${Math.abs(days)}d ago` };
  if (days <= 60) return { tone: 'amber', label: `Expires in ${days}d` };
  return { tone: 'stone', label: new Date(expiresAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }) };
}

interface DocRowProps {
  doc: DocumentItem;
  isHR: boolean;
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function DocRow({ doc, isHR, canEdit, onEdit, onDelete }: DocRowProps) {
  const Icon = iconForName(doc.name);
  const tone = CATEGORY_TONE[doc.category];
  const exp = expiryBadge(doc.expiresAt);
  return (
    <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="odd:bg-stone-50/40 hover:bg-brand-50/40 transition-colors">
      <td className="px-5 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className={cx('w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center flex-shrink-0', tone.grad)}>
            <Icon className="w-4 h-4 text-white" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="font-semibold text-stone-900 truncate">{doc.name}</p>
              {doc.confidential && <Lock className="w-3 h-3 text-rose-500 flex-shrink-0" />}
            </div>
            <p className="text-[11px] text-stone-400 truncate">{doc.fileType.toUpperCase()} · v{doc.version}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3"><Pill tone={tone.tone}>{prettyStatus(doc.category)}</Pill></td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar name={`${doc.employee.firstName} ${doc.employee.lastName}`} size={26} />
          <div className="min-w-0">
            <p className="truncate text-stone-800 font-medium text-sm">{doc.employee.firstName} {doc.employee.lastName}</p>
            <p className="text-[11px] text-stone-400 truncate">{doc.employee.employeeCode}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 text-stone-500 whitespace-nowrap">{humanSize(doc.fileSize)}</td>
      <td className="px-3 py-3 text-stone-500 whitespace-nowrap text-xs">
        {new Date(doc.uploadedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}
      </td>
      <td className="px-3 py-3 whitespace-nowrap">{exp ? <Pill tone={exp.tone}>{exp.label}</Pill> : <span className="text-stone-300">—</span>}</td>
      <td className="px-3 py-3 whitespace-nowrap">
        <div className="flex items-center gap-1 justify-end">
          <a href={doc.fileUrl} target="_blank" rel="noreferrer"
             className="inline-flex items-center justify-center gap-1.5 font-semibold transition-all px-3 py-1.5 text-xs rounded-lg text-stone-700 hover:bg-stone-100">
            <Download className="w-4 h-4" /> Open
          </a>
          {canEdit && <Button size="sm" variant="ghost" icon={Edit2} onClick={onEdit}>Edit</Button>}
          {isHR && <Button size="sm" variant="ghost" icon={Trash2} onClick={onDelete}>Delete</Button>}
        </div>
      </td>
    </motion.tr>
  );
}

function DocMobile({ doc, isHR, canEdit, onEdit, onDelete }: DocRowProps) {
  const Icon = iconForName(doc.name);
  const tone = CATEGORY_TONE[doc.category];
  const exp = expiryBadge(doc.expiresAt);
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <span className={cx('w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center flex-shrink-0', tone.grad)}>
          <Icon className="w-4 h-4 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-stone-900 text-sm truncate">{doc.name}</p>
            {doc.confidential && <Pill tone="rose" icon={Lock}>Confidential</Pill>}
          </div>
          <p className="text-[11px] text-stone-400 truncate">{doc.employee.firstName} {doc.employee.lastName} · {doc.employee.employeeCode}</p>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Pill tone={tone.tone}>{prettyStatus(doc.category)}</Pill>
            <span className="text-[11px] text-stone-500">{humanSize(doc.fileSize)}</span>
            {exp && <Pill tone={exp.tone}>{exp.label}</Pill>}
          </div>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <a href={doc.fileUrl} target="_blank" rel="noreferrer"
               className="inline-flex items-center justify-center gap-1.5 font-semibold transition-all px-3 py-1.5 text-xs rounded-lg bg-white text-stone-800 border border-stone-200 hover:border-stone-300 hover:bg-stone-50">
              <Download className="w-4 h-4" /> Open
            </a>
            {canEdit && <Button size="sm" variant="ghost" icon={Edit2} onClick={onEdit}>Edit</Button>}
            {isHR && <Button size="sm" variant="ghost" icon={Trash2} onClick={onDelete}>Delete</Button>}
          </div>
        </div>
      </div>
    </li>
  );
}

function prettyStatus(s: string) {
  return s.split('_').map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}
