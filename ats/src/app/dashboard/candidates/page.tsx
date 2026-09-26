'use client';

import { useMemo, useState, useEffect, useRef, useCallback, type MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  createColumnHelper,
  type ColumnFiltersState,
} from '@tanstack/react-table';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Plus, Search, Filter, MoreVertical, Mail, ChevronLeft, ChevronRight, ChevronDown,
  Columns3, LayoutList, FileSpreadsheet, FileText, Sparkles, Users, Star, FileText as FileTextIcon,
  MessageCircle, Phone, Trash2, Eye, Edit3, Send, Copy, Download,
  Linkedin, ExternalLink, RefreshCw, CheckCircle2, Settings2, X,
  CheckSquare, Square, SlidersHorizontal
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { required, email as validateEmail, minLength } from '@/lib/validation';
import { PermissionGate } from '@/components/PermissionGate';
import { CandidateCsvImport } from '@/components/dashboard/CandidateCsvImport';
import { CandidateFieldManager } from '@/components/dashboard/CandidateFieldManager';
import {
  type CandidateFieldOptions,
  type FieldOptionKind,
  loadFieldOptions,
  subscribeFieldOptions,
  formatExperienceBandLabel,
  statusLabelToStage,
} from '@/lib/candidate-field-options';

const COLUMNS_STORAGE_KEY = 'ats-candidates-columns-v1';
const FIT_SCORE_TOOLTIP =
  'Estimated from profile completeness. Open the profile for job skill match.';

function ActionDropdownPortal({
  isOpen,
  onClose,
  candidate,
  onCopy,
  onEdit,
  onDelete,
}: {
  isOpen: boolean;
  onClose: () => void;
  candidate: { id: string; name: string; email?: string; phone?: string };
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useLocale();
  const [position, setPosition] = useState<{ top?: number; bottom?: number; right: number }>({ right: 20 });
  const portalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const button = document.getElementById(`action-btn-${candidate.id}`);
      if (button) {
        const rect = button.getBoundingClientRect();
        const dropdownHeight = 320;
        const viewportHeight = window.innerHeight;
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

        let newPosition: { top?: number; bottom?: number; right: number };
        if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
          newPosition = {
            bottom: viewportHeight - rect.top + 8,
            right: window.innerWidth - rect.right,
          };
        } else {
          newPosition = {
            top: rect.bottom + 8,
            right: window.innerWidth - rect.right,
          };
        }
        setPosition(newPosition);
      }
    }
  }, [isOpen, candidate.id]);

  if (!isOpen) return null;

  const phoneDigits = (candidate.phone || '').replace(/\D/g, '');

  return createPortal(
    <>
      <div className="fixed inset-0 z-[190]" onClick={onClose} />
      <div
        ref={portalRef}
        className="fixed w-60 rounded-xl border border-stone-200 bg-white shadow-2xl z-[200] overflow-hidden"
        style={{
          ...(position.top !== undefined ? { top: position.top } : {}),
          ...(position.bottom !== undefined ? { bottom: position.bottom } : {}),
          right: Math.max(8, position.right),
          maxHeight: 'calc(100vh - 40px)',
          maxWidth: 'calc(100vw - 16px)',
        }}
      >
        <div className="px-4 py-3 bg-gradient-to-r from-brand-600 to-teal-600 rounded-t-xl">
          <p className="text-xs font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-white/80" />
            {t('candidates.actions.moreActions')}
          </p>
        </div>

        <div className="py-2">
          <div className="px-3">
            <p className="px-1 pb-1 pt-0.5 text-[10px] font-bold text-stone-400 uppercase tracking-widest">{t('candidates.actions.external')}</p>
            <a
              href={`https://linkedin.com/search/results/people/?keywords=${encodeURIComponent(candidate.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-3 px-2 py-2.5 hover:bg-sky-50 rounded-lg text-sm text-stone-700 transition-colors group"
            >
              <div className="w-7 h-7 rounded-lg bg-sky-100 flex items-center justify-center flex-shrink-0">
                <Linkedin className="w-3.5 h-3.5 text-[#0077b5]" />
              </div>
              <span className="flex-1 font-medium">{t('candidates.actions.linkedIn')}</span>
              <ExternalLink className="w-3 h-3 text-stone-300 group-hover:text-sky-500 flex-shrink-0" />
            </a>
            {phoneDigits ? (
              <a
                href={`tel:${phoneDigits}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-3 px-2 py-2.5 hover:bg-emerald-50 rounded-lg text-sm text-stone-700 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <span className="flex-1 font-medium">{t('candidates.actions.callPhone')}</span>
              </a>
            ) : null}
          </div>

          <div className="h-px bg-stone-100 mx-3 my-1.5" />

          <div className="px-3">
            <p className="px-1 pb-1 text-[10px] font-bold text-stone-400 uppercase tracking-widest">{t('candidates.actions.manage')}</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-blue-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Edit3 className="w-3.5 h-3.5 text-blue-600" />
              </div>
              <span className="font-medium">{t('candidates.actions.edit')}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopy();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-amber-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Copy className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <span className="font-medium">{t('candidates.actions.copyInfo')}</span>
            </button>
          </div>

          <PermissionGate permission="DELETE_CANDIDATE">
            <div className="border-t border-red-100 bg-gradient-to-r from-red-50/40 to-rose-50/40 mt-2 pt-0.5 rounded-b-xl">
              <div className="px-3 py-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-red-100/70 text-sm text-red-600 text-left transition-colors rounded-lg"
                >
                  <div className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  </div>
                  <span className="font-semibold">{t('candidates.actions.delete')}</span>
                </button>
              </div>
            </div>
          </PermissionGate>
        </div>
      </div>
    </>,
    document.body
  );
}

type CandidatesColumnId = 'candidate' | 'phone' | 'position' | 'experience' | 'source' | 'status' | 'fitScore' | 'actions';

const ALL_COLUMNS_VISIBLE: Record<CandidatesColumnId, boolean> = {
  candidate: true,
  phone: true,
  position: true,
  experience: true,
  source: true,
  status: true,
  fitScore: true,
  actions: true,
};

function loadColumnVisibility(): Record<CandidatesColumnId, boolean> {
  if (typeof window === 'undefined') return { ...ALL_COLUMNS_VISIBLE };
  try {
    const raw = localStorage.getItem(COLUMNS_STORAGE_KEY);
    if (!raw) return { ...ALL_COLUMNS_VISIBLE };
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    // Migrate legacy smartMatch key
    if (parsed.smartMatch !== undefined && parsed.fitScore === undefined) {
      parsed.fitScore = parsed.smartMatch;
    }
    return { ...ALL_COLUMNS_VISIBLE, ...parsed } as Record<CandidatesColumnId, boolean>;
  } catch {
    return { ...ALL_COLUMNS_VISIBLE };
  }
}

function saveColumnVisibility(vis: Record<CandidatesColumnId, boolean>) {
  try {
    localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(vis));
  } catch {
    // ignore
  }
}

const PER_PAGE = 8;
const statusColors: Record<string, string> = {
  Applied: 'bg-brand-100 text-brand-700',
  Screening: 'bg-warm-100 text-warm-700',
  Interview: 'bg-amber-100 text-amber-700',
  Offer: 'bg-emerald-100 text-emerald-700',
  Hired: 'bg-green-100 text-green-700',
  Joined: 'bg-brand-100 text-brand-700',
  Rejected: 'bg-red-100 text-red-700',
};

type Candidate = {
  id: string;
  name: string;
  email?: string;
  position?: string;
  experience?: number | null;
  source?: string;
  status?: string;
  createdAt?: string;
  phone?: string;
  skills?: string[];
  currentTitle?: string;
  fitScore?: number;
};

