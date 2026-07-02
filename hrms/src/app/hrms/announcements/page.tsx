'use client';

import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Plus, Pin, Trash2, Edit2, Loader2, Info, AlertTriangle, PartyPopper, FileText, Zap, type LucideIcon } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: string;
  targetRoles: string;
  isPinned: boolean;
  publishedAt: string | null;
  expiresAt: string | null;
  createdById: string;
  createdAt: string;
}

const TYPE_META: Record<string, { Icon: LucideIcon; tone: PillTone; color: string }> = {
  INFO:          { Icon: Info,          tone: 'sky',     color: 'bg-sky-500/10 border-sky-500/20 text-sky-300' },
  WARNING:       { Icon: AlertTriangle, tone: 'amber',   color: 'bg-amber-500/10 border-amber-500/20 text-amber-300' },
  CELEBRATION:   { Icon: PartyPopper,   tone: 'emerald', color: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' },
  POLICY_UPDATE: { Icon: FileText,      tone: 'violet',  color: 'bg-violet-500/10 border-violet-500/20 text-violet-300' },
  URGENT:        { Icon: Zap,           tone: 'rose',    color: 'bg-rose-500/10 border-rose-500/20 text-rose-300' },
};

const AUDIENCE_OPTIONS = ['ALL', 'SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN', 'RECRUITER', 'MANAGER', 'EMPLOYEE'];

const BLANK = { title: '', content: '', type: 'INFO', targetRoles: 'ALL', isPinned: false, expiresAt: '' };

export default function AnnouncementsPage() {
  const { t } = useLocale();
  const typeLabel = useCallback((type: string) => t(`announcements.type.${type}`), [t]);
  const audienceLabel = useCallback((a: string) => t(`announcements.audience.${a}`), [t]);
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployeeId, setCurrentEmployeeId] = useState('');
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState<Announcement | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployeeId(e.id); });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ data: Announcement[] }>('/api/hrms/announcements', { limit: '100', ...(filterType && { type: filterType }) });
      setItems(res.data ?? []);
    } catch { toastError(t('announcements.toast.loadFailed')); }
    finally { setLoading(false); }
  }, [filterType, t]);

  useEffect(() => { load(); }, [load]);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_ANNOUNCEMENTS') : false;

  function openCreate() { setEditing(null); setForm(BLANK); setModal(true); }
  function openEdit(a: Announcement) {
    setEditing(a);
    setForm({ title: a.title, content: a.content, type: a.type, targetRoles: a.targetRoles, isPinned: a.isPinned, expiresAt: a.expiresAt?.slice(0, 10) ?? '' });
    setModal(true);
  }

  async function save() {
    if (!form.title.trim() || !form.content.trim()) return toastError(t('announcements.toast.required'));
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/api/hrms/announcements/${editing.id}`, { ...form, expiresAt: form.expiresAt || null });
        toastSuccess(t('announcements.toast.updated'));
      } else {
        await api.post('/api/hrms/announcements', { ...form, expiresAt: form.expiresAt || null, createdById: currentEmployeeId });
        toastSuccess(t('announcements.toast.published'));
      }
      setModal(false);
      load();
    } catch { toastError(t('announcements.toast.saveFailed')); }
    finally { setSaving(false); }
  }

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/announcements/${deleting.id}`);
      toastSuccess(t('announcements.toast.deleted'));
      setDeleting(null);
      load();
    } catch { toastError(t('announcements.toast.deleteFailed')); }
  }

  async function togglePin(a: Announcement) {
    try {
      await api.patch(`/api/hrms/announcements/${a.id}`, { isPinned: !a.isPinned });
      load();
    } catch { toastError(t('announcements.toast.updateFailed')); }
  }

  const pinned = items.filter(i => i.isPinned);
  const regular = items.filter(i => !i.isPinned);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('announcements.title')}
        description={t('announcements.description')}
        icon={Megaphone}
        actions={canManage ? <Button onClick={openCreate}><Plus className="w-4 h-4 mr-1" />{t('announcements.new')}</Button> : undefined}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label={t('common.total')} value={items.length} icon={Megaphone} accent="brand" />
        <StatCard label={t('announcements.pinned')} value={pinned.length} icon={Pin} accent="amber" />
        <StatCard label={t('announcements.urgent')} value={items.filter(i => i.type === 'URGENT').length} icon={Zap} accent="rose" />
        <StatCard label={t('announcements.policyUpdates')} value={items.filter(i => i.type === 'POLICY_UPDATE').length} icon={FileText} accent="violet" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'INFO', 'WARNING', 'CELEBRATION', 'POLICY_UPDATE', 'URGENT'].map(ft => (
          <button
            key={ft}
            onClick={() => setFilterType(ft)}
            className={cx('px-3 py-1 rounded-full text-xs font-medium transition-colors',
              filterType === ft ? 'bg-brand-500 text-white' : 'bg-white/5 text-zinc-400 hover:text-white')}
          >
            {ft ? typeLabel(ft) : t('announcements.all')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Megaphone} title={t('announcements.emptyTitle')} description={canManage ? t('announcements.emptyDescManage') : t('announcements.emptyDescView')} />
      ) : (
        <div className="space-y-4">
          {pinned.length > 0 && (
            <div>
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-1"><Pin className="w-3 h-3" /> {t('announcements.pinnedSection')}</p>
              <div className="space-y-3">{pinned.map(a => <AnnouncementCard key={a.id} ann={a} canManage={canManage} onEdit={() => openEdit(a)} onDelete={() => setDeleting(a)} onPin={() => togglePin(a)} />)}</div>
            </div>
          )}
          {regular.length > 0 && (
            <div>
              {pinned.length > 0 && <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3 mt-6">{t('announcements.latestSection')}</p>}
              <div className="space-y-3">{regular.map(a => <AnnouncementCard key={a.id} ann={a} canManage={canManage} onEdit={() => openEdit(a)} onDelete={() => setDeleting(a)} onPin={() => togglePin(a)} />)}</div>
            </div>
          )}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? t('announcements.editTitle') : t('announcements.new')} size="md">
        <div className="space-y-4">
          <Field label={t('common.title')} required><input className={inputClass} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder={t('announcements.form.titlePlaceholder')} /></Field>
          <Field label={t('announcements.form.contentLabel')} required>
            <textarea className={cx(inputClass, 'min-h-[100px] resize-y')} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder={t('announcements.form.contentPlaceholder')} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('common.type')}>
              <select className={inputClass} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {Object.keys(TYPE_META).map(k => <option key={k} value={k}>{typeLabel(k)}</option>)}
              </select>
            </Field>
            <Field label={t('announcements.form.audience')}>
              <select className={inputClass} value={form.targetRoles} onChange={e => setForm(f => ({ ...f, targetRoles: e.target.value }))}>
                {AUDIENCE_OPTIONS.map(a => <option key={a} value={a}>{audienceLabel(a)}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('announcements.form.expiresOn')}><input type="date" className={inputClass} value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} /></Field>
            <Field label={t('announcements.form.options')}>
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input type="checkbox" checked={form.isPinned} onChange={e => setForm(f => ({ ...f, isPinned: e.target.checked }))} className="rounded" />
                <span className="text-sm text-zinc-300">{t('announcements.form.pinToTop')}</span>
              </label>
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModal(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{editing ? t('common.update') : t('announcements.publish')}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title={t('announcements.deleteTitle')} description={t('announcements.deleteDesc', { title: deleting?.title || '' })} confirmLabel={t('common.delete')} destructive />
    </div>
  );
}

