'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, ChevronDown, ChevronRight, MapPin, Mail, Users, Search, Loader2 } from 'lucide-react';
import { PageHeader, SectionCard, Pill, Avatar, Button, EmptyState, cx } from '@/components/hrms/ui';
import { ChipRow, chipClass, chipCountBadge } from '@/components/hrms/ChipRow';
import { api, toastError } from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Department { id: string; name: string; code: string; location: string | null; }
interface OrgMember {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  workLocation: string;
  employmentStatus: string;
  managerId: string | null;
  department?: { id: string; name: string; code: string } | null;
  designation?: { id: string; title: string; level: number } | null;
  reports: OrgMember[];
}

interface OrgPayload {
  roots: OrgMember[];
  flat: Omit<OrgMember, 'reports'>[];
  stats: { people: number; managers: number; departments: number; maxDepth: number };
  departments: Department[];
}

export default function OrgChartPage() {
  const { t } = useLocale();
  const [data, setData] = useState<OrgPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [activeDept, setActiveDept] = useState<string | 'all'>('all');
  const treeScrollRef = useDragScroll<HTMLDivElement>();
  const resultsRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<{ data: OrgPayload }>('/api/hrms/org-chart', {
        departmentId: activeDept === 'all' ? undefined : activeDept,
      });
      setData(r.data);
      setExpanded(new Set(r.data.roots.map((root) => root.id)));
    } catch (err) {
      toastError('Failed to load org chart', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [activeDept]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-scroll to results when search or filter changes
  useEffect(() => {
    if ((query || activeDept !== 'all') && resultsRef.current && data?.roots && data.roots.length > 0) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [query, activeDept, data?.roots]);

  const roots = data?.roots ?? [];

  const toggle = (id: string) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  // Walk the tree to collect all ids
  const allIds = useMemo(() => {
    const ids: string[] = [];
    function walk(node: OrgMember) {
      ids.push(node.id);
      node.reports.forEach(walk);
    }
    roots.forEach(walk);
    return ids;
  }, [roots]);

  const expandAll = () => setExpanded(new Set(allIds));
  const collapseAll = () => setExpanded(new Set(roots.map((r) => r.id)));

  const q = query.trim().toLowerCase();
  const matches = (m: OrgMember) => {
    if (!q) return true;
    return (
      `${m.firstName} ${m.lastName}`.toLowerCase().includes(q) ||
      (m.designation?.title || '').toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q)
    );
  };

  // When searching, auto-expand ancestors of matches
  const expandedForRender = useMemo(() => {
    if (!q) return expanded;
    const next = new Set(expanded);
    const parentMap = new Map<string, string | null>();
    function walkBuild(node: OrgMember, parent: string | null) {
      parentMap.set(node.id, parent);
      node.reports.forEach((c) => walkBuild(c, node.id));
    }
    roots.forEach((r) => walkBuild(r, null));

    function expandAncestors(id: string) {
      let cur = parentMap.get(id) || null;
      while (cur) {
        next.add(cur);
        cur = parentMap.get(cur) || null;
      }
    }
    function visit(node: OrgMember) {
      if (matches(node)) expandAncestors(node.id);
      node.reports.forEach(visit);
    }
    roots.forEach(visit);
    return next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, expanded, roots]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('orgChart.eyebrow')}
        title={t('orgChart.title')}
        description={t('orgChart.description')}
        icon={Network}
        accent="violet"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Org chart' }]}
        actions={
          <>
            <Button variant="secondary" size="md" onClick={collapseAll}>Collapse all</Button>
            <Button variant="primary" size="md" onClick={expandAll}>Expand all</Button>
          </>
        }
        stats={[
          { label: 'People',       value: data?.stats.people ?? 0 },
          { label: 'Departments',  value: data?.stats.departments ?? 0 },
          { label: 'Managers',     value: data?.stats.managers ?? 0 },
          { label: 'Max depth',    value: `${data?.stats.maxDepth ?? 0} ${(data?.stats.maxDepth ?? 0) === 1 ? 'level' : 'levels'}` },
        ]}
      />

      {/* Filters */}
      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1 min-w-[200px] sm:min-w-[260px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people by name or title…"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium placeholder:text-stone-400"
            />
          </div>
          <ChipRow className="sm:max-w-[60%]">
            <button onClick={() => setActiveDept('all')} className={chipClass(activeDept === 'all')}>
              All
              <span className={chipCountBadge(activeDept === 'all')}>{data?.stats.people ?? 0}</span>
            </button>
            {(data?.departments ?? []).map((d) => {
              const count = (data?.flat ?? []).filter((m) => m.department && m.department.id === d.id).length;
              const active = activeDept === d.id;
              return (
                <button key={d.id} onClick={() => setActiveDept(d.id)} className={chipClass(active)}>
                  {d.name}
                  <span className={chipCountBadge(active)}>{count}</span>
                </button>
              );
            })}
          </ChipRow>
        </div>
      </SectionCard>

      {/* Tree */}
      <div ref={resultsRef}>
        <SectionCard padding="md">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-stone-500">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading org chart…
            </div>
          ) : roots.length === 0 ? (
            <EmptyState icon={Network} title="No people to display" description="Add employees to start building your org chart." />
          ) : (
            <div ref={treeScrollRef} className="overflow-x-auto -mx-1 px-1 drag-scroll scrollbar-thin">
            <ul className="space-y-2 min-w-[320px]">
              {roots.map((r) => (
                <OrgNode
                  key={r.id}
                  member={r}
                  depth={0}
                  expanded={expandedForRender}
                  onToggle={toggle}
                  matches={matches}
                  highlight={!!q}
                />
              ))}
            </ul>
          </div>
        )}
        </SectionCard>
      </div>
    </div>
  );
}