/** Profile completeness fit score 0–100. Redistributes if skills are absent from payload. */
function getFitScore(c: {
  email?: string;
  phone?: string;
  experience?: number | null;
  source?: string;
  position?: string;
  currentTitle?: string;
  skills?: string[];
}): number {
  const hasSkillsField = Array.isArray(c.skills);
  const checks: { ok: boolean; weight: number }[] = [
    { ok: !!(c.email && String(c.email).trim()), weight: 10 },
    { ok: !!(c.phone && String(c.phone).replace(/\D/g, '').length >= 7), weight: 15 },
    { ok: c.experience !== null && c.experience !== undefined && Number(c.experience) >= 0, weight: 15 },
    { ok: !!(c.source && String(c.source).trim()), weight: 10 },
    {
      ok: !!(
        (c.position && String(c.position).trim()) ||
        (c.currentTitle && String(c.currentTitle).trim())
      ),
      weight: 20,
    },
  ];
  if (hasSkillsField) {
    checks.push({ ok: (c.skills as string[]).length > 0, weight: 30 });
  } else {
    const sum = checks.reduce((s, x) => s + x.weight, 0);
    for (const ch of checks) {
      ch.weight = (ch.weight / sum) * 100;
    }
  }
  const score = checks.reduce((s, ch) => s + (ch.ok ? ch.weight : 0), 0);
  return Math.round(Math.min(100, Math.max(0, score)));
}

function phoneLooksValid(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7;
}

function mapApiCandidate(c: any): Candidate {
  const skills = Array.isArray(c.skills) ? c.skills : undefined;
  const mapped: Candidate = {
    id: String(c.id),
    name: c.name,
    email: c.email,
    position: c.position ?? c.currentTitle ?? '',
    experience: c.experience ?? null,
    source: c.source,
    status: c.status || 'Applied',
    createdAt: c.createdAt,
    phone: c.phone,
    skills,
    currentTitle: c.currentTitle ?? '',
  };
  mapped.fitScore = getFitScore(mapped);
  return mapped;
}

