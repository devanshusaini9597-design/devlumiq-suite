'use client';

/**
 * Company Directory — Enterprise HRMS-style people directory.
 *
 * Features: search, department filter, sort, grid/list toggle,
 * pagination, role-based actions, glass cards, motion entrance.
 *
 * Backend: GET /api/hrms/lookups
 * Permission: VIEW_EMPLOYEES
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Users, Search, Building2, Mail, Phone, AlertTriangle,
  ArrowUpDown, LayoutGrid, List, Hash, ArrowUpAZ, ArrowDownZA,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, EmptyState, Skeleton,
  Button, Avatar, cx,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { api, toastError, getActiveRole } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

interface DirectoryEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email: string;
  phone?: string | null;
  departmentId: string | null;
  designation?: { title: string } | null;
  department?: { name: string } | null;
  status?: string | null;
}

interface DirectoryDept {
  id: string;
  name: string;
  code: string;
  location?: string | null;
}

interface LookupsResp {
  data: {
    employees: DirectoryEmployee[];
    departments: DirectoryDept[];
  };
}

type SortKey = 'name-asc' | 'name-desc' | 'dept' | 'designation';
type ViewMode = 'grid' | 'list';

const PAGE_SIZE_OPTIONS = [12, 24, 48, 96];

const SORT_OPTIONS: { key: SortKey; label: string; icon: React.ElementType }[] = [
  { key: 'name-asc',      label: 'Name A–Z',      icon: ArrowUpAZ },
  { key: 'name-desc',     label: 'Name Z–A',      icon: ArrowDownZA },
  { key: 'dept',          label: 'Department',    icon: Building2 },
  { key: 'designation',   label: 'Designation',   icon: Hash },
];

export default function DirectoryPage() {
  const { t } = useLocale();
  const router = useRouter();
  const role = getActiveRole();
  const canEdit = role ? hasHrmsPermission(role, 'EDIT_EMPLOYEE') : false;

  /* ── role guard ── */
  useEffect(() => {
    if (role && !hasHrmsPermission(role, 'VIEW_EMPLOYEES')) {
      toastError('Access restricted', 'You do not have permission to view the company directory.');
      router.push('/hrms/dashboard');
    }
  }, [role, router]);

  const [employees, setEmployees] = useState<DirectoryEmployee[]>([]);
  const [departments, setDepartments] = useState<DirectoryDept[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [deptId, setDeptId] = useState<string | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('name-asc');
  const [view, setView] = useState<ViewMode>('grid');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  const filterScrollRef = useDragScroll<HTMLDivElement>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await api.get<LookupsResp>('/api/hrms/lookups');
      setEmployees(json.data?.employees ?? []);
      setDepartments(json.data?.departments ?? []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load directory';
      setError(msg);
      toastError('Failed to load directory', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  /* reset page when filters / sort change */
  useEffect(() => { setPage(1); }, [query, deptId, sort]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = employees.filter((e) => {
      const matchD = deptId === 'all' || e.departmentId === deptId;
      const matchQ = !q
        || `${e.firstName} ${e.lastName}`.toLowerCase().includes(q)
        || e.employeeCode.toLowerCase().includes(q)
        || e.email.toLowerCase().includes(q)
        || e.designation?.title?.toLowerCase().includes(q)
        || e.department?.name?.toLowerCase().includes(q)
        || e.phone?.toLowerCase().includes(q);
      return matchD && matchQ;
    });

    list.sort((a, b) => {
      switch (sort) {
        case 'name-asc':    return a.firstName.localeCompare(b.firstName) || a.lastName.localeCompare(b.lastName);
        case 'name-desc':   return b.firstName.localeCompare(a.firstName) || b.lastName.localeCompare(a.lastName);
        case 'dept':        return (a.department?.name || '').localeCompare(b.department?.name || '') || a.firstName.localeCompare(b.firstName);
        case 'designation': return (a.designation?.title || '').localeCompare(b.designation?.title || '') || a.firstName.localeCompare(b.firstName);
        default:            return 0;
      }
    });

    return list;
  }, [employees, query, deptId, sort]);

  const deptCounts = useMemo(() => {
    const c: Record<string, number> = { all: employees.length };
    employees.forEach((e) => {
      if (e.departmentId) c[e.departmentId] = (c[e.departmentId] || 0) + 1;
    });
    return c;
  }, [employees]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const chipActiveCls = 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20';
  const chipInactiveCls = 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300';
  const countActiveCls = 'bg-white/20 text-white';
  const countInactiveCls = 'bg-stone-100 text-stone-500';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* ── Page Header (no stats inside — like every other page) ── */}
      <PageHeader
        eyebrow={t('directory.eyebrow')}
        title={t('directory.title')}
        description={t('directory.description')}
        icon={Users}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Directory' }]}
      />

      {/* ── KPI row (separate StatCards — matches every other HRMS page) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="People"      value={employees.length}   icon={Users}     accent="brand"   hint="Total employees" />
        <StatCard label="Departments" value={departments.length} icon={Building2} accent="violet" hint="Org units" />
        <StatCard label="Showing"     value={filtered.length}      icon={Search}    accent="sky"     hint="Current filter" />
        <StatCard label="Sort"        value={SORT_OPTIONS.find(s => s.key === sort)?.label || 'Name A–Z'} icon={ArrowUpDown} accent="amber" hint="Active sort" />
      </div>

      {/* ── Results ── */}
      <SectionCard
        title={`${filtered.length} ${filtered.length === 1 ? 'person' : 'people'}`}
        padding="md"
        actions={(
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Sort dropdown */}
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="appearance-none pl-3 pr-8 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 bg-white text-stone-700 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 cursor-pointer"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>{o.label}</option>
                ))}
              </select>
              <ArrowUpDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
            </div>

            {/* View toggle */}
            <div className="flex items-center rounded-lg border border-stone-200 bg-white overflow-hidden">
              <button
                onClick={() => setView('grid')}
                className={cx(
                  'p-1.5 transition-colors',
                  view === 'grid' ? 'bg-brand-600 text-white' : 'text-stone-500 hover:text-stone-800'
                )}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setView('list')}
                className={cx(
                  'p-1.5 transition-colors',
                  view === 'list' ? 'bg-brand-600 text-white' : 'text-stone-500 hover:text-stone-800'
                )}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      >
        {/* Search + department chips toolbar */}
        <div className="flex flex-col gap-3 mb-4 pb-4 border-b border-stone-100">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, code, email, designation, phone…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 transition placeholder:text-stone-400"
            />
          </div>
          <div
            ref={filterScrollRef}
            className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin -mx-1 px-1 pb-1"
          >
            <button
              onClick={() => setDeptId('all')}
              className={cx(
                'whitespace-nowrap px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-200 select-none',
                deptId === 'all' ? chipActiveCls : chipInactiveCls
              )}
            >
              All
              <span className={cx('ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold',
                deptId === 'all' ? countActiveCls : countInactiveCls)}>{deptCounts.all || 0}</span>
            </button>
            {departments.map((d) => (
              <button
                key={d.id}
                onClick={() => setDeptId(d.id)}
                className={cx(
                  'whitespace-nowrap px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-200 select-none',
                  deptId === d.id ? chipActiveCls : chipInactiveCls
                )}
              >
                {d.name}
                <span className={cx('ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold',
                  deptId === d.id ? countActiveCls : countInactiveCls)}>{deptCounts[d.id] || 0}</span>
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          view === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-40 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          )
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Couldn't load directory"
            description={error}
            action={<Button variant="primary" onClick={load}>Try again</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No matches"
            description={query ? 'Try a different search or filter.' : 'No active employees yet.'}
          />
        ) : view === 'grid' ? (
          <>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {paged.map((e, idx) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.03 }}
                >
                  <Link
                    href={`/hrms/employees/${e.id}`}
                    className="group block p-5 rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-lg hover:shadow-stone-200/50 hover:-translate-y-0.5 transition-all duration-300"
                  >
                    {/* Vertical layout — full width for details */}
                    <div className="flex flex-col items-center text-center">
                      <Avatar name={`${e.firstName} ${e.lastName}`} size={56} />
                      <div className="mt-3 w-full">
                        <p className="text-sm font-bold text-stone-900 break-words group-hover:text-brand-700 transition-colors leading-snug">
                          {e.firstName} {e.lastName}
                        </p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {e.designation?.title || 'Team member'}
                        </p>
                        <div className="mt-2 flex flex-wrap justify-center gap-1">
                          {e.department?.name && (
                            <Pill tone="brand" icon={Building2}>{e.department.name}</Pill>
                          )}
                          {e.status && (
                            <Pill tone="emerald">{e.status}</Pill>
                          )}
                        </div>
                        <div className="mt-3 space-y-1">
                          <span
                            onClick={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              window.location.href = `mailto:${e.email}`;
                            }}
                            className="inline-flex items-center justify-center gap-1 text-xs font-medium text-stone-500 hover:text-brand-700 break-all cursor-pointer"
                            role="button"
                            title={`Email ${e.firstName} ${e.lastName}`}
                          >
                            <Mail className="w-3 h-3 flex-shrink-0" />
                            {e.email}
                          </span>
                          {e.phone && (
                            <span
                              onClick={(ev) => {
                                ev.preventDefault();
                                ev.stopPropagation();
                                window.location.href = `tel:${e.phone}`;
                              }}
                              className="block text-xs font-medium text-stone-500 hover:text-brand-700 cursor-pointer"
                              role="button"
                            >
                              <Phone className="w-3 h-3 inline-block mr-1" />
                              {e.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {canEdit && (
                      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            router.push(`/hrms/employees/${e.id}/edit`);
                          }}
                        >
                          Edit
                        </Button>
                      </div>
                    )}
                  </Link>
                </motion.li>
              ))}
            </ul>
            {filtered.length > pageSize && (
              <div className="mt-4">
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  total={filtered.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                />
              </div>
            )}
          </>
        ) : (
          /* ── List view ── */
          <>
            <ul className="space-y-2">
              {paged.map((e, idx) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.02 }}
                >
                  <Link
                    href={`/hrms/employees/${e.id}`}
                    className="group flex items-center gap-3 p-3 rounded-xl border border-stone-200/50 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-md hover:border-stone-300 transition-all duration-200"
                  >
                    <Avatar name={`${e.firstName} ${e.lastName}`} size={40} />
                    <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-4 gap-1 sm:gap-3 items-center">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate group-hover:text-brand-700 transition-colors">
                          {e.firstName} {e.lastName}
                        </p>
                        <p className="text-[11px] text-stone-500">{e.employeeCode}</p>
                      </div>
                      <div className="min-w-0 hidden sm:block">
                        <p className="text-xs text-stone-600 truncate">{e.designation?.title || '—'}</p>
                      </div>
                      <div className="min-w-0 hidden sm:block">
                        <p className="text-xs text-stone-600 truncate">{e.department?.name || '—'}</p>
                      </div>
                      <div className="min-w-0 flex items-center gap-2 sm:justify-end">
                        <span
                          onClick={(ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            window.location.href = `mailto:${e.email}`;
                          }}
                          className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-brand-700 cursor-pointer"
                          role="button"
                        >
                          <Mail className="w-3 h-3 flex-shrink-0" />
                        </span>
                        {e.phone && (
                          <span
                            onClick={(ev) => {
                              ev.preventDefault();
                              ev.stopPropagation();
                              window.location.href = `tel:${e.phone}`;
                            }}
                            className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-brand-700 cursor-pointer"
                            role="button"
                          >
                            <Phone className="w-3 h-3 flex-shrink-0" />
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.li>
              ))}
            </ul>
            {filtered.length > pageSize && (
              <div className="mt-4">
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  total={filtered.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                />
              </div>
            )}
          </>
        )}
      </SectionCard>
    </div>
  );
}