function AnnouncementCard({ ann, canManage, onEdit, onDelete, onPin }: {
  ann: Announcement; canManage: boolean;
  onEdit: () => void; onDelete: () => void; onPin: () => void;
}) {
  const { t } = useLocale();
  const cfg = TYPE_META[ann.type] ?? TYPE_META.INFO;
  return (
    <div className={cx('relative rounded-xl border p-4 transition-all', cfg.color)}>
      {ann.isPinned && <Pin className="absolute top-3 right-3 w-3.5 h-3.5 text-amber-400" />}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0"><cfg.Icon className="w-4 h-4" /></div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-white">{ann.title}</p>
            <Pill tone={cfg.tone}>{t(`announcements.type.${ann.type}`)}</Pill>
            {ann.targetRoles !== 'ALL' && <Pill tone="stone">{t(`announcements.audience.${ann.targetRoles}`)}</Pill>}
          </div>
          <p className="text-sm text-zinc-400 mt-1 leading-relaxed">{ann.content}</p>
          <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500">
            <span>{ann.publishedAt ? new Date(ann.publishedAt).toLocaleDateString() : t('announcements.draft')}</span>
            {ann.expiresAt && <span>{t('announcements.expires', { date: new Date(ann.expiresAt).toLocaleDateString() })}</span>}
          </div>
        </div>
        {canManage && (
          <div className="flex gap-1 shrink-0">
            <button onClick={onPin} className={cx('p-1.5 rounded-lg transition-colors', ann.isPinned ? 'text-amber-400 bg-amber-500/10' : 'text-zinc-500 hover:text-zinc-300')}><Pin className="w-3.5 h-3.5" /></button>
            <button onClick={onEdit} className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
            <button onClick={onDelete} className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