export default function CandidatesPage() {
  const { t } = useLocale();
  const toast = useToast();
  const [columnVisibility, setColumnVisibility] = useState<Record<CandidatesColumnId, boolean>>(ALL_COLUMNS_VISIBLE);
  const [columnsHydrated, setColumnsHydrated] = useState(false);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [columnsDropdownPos, setColumnsDropdownPos] = useState<{
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
    maxHeight?: number;
  }>({});
  const columnsButtonRef = useRef<HTMLButtonElement>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportMenuPos, setExportMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const exportButtonRef = useRef<HTMLButtonElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const tableDragRef = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: PER_PAGE });
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [fieldManagerOpen, setFieldManagerOpen] = useState(false);
  const [fieldManagerTab, setFieldManagerTab] = useState<FieldOptionKind>('sources');
  const [fieldManagerLock, setFieldManagerLock] = useState(true);
  const [fieldOptions, setFieldOptions] = useState<CandidateFieldOptions>(() => loadFieldOptions());
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formJobId, setFormJobId] = useState('');
  const [formExperience, setFormExperience] = useState('');
  const [formSource, setFormSource] = useState('LinkedIn');
  const [formStatus, setFormStatus] = useState('Applied');
  const [formPhone, setFormPhone] = useState('');
  const [formSkills, setFormSkills] = useState('');
  const [openJobs, setOpenJobs] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string; phone?: string; experience?: string }>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    skills: '',
    experience: '',
    source: '',
    status: '',
  });

  const [data, setData] = useState<Candidate[]>([]);
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState<Candidate | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editErrors, setEditErrors] = useState<{ name?: string; email?: string; phone?: string; experience?: string }>({});

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<Candidate | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filterDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipAutoFilterRef = useRef(true);
  const hadAdvancedFiltersRef = useRef(false);

  useEffect(() => {
    setColumnVisibility(loadColumnVisibility());
    setFieldOptions(loadFieldOptions());
    setColumnsHydrated(true);
    return subscribeFieldOptions(setFieldOptions);
  }, []);

  useEffect(() => {
    if (!addModalOpen && !fieldManagerOpen) return;
    setFieldOptions(loadFieldOptions());
  }, [addModalOpen, fieldManagerOpen]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (exportButtonRef.current?.contains(target)) return;
      if (exportMenuRef.current?.contains(target)) return;
      setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [exportMenuOpen]);

  const openExportMenu = () => {
    if (exportButtonRef.current) {
      const rect = exportButtonRef.current.getBoundingClientRect();
      const menuWidth = 220;
      const left = Math.min(
        Math.max(8, rect.right - menuWidth),
        window.innerWidth - menuWidth - 8,
      );
      setExportMenuPos({ top: rect.bottom + 8, left });
    }
    setExportMenuOpen((o) => !o);
  };

  const openFieldManager = (kind: FieldOptionKind, lock = true) => {
    setFieldManagerTab(kind);
    setFieldManagerLock(lock);
    setFieldManagerOpen(true);
  };

  const onTableMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = tableScrollRef.current;
    if (!el || e.button !== 0) return;
    // Don't start drag from interactive controls
    const target = e.target as HTMLElement;
    if (target.closest('a, button, input, select, textarea, label')) return;
    tableDragRef.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
    el.style.cursor = 'grabbing';
    el.style.userSelect = 'none';
  };

  const onTableMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = tableScrollRef.current;
    if (!el || !tableDragRef.current.active) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = x - tableDragRef.current.startX;
    el.scrollLeft = tableDragRef.current.scrollLeft - walk;
  };

  const endTableDrag = () => {
    const el = tableScrollRef.current;
    tableDragRef.current.active = false;
    if (el) {
      el.style.cursor = 'grab';
      el.style.userSelect = '';
    }
  };

  useEffect(() => {
    if (!columnsHydrated) return;
    saveColumnVisibility(columnVisibility);
  }, [columnVisibility, columnsHydrated]);

  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => setDebouncedSearch(globalFilter), 300);
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [globalFilter]);

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const all: Candidate[] = [];
      let page = 1;
      let pages = 1;
      do {
        const res = await fetch(`/api/candidates?limit=200&page=${page}`, {
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Failed');
        const json = await res.json();
        const list = json.candidates ?? json.candidatesList ?? [];
        all.push(...(Array.isArray(list) ? list : []).map(mapApiCandidate));
        pages = json.pagination?.pages ?? 1;
        page += 1;
      } while (page <= pages);
      setData(all);
    } catch {
      setData([]);
      toast.error(t('common.error') || 'Failed to load candidates');
    } finally {
      setLoading(false);
    }
    // toast/t intentionally omitted to avoid remount loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void fetchCandidates();
  }, [fetchCandidates]);

  useEffect(() => {
    if (!addModalOpen) return;
    fetch('/api/jobs', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        const jobs = (d.jobs || [])
          .filter((j: any) => String(j.status).toLowerCase() === 'active')
          .map((j: any) => ({ id: String(j.id), title: j.title as string }));
        setOpenJobs(jobs);
      })
      .catch(() => setOpenJobs([]));
  }, [addModalOpen]);

  const openEditModal = (candidate: Candidate) => {
    setEditFormData({ ...candidate });
    setEditErrors({});
    setEditModalOpen(true);
    setActionMenuOpen(null);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setEditFormData(null);
    setEditSubmitting(false);
    setEditErrors({});
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.id) return;
    const nameErr =
      required(editFormData.name, t('candidates.formName')) ||
      minLength(editFormData.name.trim(), 2, t('candidates.formName'));
    const emailErr = validateEmail(editFormData.email) || required(editFormData.email, t('candidates.formEmail'));
    const phoneVal = editFormData.phone?.trim() || '';
    const phoneErr = phoneVal && !phoneLooksValid(phoneVal) ? 'Enter a valid phone number (7+ digits)' : undefined;
    const expVal = editFormData.experience;
    const expErr =
      expVal !== null && expVal !== undefined && (Number.isNaN(Number(expVal)) || Number(expVal) < 0)
        ? 'Experience must be a non-negative number'
        : undefined;
    if (nameErr || emailErr || phoneErr || expErr) {
      setEditErrors({
        name: nameErr || undefined,
        email: emailErr || undefined,
        phone: phoneErr,
        experience: expErr,
      });
      return;
    }
    setEditSubmitting(true);
    try {
      const res = await fetch(`/api/candidates/${editFormData.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: editFormData.name.trim(),
          email: editFormData.email?.trim(),
          phone: phoneVal || null,
          source: editFormData.source,
          experience:
            editFormData.experience === null || editFormData.experience === undefined
              ? null
              : Number(editFormData.experience),
          currentTitle: editFormData.position?.trim() || editFormData.currentTitle?.trim() || null,
          position: editFormData.position?.trim() || undefined,
        }),
      });
      if (res.ok) {
        toast.success(t('toast.candidates.updated'));
        closeEditModal();
        fetchCandidates();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || t('toast.candidates.updateFailed'));
      }
    } catch {
      toast.error(t('toast.candidates.updateFailed'));
    } finally {
      setEditSubmitting(false);
    }
  };

  const openDeleteModal = (candidate: Candidate) => {
    setDeleteCandidate(candidate);
    setDeleteModalOpen(true);
    setActionMenuOpen(null);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDeleteCandidate(null);
    setDeleteSubmitting(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteCandidate?.id) return;
    setDeleteSubmitting(true);
    try {
      const res = await fetch(`/api/candidates/${deleteCandidate.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        toast.success(t('toast.candidates.deleted'));
        closeDeleteModal();
        fetchCandidates();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || t('toast.candidates.deleteFailed'));
      }
    } catch {
      toast.error(t('toast.candidates.deleteFailed'));
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const hasAdvancedFilters = Boolean(
    advancedFilters.skills ||
      advancedFilters.experience ||
      advancedFilters.source ||
      advancedFilters.status,
  );

  const applyAdvancedFilters = useCallback(
    async (opts?: { quiet?: boolean }) => {
      const hasAdv = Boolean(
        advancedFilters.skills ||
          advancedFilters.experience ||
          advancedFilters.source ||
          advancedFilters.status,
      );
      if (!hasAdv && !debouncedSearch.trim()) {
        await fetchCandidates();
        return;
      }
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (debouncedSearch.trim()) params.append('q', debouncedSearch.trim());
        if (advancedFilters.skills) params.append('skills', advancedFilters.skills);
        if (advancedFilters.experience) params.append('experience', advancedFilters.experience);
        if (advancedFilters.source) params.append('source', advancedFilters.source);
        if (advancedFilters.status) {
          const stage = statusLabelToStage(advancedFilters.status);
          if (stage) params.append('stage', stage);
        }

        const res = await fetch(`/api/candidates/search?${params}`, { credentials: 'include' });
        const data = await res.json();
        const list = data.candidates || [];
        let mapped: Candidate[] = list.map(mapApiCandidate);
        // Custom status labels that don't map to a pipeline stage: filter by display label
        if (advancedFilters.status && !statusLabelToStage(advancedFilters.status)) {
          const needle = advancedFilters.status.toLowerCase();
          mapped = mapped.filter((c) => (c.status || '').toLowerCase() === needle);
        }
        setData(mapped);
        setPagination((p) => ({ ...p, pageIndex: 0 }));
        if (!opts?.quiet) {
          toast.success(
            t('toast.candidates.searchApplied'),
            t('toast.candidates.searchResults', { count: String(mapped.length) }),
          );
        }
      } catch {
        toast.error(t('toast.candidates.searchFailed'), t('toast.candidates.searchFailedDesc'));
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [advancedFilters, debouncedSearch, fetchCandidates],
  );

  const applyAdvancedFiltersRef = useRef(applyAdvancedFilters);
  applyAdvancedFiltersRef.current = applyAdvancedFilters;

  // Auto-apply advanced filters; restore full list when the last advanced filter is cleared
  useEffect(() => {
    if (skipAutoFilterRef.current) {
      skipAutoFilterRef.current = false;
      hadAdvancedFiltersRef.current = hasAdvancedFilters;
      return;
    }
    if (filterDebounceRef.current) clearTimeout(filterDebounceRef.current);
    filterDebounceRef.current = setTimeout(() => {
      if (hasAdvancedFilters) {
        hadAdvancedFiltersRef.current = true;
        void applyAdvancedFiltersRef.current({ quiet: true });
        return;
      }
      if (hadAdvancedFiltersRef.current) {
        hadAdvancedFiltersRef.current = false;
        void fetchCandidates();
      }
    }, 300);
    return () => {
      if (filterDebounceRef.current) clearTimeout(filterDebounceRef.current);
    };
  }, [
    advancedFilters.skills,
    advancedFilters.experience,
    advancedFilters.source,
    advancedFilters.status,
    debouncedSearch,
    hasAdvancedFilters,
    fetchCandidates,
  ]);

  const filteredData = useMemo(() => {
    let rows = data;
    if (!hasAdvancedFilters && debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase().trim();
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.position && c.position.toLowerCase().includes(q)) ||
          (c.source && c.source.toLowerCase().includes(q)) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.phone && c.phone.toLowerCase().includes(q)),
      );
    }
    return rows;
  }, [data, debouncedSearch, hasAdvancedFilters]);

  const pageCount = Math.max(1, Math.ceil(filteredData.length / pagination.pageSize));
  const safePageIndex = Math.min(pagination.pageIndex, pageCount - 1);
  const pageStart = safePageIndex * pagination.pageSize;
  const pageData = useMemo(
    () => filteredData.slice(pageStart, pageStart + pagination.pageSize),
    [filteredData, pageStart, pagination.pageSize],
  );

  const columnHelper = createColumnHelper<Candidate>();

  const columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        id: 'candidate',
        header: () => t('candidates.candidate'),
        cell: ({ row }) => (
          <Link href={`/dashboard/candidates/${row.original.id}`} className="flex items-center gap-3 group">
            <motion.div
              layoutId={`candidate-avatar-${row.original.id}`}
              whileHover={{ scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center font-bold text-brand-700 text-sm border border-brand-200/50"
            >
              {row.original.name[0]}
            </motion.div>
            <div>
              <p className="font-semibold text-stone-900 group-hover:text-brand-600">{row.original.name}</p>
              <p className="text-xs text-stone-500 mt-0.5">{row.original.email || '—'}</p>
            </div>
          </Link>
        ),
      }),
      columnHelper.accessor('phone', { id: 'phone', header: () => t('candidates.phone') || 'Phone' }),
      columnHelper.accessor('position', { id: 'position', header: () => t('candidates.position') }),
      columnHelper.accessor('experience', { id: 'experience', header: () => t('candidates.experience') || 'Experience' }),
      columnHelper.accessor('source', { id: 'source', header: () => t('candidates.source') }),
      columnHelper.accessor('status', { id: 'status', header: () => t('candidates.status') }),
      columnHelper.accessor((row) => row.fitScore ?? 0, {
        id: 'fitScore',
        header: () => t('candidates.fitScore') || t('candidates.smartMatch') || 'Fit score',
      }),
      columnHelper.display({ id: 'actions', header: () => null, cell: () => null }),
    ],
    // columnHelper is stable enough for display-only column defs
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      columnFilters,
      globalFilter: debouncedSearch,
      columnVisibility: columnVisibility as Record<string, boolean>,
      pagination,
    },
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: (updater) => setPagination((prev) => (typeof updater === 'function' ? updater(prev) : prev)),
    onColumnVisibilityChange: () => {},
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  void table;

  const exportDate = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const exportExcel = () => {
    const headers = [
      'Name',
      'Email',
      'Phone',
      'Position',
      'Experience',
      'Source',
      'Status',
      'Fit score',
    ];
    const escapeCsv = (value: unknown) => {
      const s = String(value ?? '');
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const rows = filteredData.map((c) => [
      c.name,
      c.email ?? '',
      c.phone ?? '',
      c.position ?? '',
      c.experience !== null && c.experience !== undefined ? String(c.experience) : '',
      c.source ?? '',
      c.status ?? '',
      String(c.fitScore ?? 0),
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candidates-export-${exportDate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('toast.candidates.exportSuccess') || 'Export completed', t('candidates.exportCSVDone') || 'CSV downloaded.');
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const rows = filteredData.map((c) => [
      c.name ?? '',
      c.email ?? '',
      c.phone ?? '',
      c.position ?? '',
      c.experience !== null && c.experience !== undefined ? String(c.experience) : '',
      c.source ?? '',
      c.status ?? '',
      `${c.fitScore ?? 0}%`,
    ]);
    autoTable(doc, {
      head: [['Name', 'Email', 'Phone', 'Position', 'Experience', 'Source', 'Status', 'Fit score']],
      body: rows,
      theme: 'striped',
      headStyles: { fillColor: [13, 148, 136] },
    });
    doc.save(`candidates-export-${exportDate()}.pdf`);
    toast.success(t('candidates.exportExcelSuccess'), t('candidates.exportPDFDone'));
  };

  const columnIds: { id: CandidatesColumnId; label: string }[] = [
    { id: 'candidate', label: t('candidates.candidate') },
    { id: 'phone', label: t('candidates.phone') || 'Phone' },
    { id: 'position', label: t('candidates.position') },
    { id: 'experience', label: t('candidates.experience') || 'Experience' },
    { id: 'source', label: t('candidates.source') },
    { id: 'status', label: t('candidates.status') },
    { id: 'fitScore', label: t('candidates.fitScore') || 'Fit score' },
    { id: 'actions', label: t('candidates.actions') },
  ];

  const thClass =
    'text-left py-3 px-3 text-xs font-bold text-stone-600 uppercase tracking-wider border border-stone-200 bg-stone-50 whitespace-nowrap';
  const tdClass = 'py-3 px-3 text-sm border border-stone-200 align-middle';

  const clearChip = (key: keyof typeof advancedFilters) => {
    setAdvancedFilters((prev) => ({ ...prev, [key]: '' }));
  };

  const activeChips: { key: keyof typeof advancedFilters; label: string; value: string }[] = [];
  if (advancedFilters.source) activeChips.push({ key: 'source', label: 'Source', value: advancedFilters.source });
  if (advancedFilters.status) activeChips.push({ key: 'status', label: 'Status', value: advancedFilters.status });
  if (advancedFilters.experience) {
    activeChips.push({
      key: 'experience',
      label: 'Experience',
      value: formatExperienceBandLabel(advancedFilters.experience),
    });
  }
  if (advancedFilters.skills) activeChips.push({ key: 'skills', label: 'Skills', value: advancedFilters.skills });

  const openColumnsMenu = () => {
    if (columnsButtonRef.current) {
      const rect = columnsButtonRef.current.getBoundingClientRect();
      const dropdownWidth = 240;
      const estimatedHeight = 360;
      const margin = 8;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const pos: typeof columnsDropdownPos = {};

      // Prefer opening below; only flip up when there is clearly more room above
      if (spaceBelow < 220 && spaceAbove > spaceBelow) {
        const maxH = Math.min(estimatedHeight, spaceAbove);
        pos.bottom = viewportHeight - rect.top + 8;
        pos.maxHeight = maxH;
      } else {
        const maxH = Math.min(estimatedHeight, Math.max(180, spaceBelow));
        pos.top = Math.min(rect.bottom + 8, viewportHeight - maxH - margin);
        pos.maxHeight = maxH;
      }

      const preferredLeft = rect.right - dropdownWidth;
      pos.left = Math.min(
        Math.max(margin, preferredLeft),
        viewportWidth - dropdownWidth - margin,
      );
      setColumnsDropdownPos(pos);
    }
    setColumnsOpen((o) => !o);
  };

  return (
    <div className="space-y-3">
      <PageHeader
        icon={Users}
        title={t('candidates.title')}
        subtitle={loading ? '...' : `${data.length} ${t('candidates.totalCount')}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <PermissionGate permission="CREATE_CANDIDATE">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setCsvImportOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl font-semibold border-2 border-stone-200 bg-white text-stone-700 hover:border-brand-300 transition-all"
            >
              <FileSpreadsheet className="w-5 h-5 text-brand-600" />
              Import
            </motion.button>
          </PermissionGate>
          <div className="relative">
            <button
              ref={exportButtonRef}
              type="button"
              onClick={openExportMenu}
              className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl font-semibold border-2 border-stone-200 bg-white text-stone-700 hover:border-brand-300 transition-all"
              aria-expanded={exportMenuOpen}
              aria-haspopup="menu"
            >
              <Download className="w-5 h-5 text-brand-600" />
              Export
              <ChevronDown className={`w-4 h-4 text-stone-500 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {exportMenuOpen &&
              createPortal(
                <div
                  ref={exportMenuRef}
                  role="menu"
                  className="fixed z-[200] w-52 rounded-xl border border-stone-200 bg-white shadow-2xl overflow-hidden"
                  style={{ top: exportMenuPos.top, left: exportMenuPos.left }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      exportExcel();
                      setExportMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors text-left"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    Export as CSV
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      exportPDF();
                      setExportMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-red-50 hover:text-red-800 transition-colors text-left"
                  >
                    <FileText className="w-4 h-4 text-red-600" />
                    Export as PDF
                  </button>
                </div>,
                document.body,
              )}
          </div>
          <Link
            href="/dashboard/skills?section=lists"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold border-2 border-stone-200 bg-white text-stone-700 text-sm hover:border-brand-300"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Field library
          </Link>
          <PermissionGate permission="CREATE_CANDIDATE">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setAddModalOpen(true)}
              className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 via-teal-600 to-brand-700 text-white shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all"
            >
              <Plus className="w-5 h-5" />
              {t('candidates.addCandidate')}
            </motion.button>
          </PermissionGate>
        </div>
      </PageHeader>

      <CandidateCsvImport
        open={csvImportOpen}
        onClose={() => setCsvImportOpen(false)}
        onImported={() => {
          setCsvImportOpen(false);
          void fetchCandidates();
        }}
      />

      <CandidateFieldManager
        open={fieldManagerOpen}
        onClose={() => setFieldManagerOpen(false)}
        initialTab={fieldManagerTab}
        lockTab={fieldManagerLock}
        onChange={(opts) => {
          setFieldOptions(opts);
          if (opts.sources.length && !opts.sources.includes(formSource)) {
            setFormSource(opts.sources[0]);
          }
          if (opts.statuses.length && !opts.statuses.includes(formStatus)) {
            setFormStatus(opts.statuses[0]);
          }
        }}
      />

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] min-h-[320px]">
        <div className="p-4 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={t('candidates.searchPlaceholder')}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold border-2 transition-all text-sm ${
                showAdvancedFilters
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-stone-200 hover:border-brand-300 hover:bg-brand-50/50 text-stone-700'
              }`}
            >
              <Filter className="w-4 h-4" />
              {t('candidates.filters') || 'Filters'}
            </motion.button>

            {/* View: table list + column visibility */}
            <div className="inline-flex items-center rounded-xl border-2 border-stone-200 p-0.5 bg-white">
              <button
                type="button"
                title="Table view"
                aria-label="Table view"
                onClick={() => {
                  setColumnVisibility(ALL_COLUMNS_VISIBLE);
                  setColumnsOpen(false);
                }}
                className={`p-2.5 rounded-lg transition-colors ${
                  !columnsOpen ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                <LayoutList className="w-4 h-4" />
              </button>
              <button
                ref={columnsButtonRef}
                type="button"
                title="Column visibility"
                aria-label="Column visibility"
                onClick={openColumnsMenu}
                className={`p-2.5 rounded-lg transition-colors ${
                  columnsOpen ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Columns3 className="w-4 h-4" />
              </button>
            </div>

            {columnsOpen &&
              createPortal(
                <>
                  <div className="fixed inset-0 z-[190]" onClick={() => setColumnsOpen(false)} />
                  <div
                    className="fixed z-[200] w-60 rounded-xl border border-stone-200 bg-white shadow-2xl flex flex-col"
                    style={{
                      ...(columnsDropdownPos.top !== undefined ? { top: columnsDropdownPos.top } : {}),
                      ...(columnsDropdownPos.bottom !== undefined ? { bottom: columnsDropdownPos.bottom } : {}),
                      ...(columnsDropdownPos.left !== undefined ? { left: columnsDropdownPos.left } : {}),
                      ...(columnsDropdownPos.right !== undefined ? { right: columnsDropdownPos.right } : {}),
                      maxHeight: columnsDropdownPos.maxHeight
                        ? `${columnsDropdownPos.maxHeight}px`
                        : 'min(420px, calc(100vh - 24px))',
                      maxWidth: 'calc(100vw - 16px)',
                    }}
                  >
                    <div className="px-4 py-3 bg-gradient-to-r from-brand-600 to-teal-600 flex items-center justify-between gap-2 flex-shrink-0">
                      <p className="text-xs font-semibold text-white flex items-center gap-2">
                        <Columns3 className="w-3.5 h-3.5 text-white/80" />
                        {t('candidates.columns')}
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Select all columns"
                          aria-label="Select all columns"
                          onClick={() => setColumnVisibility(ALL_COLUMNS_VISIBLE)}
                          className="p-1.5 rounded-lg text-white/90 hover:bg-white/15 transition-colors"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Clear all columns"
                          aria-label="Clear all columns"
                          onClick={() => {
                            setColumnVisibility((prev) => {
                              const next = { ...prev };
                              (Object.keys(next) as CandidatesColumnId[]).forEach((id) => {
                                next[id] = id === 'candidate' || id === 'actions';
                              });
                              return next;
                            });
                          }}
                          className="p-1.5 rounded-lg text-white/90 hover:bg-white/15 transition-colors"
                        >
                          <Square className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div
                      className="py-1.5 overflow-y-auto flex-1 min-h-0"
                      style={{
                        maxHeight: columnsDropdownPos.maxHeight
                          ? Math.max(120, columnsDropdownPos.maxHeight - 110)
                          : 280,
                      }}
                    >
                      {columnIds.map(({ id, label }) => (
                        <label
                          key={id}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-stone-50 cursor-pointer group"
                        >
                          <div
                            className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                              columnVisibility[id]
                                ? 'bg-brand-500 border-brand-500'
                                : 'border-stone-300 group-hover:border-brand-400'
                            }`}
                          >
                            {columnVisibility[id] && (
                              <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 10 8">
                                <path
                                  d="M1 4l2.5 2.5L9 1"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                            <input
                              type="checkbox"
                              checked={columnVisibility[id]}
                              onChange={() => {
                                setColumnVisibility((prev) => {
                                  const next = { ...prev, [id]: !prev[id] };
                                  if (Object.values(next).every((v) => !v)) next[id] = true;
                                  return next;
                                });
                              }}
                              className="sr-only"
                            />
                          </div>
                          <span
                            className={`text-sm font-medium transition-colors ${
                              columnVisibility[id] ? 'text-stone-900' : 'text-stone-500'
                            }`}
                          >
                            {label}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="px-4 py-3 border-t border-stone-100 bg-stone-50/50 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setColumnVisibility(ALL_COLUMNS_VISIBLE)}
                        className="w-full py-2 rounded-lg text-xs font-semibold text-brand-600 hover:bg-brand-50 border border-brand-200 transition-colors"
                      >
                        Reset to default
                      </button>
                    </div>
                  </div>
                </>,
                document.body,
              )}
          </div>
        </div>

        {showAdvancedFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="px-4 sm:px-6 py-4 border-b border-stone-100 bg-gradient-to-r from-brand-50/50 to-stone-50"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Skills</label>
                <input
                  type="text"
                  placeholder="React, Node.js, Python..."
                  value={advancedFilters.skills}
                  onChange={(e) => setAdvancedFilters({ ...advancedFilters, skills: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wide">Experience</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openFieldManager('experienceBands')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      Manage
                    </button>
                    <Link href="/dashboard/skills?section=lists&tab=experienceBands" className="text-xs font-semibold text-stone-500 hover:text-brand-700">
                      Library
                    </Link>
                  </div>
                </div>
                <PremiumSelect
                  value={advancedFilters.experience}
                  onChange={(v) => setAdvancedFilters({ ...advancedFilters, experience: v })}
                  options={fieldOptions.experienceBands.map((b) => ({
                    value: b,
                    label: formatExperienceBandLabel(b),
                  }))}
                  allowEmpty
                  emptyLabel="Any experience"
                  placeholder="Any experience"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Source</label>
                <PremiumSelect
                  value={advancedFilters.source}
                  onChange={(v) => setAdvancedFilters({ ...advancedFilters, source: v })}
                  options={fieldOptions.sources.map((s) => ({ value: s, label: s }))}
                  allowEmpty
                  emptyLabel="All sources"
                  placeholder="All sources"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Status</label>
                <PremiumSelect
                  value={advancedFilters.status}
                  onChange={(v) => setAdvancedFilters({ ...advancedFilters, status: v })}
                  options={fieldOptions.statuses.map((s) => ({ value: s, label: s }))}
                  allowEmpty
                  emptyLabel="All stages"
                  placeholder="All stages"
                />
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => clearChip(chip.key)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 transition-colors"
                  >
                    <span className="text-stone-500 font-medium">{chip.label}:</span>
                    {chip.value}
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => void applyAdvancedFilters()}
                className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 transition-colors"
              >
                Apply Filters
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setAdvancedFilters({ skills: '', experience: '', source: '', status: '' });
                  setGlobalFilter('');
                  setDebouncedSearch('');
                  void fetchCandidates();
                }}
                className="px-4 py-2 border border-stone-300 text-stone-600 rounded-lg text-sm font-medium hover:bg-stone-50 transition-colors"
              >
                Clear
              </motion.button>
            </div>
          </motion.div>
        )}

        {loading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-10 bg-stone-100 rounded-lg w-full" />
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-14 bg-stone-50 rounded-lg w-full" />
            ))}
          </div>
        ) : (
          <>
            <div
              ref={tableScrollRef}
              className="overflow-x-auto p-3 sm:p-4 cursor-grab"
              style={{ WebkitOverflowScrolling: 'touch' }}
              onMouseDown={onTableMouseDown}
              onMouseMove={onTableMouseMove}
              onMouseUp={endTableDrag}
              onMouseLeave={endTableDrag}
            >
              <table className="w-full border-collapse" style={{ minWidth: '960px' }}>
                <thead>
                  <tr>
                    {columnVisibility.candidate && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.candidate')}
                        </span>
                      </th>
                    )}
                    {columnVisibility.phone && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.phone') || 'Phone'}
                        </span>
                      </th>
                    )}
                    {columnVisibility.position && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <FileTextIcon className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.position')}
                        </span>
                      </th>
                    )}
                    {columnVisibility.experience && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <Star className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.experience') || 'Experience'}
                        </span>
                      </th>
                    )}
                    {columnVisibility.source && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <ExternalLink className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.source')}
                        </span>
                      </th>
                    )}
                    {columnVisibility.status && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.status') || 'Status'}
                        </span>
                      </th>
                    )}
                    {columnVisibility.fitScore && (
                      <th className={thClass} title={FIT_SCORE_TOOLTIP}>
                        <span className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          {t('candidates.fitScore') || 'Fit score'}
                        </span>
                      </th>
                    )}
                    {columnVisibility.actions && (
                      <th className={thClass}>
                        <span className="flex items-center gap-2">
                          <MoreVertical className="w-3.5 h-3.5 text-brand-600" />
                          {t('candidates.actions') || 'Actions'}
                        </span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {pageData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={Object.values(columnVisibility).filter(Boolean).length}
                        className={`${tdClass} py-16 text-center`}
                      >
                        <p className="text-stone-600 font-semibold">
                          {data.length === 0
                            ? t('common.noRecordFound') ?? 'No record found.'
                            : t('candidates.noMatchSearch') ?? 'No candidates match your search.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    pageData.map((c) => (
                      <tr
                        key={c.id}
                        className="hover:bg-stone-50/80 transition-colors"
                      >
                        {columnVisibility.candidate && (
                          <td className={tdClass}>
                            <div className="flex items-center gap-3">
                              <span className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center font-bold text-brand-700 text-sm border border-brand-200/50 flex-shrink-0">
                                {c.name[0]}
                              </span>
                              <div className="min-w-0">
                                <Link
                                  href={`/dashboard/candidates/${c.id}`}
                                  className="font-semibold text-stone-900 text-sm truncate block hover:text-brand-600 hover:underline underline-offset-2"
                                >
                                  {c.name}
                                </Link>
                                <p className="text-xs text-stone-500 truncate mt-0.5">{c.email || '—'}</p>
                              </div>
                            </div>
                          </td>
                        )}
                        {columnVisibility.phone && (
                          <td className={`${tdClass} text-stone-600`}>{c.phone || '—'}</td>
                        )}
                        {columnVisibility.position && (
                          <td className={`${tdClass} font-medium text-stone-600`}>{c.position || '—'}</td>
                        )}
                        {columnVisibility.experience && (
                          <td className={tdClass}>
                            {c.experience !== null && c.experience !== undefined ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                {c.experience} {c.experience === 1 ? 'year' : 'years'}
                              </span>
                            ) : (
                              <span className="text-stone-400">—</span>
                            )}
                          </td>
                        )}
                        {columnVisibility.source && (
                          <td className={`${tdClass} text-stone-500`}>{c.source || '—'}</td>
                        )}
                        {columnVisibility.status && (
                          <td className={tdClass}>
                            <span
                              className={`inline-flex px-2.5 py-1 rounded-md text-xs font-semibold ${
                                c.status && statusColors[c.status]
                                  ? statusColors[c.status]
                                  : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {c.status ?? ''}
                            </span>
                          </td>
                        )}
                        {columnVisibility.fitScore && (
                          <td className={tdClass}>
                            <span
                              title={FIT_SCORE_TOOLTIP}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold cursor-help ${
                                (c.fitScore ?? 0) >= 85
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : (c.fitScore ?? 0) >= 70
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-stone-100 text-stone-600'
                              }`}
                            >
                              {c.fitScore ?? 0}%
                            </span>
                          </td>
                        )}
                        {columnVisibility.actions && (
                          <td className={tdClass} onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-start gap-1">
                              <Link
                                href={`/dashboard/candidates/${c.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="w-9 h-9 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center transition-all hover:scale-105"
                                title={t('candidates.actions.viewProfile')}
                              >
                                <Eye className="w-4 h-4" />
                              </Link>

                              <button
                                type="button"
                                disabled={!c.email}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!c.email) return;
                                  setSelectedCandidate(c);
                                  setEmailModalOpen(true);
                                }}
                                className="w-9 h-9 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-600 flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed"
                                title={c.email ? t('candidates.actions.sendEmail') : 'No email on file'}
                              >
                                <Mail className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                disabled={!c.phone || !phoneLooksValid(c.phone)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const digits = (c.phone || '').replace(/\D/g, '');
                                  if (!digits) {
                                    toast.error('Add a phone number first');
                                    return;
                                  }
                                  window.open(`https://wa.me/${digits}`, '_blank', 'noopener,noreferrer');
                                }}
                                className="w-9 h-9 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed"
                                title={
                                  c.phone && phoneLooksValid(c.phone)
                                    ? t('candidates.actions.whatsApp')
                                    : 'No phone on file'
                                }
                              >
                                <MessageCircle className="w-4 h-4" />
                              </button>

                              <button
                                id={`action-btn-${c.id}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActionMenuOpen(actionMenuOpen === c.id ? null : c.id);
                                }}
                                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:scale-105 ${
                                  actionMenuOpen === c.id
                                    ? 'bg-stone-800 text-white'
                                    : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                                }`}
                                title={t('candidates.actions.moreActions')}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              <ActionDropdownPortal
                                isOpen={actionMenuOpen === c.id}
                                onClose={() => setActionMenuOpen(null)}
                                candidate={c}
                                onCopy={() => {
                                  navigator.clipboard.writeText(
                                    `${c.name} - ${c.email || t('candidates.noEmail')}`,
                                  );
                                  toast.success(t('toast.candidates.copied'));
                                }}
                                onEdit={() => openEditModal(c)}
                                onDelete={() => openDeleteModal(c)}
                              />
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {filteredData.length > 0 && (
              <div className="flex flex-col xs:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-stone-100 bg-stone-50/50">
                <p className="text-sm font-medium text-stone-500">
                  {t('candidates.showing')} {pageStart + 1}–
                  {Math.min(pageStart + pagination.pageSize, filteredData.length)} {t('candidates.of')}{' '}
                  {filteredData.length}
                </p>
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setPagination((p) => ({ ...p, pageIndex: Math.max(0, p.pageIndex - 1) }))}
                    disabled={safePageIndex === 0}
                    className="p-2.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4 text-stone-700" />
                  </motion.button>
                  <span className="text-sm font-semibold text-stone-700 px-3">
                    {t('candidates.pageOf')} {safePageIndex + 1} {t('candidates.of')} {pageCount}
                  </span>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() =>
                      setPagination((p) => ({ ...p, pageIndex: Math.min(pageCount - 1, p.pageIndex + 1) }))
                    }
                    disabled={safePageIndex >= pageCount - 1}
                    className="p-2.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <ChevronRight className="w-4 h-4 text-stone-700" />
                  </motion.button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={t('candidates.modalTitle')}
        description={t('candidates.modalDesc')}
        size="md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setFormErrors({});
            const nameErr =
              required(formName, t('candidates.formName')) ||
              minLength(formName.trim(), 2, t('candidates.formName'));
            const emailErr = validateEmail(formEmail) || required(formEmail, t('candidates.formEmail'));
            const phoneErr =
              formPhone.trim() && !phoneLooksValid(formPhone)
                ? 'Enter a valid phone number (7+ digits)'
                : undefined;
            const expNum = formExperience === '' ? null : parseInt(formExperience, 10);
            const expErr =
              formExperience !== '' && (Number.isNaN(expNum!) || expNum! < 0)
                ? 'Experience must be a non-negative number'
                : undefined;
            if (nameErr || emailErr || phoneErr || expErr) {
              setFormErrors({
                name: nameErr || undefined,
                email: emailErr
                  ? formEmail?.trim()
                    ? t('validation.emailInvalid')
                    : t('validation.emailRequired')
                  : undefined,
                phone: phoneErr,
                experience: expErr,
              });
              return;
            }
            setSubmitting(true);
            try {
              const positionText = formPosition?.trim() || undefined;
              const skillsList = formSkills
                .split(/[,;]+/)
                .map((s) => s.trim())
                .filter(Boolean);
              const res = await fetch('/api/candidates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                  name: formName!.trim(),
                  email: formEmail!.trim(),
                  source: formSource,
                  position: positionText,
                  currentTitle: positionText,
                  jobId: formJobId || undefined,
                  stage: formStatus || 'Applied',
                  experience: expNum ?? undefined,
                  phone: formPhone?.trim() || undefined,
                  skills: skillsList.length ? skillsList : undefined,
                }),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                const msg = data?.error ?? t('common.error');
                toast.error('Could not save candidate', msg);
                setSubmitting(false);
                return;
              }
              setFormName('');
              setFormEmail('');
              setFormPosition('');
              setFormJobId('');
              setFormExperience('');
              setFormSource(fieldOptions.sources[0] || 'LinkedIn');
              setFormStatus(fieldOptions.statuses[0] || 'Applied');
              setFormPhone('');
              setFormSkills('');
              setFormErrors({});
              setAddModalOpen(false);
              await fetchCandidates();
              toast.success(
                t('candidates.saved'),
                formName ? `${formName} ${t('candidates.addedToPipeline')}` : undefined,
              );
            } catch {
              toast.error(t('common.error'), 'Could not save candidate');
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('candidates.formName')}</label>
            <input
              type="text"
              value={formName}
              onChange={(e) => {
                setFormName(e.target.value);
                setFormErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="e.g. Jane Smith"
              className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${formErrors.name ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
              aria-invalid={!!formErrors.name}
            />
            {formErrors.name && <p className="text-sm text-red-600 mt-1">{formErrors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('candidates.formEmail')}</label>
            <input
              type="email"
              value={formEmail}
              onChange={(e) => {
                setFormEmail(e.target.value);
                setFormErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder={t('candidates.formEmailPlaceholder')}
              className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${formErrors.email ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
              aria-invalid={!!formErrors.email}
            />
            {formErrors.email && <p className="text-sm text-red-600 mt-1">{formErrors.email}</p>}
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-sm font-semibold text-stone-700">Job title</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openFieldManager('positions')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Manage
                </button>
                <Link href="/dashboard/skills?section=lists&tab=positions" className="text-xs font-semibold text-stone-500 hover:text-brand-700">
                  Library
                </Link>
              </div>
            </div>
            <input
              type="text"
              value={formPosition}
              onChange={(e) => {
                setFormPosition(e.target.value);
                if (formJobId) {
                  const job = openJobs.find((j) => j.id === formJobId);
                  if (job && e.target.value !== job.title) setFormJobId('');
                }
              }}
              placeholder="e.g. Senior Engineer"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
            />
            {fieldOptions.positions.length > 0 && (
              <div className="mt-2">
                <PremiumSelect
                  value=""
                  onChange={(v) => {
                    if (!v) return;
                    setFormPosition(v);
                    if (formJobId) {
                      const job = openJobs.find((j) => j.id === formJobId);
                      if (job && v !== job.title) setFormJobId('');
                    }
                  }}
                  options={fieldOptions.positions.map((p) => ({ value: p, label: p }))}
                  allowEmpty
                  emptyLabel="Choose a suggested title…"
                  placeholder="Choose a suggested title…"
                />
              </div>
            )}
            {openJobs.length > 0 && (
              <div className="mt-3 pt-3 border-t border-stone-100">
                <label className="block text-xs font-semibold text-stone-500 mb-1.5 uppercase tracking-wide">
                  Link to open job (optional)
                </label>
                <PremiumSelect
                  value={formJobId}
                  onChange={(id) => {
                    setFormJobId(id);
                    if (id) {
                      const job = openJobs.find((j) => j.id === id);
                      if (job) setFormPosition(job.title);
                    }
                  }}
                  options={openJobs.map((j) => ({ value: j.id, label: j.title }))}
                  allowEmpty
                  emptyLabel="Do not link to a job posting"
                  placeholder="Do not link to a job posting"
                />
                <p className="text-xs text-stone-400 mt-1.5">
                  Links this candidate to a requisition and fills the job title automatically.
                </p>
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">
              {t('candidates.form.experience') || 'Experience (years)'}
            </label>
            <input
              type="number"
              min="0"
              max="50"
              value={formExperience}
              onChange={(e) => {
                setFormExperience(e.target.value);
                setFormErrors((p) => ({ ...p, experience: undefined }));
              }}
              placeholder="e.g. 5"
              className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${formErrors.experience ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
            />
            {formErrors.experience && <p className="text-sm text-red-600 mt-1">{formErrors.experience}</p>}
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-sm font-semibold text-stone-700">{t('candidates.formSource')}</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openFieldManager('sources')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Manage
                </button>
                <Link href="/dashboard/skills?section=lists&tab=sources" className="text-xs font-semibold text-stone-500 hover:text-brand-700">
                  Library
                </Link>
              </div>
            </div>
            <PremiumSelect
              value={formSource}
              onChange={setFormSource}
              options={fieldOptions.sources.map((s) => ({ value: s, label: s }))}
              placeholder="Select source"
            />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-sm font-semibold text-stone-700">
                {t('candidates.status') || 'Status'}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openFieldManager('statuses')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Manage
                </button>
                <Link href="/dashboard/skills?section=lists&tab=statuses" className="text-xs font-semibold text-stone-500 hover:text-brand-700">
                  Library
                </Link>
              </div>
            </div>
            <PremiumSelect
              value={formStatus}
              onChange={setFormStatus}
              options={fieldOptions.statuses.map((s) => ({ value: s, label: s }))}
              placeholder="Select status"
            />
            <p className="text-xs text-stone-400 mt-1">
              Pipeline stage — new statuses appear on the Kanban board automatically
            </p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">
              {t('candidates.form.phone') || 'Phone Number'}
            </label>
            <input
              type="tel"
              value={formPhone}
              onChange={(e) => {
                setFormPhone(e.target.value);
                setFormErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="+1 (555) 123-4567"
              className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${formErrors.phone ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
            />
            {formErrors.phone && <p className="text-sm text-red-600 mt-1">{formErrors.phone}</p>}
            <p className="text-xs text-stone-400 mt-1">Optional — enables WhatsApp and Call actions</p>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-sm font-semibold text-stone-700">Skills</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openFieldManager('skills')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Manage
                </button>
                <Link href="/dashboard/skills?section=lists&tab=skills" className="text-xs font-semibold text-stone-500 hover:text-brand-700">
                  Library
                </Link>
              </div>
            </div>
            <input
              type="text"
              value={formSkills}
              onChange={(e) => setFormSkills(e.target.value)}
              placeholder="e.g. React, TypeScript, Communication"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
            />
            {fieldOptions.skills.length > 0 && (
              <div className="mt-2">
                <PremiumSelect
                  value=""
                  onChange={(skill) => {
                    if (!skill) return;
                    const existing = formSkills
                      .split(/[,;]+/)
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (existing.some((s) => s.toLowerCase() === skill.toLowerCase())) return;
                    setFormSkills(existing.length ? `${existing.join(', ')}, ${skill}` : skill);
                  }}
                  options={fieldOptions.skills.map((s) => ({ value: s, label: s }))}
                  allowEmpty
                  emptyLabel="Quick-add a skill…"
                  placeholder="Quick-add a skill…"
                />
              </div>
            )}
            <p className="text-xs text-stone-400 mt-1">
              Optional — enter skills separated by commas, or quick-add from your list.
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{ scale: submitting ? 1 : 1.01 }}
              whileTap={{ scale: submitting ? 1 : 0.99 }}
              className="flex-1 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all disabled:opacity-70"
            >
              {submitting ? '...' : t('candidates.save')}
            </motion.button>
            <motion.button
              type="button"
              disabled={submitting}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                setAddModalOpen(false);
                setFormErrors({});
              }}
              className="px-5 py-3.5 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 transition-all"
            >
              {t('common.cancel')}
            </motion.button>
          </div>
        </form>
      </Modal>

      <Modal
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        title="Send Email"
        description={selectedCandidate ? `To: ${selectedCandidate.name} (${selectedCandidate.email})` : ''}
        size="md"
      >
        <EmailComposer
          candidate={selectedCandidate}
          onClose={() => setEmailModalOpen(false)}
          onSent={() => {
            toast.success(t('toast.email.sent'));
            setEmailModalOpen(false);
          }}
        />
      </Modal>

      <Modal
        open={editModalOpen}
        onClose={closeEditModal}
        title={t('candidates.modal.editTitle') || 'Edit Candidate'}
        description={t('candidates.modal.editDesc') || 'Update candidate information'}
        size="md"
      >
        {editFormData && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleEditSubmit();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Name *</label>
              <input
                type="text"
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${editErrors.name ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
              />
              {editErrors.name && <p className="text-sm text-red-600 mt-1">{editErrors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Email *</label>
              <input
                type="email"
                value={editFormData.email || ''}
                onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${editErrors.email ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
              />
              {editErrors.email && <p className="text-sm text-red-600 mt-1">{editErrors.email}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Phone</label>
              <input
                type="tel"
                value={editFormData.phone || ''}
                onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${editErrors.phone ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
              />
              {editErrors.phone && <p className="text-sm text-red-600 mt-1">{editErrors.phone}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Position / Title</label>
              <input
                type="text"
                value={editFormData.position || editFormData.currentTitle || ''}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, position: e.target.value, currentTitle: e.target.value })
                }
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Experience (years)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={
                  editFormData.experience === null || editFormData.experience === undefined
                    ? ''
                    : String(editFormData.experience)
                }
                onChange={(e) =>
                  setEditFormData({
                    ...editFormData,
                    experience: e.target.value === '' ? null : parseInt(e.target.value, 10),
                  })
                }
                className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${editErrors.experience ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'}`}
              />
              {editErrors.experience && <p className="text-sm text-red-600 mt-1">{editErrors.experience}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Source</label>
              <PremiumSelect
                value={editFormData.source || ''}
                onChange={(v) => setEditFormData({ ...editFormData, source: v })}
                options={[
                  ...fieldOptions.sources.map((s) => ({ value: s, label: s })),
                  ...(editFormData.source && !fieldOptions.sources.includes(editFormData.source)
                    ? [{ value: editFormData.source, label: editFormData.source }]
                    : []),
                ]}
                placeholder="Select source"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <motion.button
                type="submit"
                disabled={editSubmitting}
                whileHover={{ scale: editSubmitting ? 1 : 1.01 }}
                whileTap={{ scale: editSubmitting ? 1 : 0.99 }}
                className="flex-1 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all disabled:opacity-70"
              >
                {editSubmitting ? 'Saving...' : 'Save Changes'}
              </motion.button>
              <motion.button
                type="button"
                disabled={editSubmitting}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={closeEditModal}
                className="px-5 py-3.5 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 transition-all"
              >
                Cancel
              </motion.button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Candidate"
        description="This action cannot be undone"
        size="sm"
      >
        {deleteCandidate && (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 rounded-xl border border-red-100">
              <p className="text-stone-700">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-stone-900">{deleteCandidate.name}</span>?
              </p>
              <p className="text-sm text-stone-500 mt-1">
                All associated data including applications and assessments will be permanently removed.
              </p>
            </div>
            <div className="flex gap-3">
              <motion.button
                type="button"
                disabled={deleteSubmitting}
                whileHover={{ scale: deleteSubmitting ? 1 : 1.01 }}
                whileTap={{ scale: deleteSubmitting ? 1 : 0.99 }}
                onClick={handleDeleteConfirm}
                className="flex-1 py-3.5 rounded-xl font-semibold bg-red-600 text-white shadow-lg shadow-red-500/25 hover:shadow-red-500/35 transition-all disabled:opacity-70"
              >
                {deleteSubmitting ? 'Deleting...' : 'Delete Candidate'}
              </motion.button>
              <motion.button
                type="button"
                disabled={deleteSubmitting}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={closeDeleteModal}
                className="px-5 py-3.5 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 transition-all"
              >
                Cancel
              </motion.button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function EmailComposer({
  candidate,
  onClose,
  onSent,
}: {
  candidate: Candidate | null;
  onClose: () => void;
  onSent: () => void;
}) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const toast = useToast();
  const { t } = useLocale();

  useEffect(() => {
    fetch('/api/email-templates')
      .then((r) => r.json())
      .then((d) => setTemplates(d.templates || []));
  }, []);

  const applyTemplate = (tmpl: any) => {
    setSelectedTemplate(tmpl);
    setSubject(tmpl.subject);
    setBody(
      tmpl.body
        .replace(/{{name}}/g, candidate?.name || '')
        .replace(/{{position}}/g, candidate?.position || ''),
    );
  };

  const sendEmail = async () => {
    if (!candidate?.email || !subject) return;
    setSending(true);
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          candidate: { email: candidate.email, name: candidate.name },
          job: { title: candidate?.position || 'Position' },
          template: { subject, body },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string })?.error ?? 'Send failed');
      }
      onSent();
    } catch {
      toast.error(t('toast.email.failed'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {templates.length > 0 && (
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-2">{t('email.quickTemplates')}</label>
          <div className="flex flex-wrap gap-2">
            {templates.slice(0, 4).map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => applyTemplate(tmpl)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedTemplate?.id === tmpl.id
                    ? 'bg-brand-500 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {tmpl.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('email.subject')}</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={t('email.subjectPlaceholder')}
          className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('email.message')}</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t('email.messagePlaceholder')}
          rows={6}
          className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all resize-none"
        />
        <p className="text-xs text-stone-500 mt-1">
          Use {'{{name}}'} and {'{{position}}'} as placeholders
        </p>
      </div>

      <div className="flex gap-3 pt-2">
        <motion.button
          type="button"
          onClick={sendEmail}
          disabled={sending || !subject || !body}
          whileHover={{ scale: sending ? 1 : 1.01 }}
          whileTap={{ scale: sending ? 1 : 0.99 }}
          className="flex-1 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all disabled:opacity-70 flex items-center justify-center gap-2"
        >
          {sending ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Send Email
            </>
          )}
        </motion.button>
        <motion.button
          type="button"
          onClick={onClose}
          disabled={sending}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="px-5 py-3.5 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 transition-all"
        >
          Cancel
        </motion.button>
      </div>
    </div>
  );
}