function statusTone(status: string) {
  if (status === 'ACTIVE') return 'bg-emerald-500';
  if (status === 'ON_NOTICE') return 'bg-sky-500';
  if (status === 'PROBATION') return 'bg-amber-500';
  return 'bg-stone-300';
}

function OrgNode({
  member,
  depth,
  expanded,
  onToggle,
  matches,
  highlight,
}: {
  member: OrgMember;
  depth: number;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  matches: (m: OrgMember) => boolean;
  highlight: boolean;
}) {
  const reports = member.reports;
  const hasChildren = reports.length > 0;
  const isOpen = expanded.has(member.id);
  const dim = highlight && !matches(member);
  const fullName = `${member.firstName} ${member.lastName}`;

  return (
    <li>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: dim ? 0.45 : 1, y: 0 }}
        className={cx(
          'group flex items-center gap-3 rounded-xl border p-3 sm:p-3.5 transition-all duration-200',
          dim ? 'border-stone-100 bg-stone-50/50' : 'border-stone-200 bg-white hover:border-brand-200 hover:shadow-md hover:shadow-brand-500/5'
        )}
      >
        <button
          onClick={() => hasChildren && onToggle(member.id)}
          aria-expanded={hasChildren ? isOpen : undefined}
          className={cx(
            'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors',
            hasChildren ? 'text-stone-600 hover:bg-stone-100' : 'text-stone-300 cursor-default'
          )}
        >
          {hasChildren ? (isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />) : <span className="w-1.5 h-1.5 rounded-full bg-stone-300" />}
        </button>

        <div className="relative flex-shrink-0">
          <Avatar name={fullName} size={40} />
          <span className={cx('absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white', statusTone(member.employmentStatus))} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-stone-900 text-sm sm:text-[15px] truncate group-hover:text-brand-700 transition-colors">{fullName}</span>
            <Pill tone={member.employmentStatus === 'ACTIVE' ? 'emerald' : member.employmentStatus === 'PROBATION' ? 'amber' : 'sky'}>
              {member.employmentStatus.replace('_', ' ')}
            </Pill>
          </div>
          <p className="text-xs text-stone-500 truncate">
            {member.designation?.title || '—'}{member.department ? ` · ${member.department.name}` : ''}
          </p>
          <div className="hidden sm:flex items-center gap-3 mt-0.5 text-[11px] text-stone-400">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-50"><MapPin className="w-3 h-3" />{member.workLocation}</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-50"><Mail className="w-3 h-3" />{member.email}</span>
          </div>
        </div>

        {hasChildren && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 bg-stone-50 border border-stone-200 rounded-full px-2 py-0.5">
            <Users className="w-3 h-3" />{reports.length}
          </span>
        )}
      </motion.div>

      <AnimatePresence initial={false}>
        {hasChildren && isOpen && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="pl-3 sm:pl-6 mt-2 space-y-2 border-l-2 border-dashed border-stone-200 ml-2 sm:ml-3"
            style={{ marginLeft: Math.min(depth, 3) * 10 + 10 }}
          >
            {reports.map((child) => (
              <OrgNode
                key={child.id}
                member={child}
                depth={depth + 1}
                expanded={expanded}
                onToggle={onToggle}
                matches={matches}
                highlight={highlight}
              />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}
