'use client';

/**
 * My Onboarding Tasks — employee self-service + role-aware related sections.
 *
 * Sections:
 *  EMPLOYEE with active onboarding:
 *    - Progress overview + orientation info
 *    - Key contacts (HR partner, manager, buddy — real lookups)
 *    - My checklist (tasks assigned to "Joiner"/"Employee")
 *    - Handled for you (HR/IT/Manager tasks — read-only)
 *    - My training assignments (real API)
 *    - My documents (real API)
 *
 *  EMPLOYEE without onboarding:
 *    - Empty state + quick-start links + training preview + docs preview
 *
 *  MANAGER / HR:
 *    - Team onboarding pipeline (live stats + per-joiner progress rows)
 *    + above if they also have a personal onboarding record
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles, CheckCircle2, Clock, CircleDot, FileCheck, Laptop, Users, BookOpen,
  AlertTriangle, ListChecks, Save, Loader2, Calendar, GraduationCap, FileText,
  ChevronRight, TrendingUp, User,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, EmptyState, Skeleton, Button, LinkButton,
  Avatar, cx, type PillTone,
} from '@/components/hrms/ui';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
type OnboardingStatus = 'NOT_STARTED' | 'DOCUMENTS_PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';

interface ChecklistTask {
  id: string;
  category: string;
  title: string;
  description?: string;
  status: TaskStatus;
  assignedTo: string;
  attachmentRequired?: boolean;
  notes?: string;
}

interface OnboardingItem {
  id: string;
  employeeId: string;
  hrPartnerId: string;
  buddyId?: string | null;
  status: OnboardingStatus;
  checklist: ChecklistTask[];
  startDate: string;
  targetCompletionDate: string;
  actualCompletionDate?: string | null;
  progressPercentage: number;
  totalTasks: number;
  completedTasks: number;
  orientationScheduled: boolean;
  orientationDate?: string | null;
  orientationCompleted: boolean;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    manager?: { id: string; firstName: string; lastName: string; employeeCode: string } | null;
  };
}

interface LookupEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  designation?: { title: string } | null;
  department?: { name: string } | null;
}

interface Contact {
  id?: string;
  firstName: string;
  lastName: string;
  employeeCode?: string;
  designation?: { title: string } | null;
  department?: { name: string } | null;
}

interface TrainingEnrollment {
  id: string;
  status: string;
  progressPercentage: number;
  mandatory: boolean;
  enrollmentDate: string;
  completionDate?: string | null;
  program: {
    id: string;
    title: string;
    category: string;
    deliveryMode: string;
    durationHours: number;
  };
}

interface DocItem {
  id: string;
  name: string;
  category: string;
  fileType: string;
  fileSize: number;
  expiresAt?: string | null;
  confidential: boolean;
}

interface OnboardingStats {
  total: number;
  avgProgress: number;
  completed: number;
  inFlight: number;
  overdue: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const TASK_TONE: Record<TaskStatus, PillTone> = {
  PENDING: 'stone', IN_PROGRESS: 'amber', COMPLETED: 'emerald',
};

const STATUS_TONE: Record<string, PillTone> = {
  NOT_STARTED: 'stone', DOCUMENTS_PENDING: 'amber', IN_PROGRESS: 'sky',
  COMPLETED: 'emerald', OVERDUE: 'rose',
};

const TRAINING_TONE: Record<string, PillTone> = {
  NOT_STARTED: 'stone', IN_PROGRESS: 'amber', COMPLETED: 'emerald', DROPPED: 'rose',
};

const CATEGORY_ICON: Record<string, typeof FileCheck> = {
  DOCUMENTS: FileCheck,
  IT_SETUP: Laptop,
  INTRODUCTION: Users,
  TRAINING: BookOpen,
  HR_TASKS: ListChecks,
  HR_FORMALITIES: ListChecks,
  OTHER: ListChecks,
};

const MANAGER_HR_ROLES: HrmsRole[] = ['MANAGER', 'HR_MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function MyOnboardingTasksPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);

  // Primary data
  const [item, setItem] = useState<OnboardingItem | null>(null);
  const [draft, setDraft] = useState<ChecklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Side data (contacts, training, docs, team pipeline)
  const [allEmployees, setAllEmployees] = useState<LookupEmployee[]>([]);
  const [myTraining, setMyTraining] = useState<TrainingEnrollment[]>([]);
  const [myDocs, setMyDocs] = useState<DocItem[]>([]);
  const [teamItems, setTeamItems] = useState<OnboardingItem[]>([]);
  const [teamStats, setTeamStats] = useState<OnboardingStats | null>(null);
  const [sideLoading, setSideLoading] = useState(false);

  // ── Init ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const r = getActiveRole();
    setRole(r);
    const cached = getCurrentEmployeeId();
    if (cached) setEmployeeId(cached);
    fetchCurrentEmployee().then((emp) => { if (emp?.id) setEmployeeId(emp.id); });
  }, []);

  // ── Primary fetch ────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const json = await api.get<ApiListResponse<OnboardingItem>>('/api/hrms/onboarding', {
        limit: 5,
      });
      const mine = (json.data ?? []).find((o) => o.employeeId === employeeId) || null;
      setItem(mine);
      setDraft(mine ? mine.checklist.map((t) => ({ ...t })) : []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load onboarding';
      setError(msg);
      toastError('Failed to load onboarding', msg);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  // ── Side fetch ───────────────────────────────────────────────────────────
  const loadSideData = useCallback(async () => {
    if (!employeeId || !role) return;
    setSideLoading(true);
    const isManOrHR = MANAGER_HR_ROLES.includes(role);
    try {
      const [lookupsRes, trainingRes, docsRes, teamRes] = await Promise.allSettled([
        api.get<{ data: { employees: LookupEmployee[] } }>('/api/hrms/lookups'),
        api.get<ApiListResponse<TrainingEnrollment>>('/api/hrms/training', {
          type: 'enrollments', limit: '10',
        }),
        api.get<ApiListResponse<DocItem>>('/api/hrms/documents', {
          limit: '8',
        }),
        isManOrHR
          ? api.get<ApiListResponse<OnboardingItem> & { stats: OnboardingStats }>('/api/hrms/onboarding', {
              includeStats: 'true', limit: '20',
            })
          : Promise.resolve(null),
      ]);

      if (lookupsRes.status === 'fulfilled' && lookupsRes.value?.data?.employees) {
        setAllEmployees(lookupsRes.value.data.employees);
      }
      if (trainingRes.status === 'fulfilled' && trainingRes.value?.data) {
        setMyTraining(trainingRes.value.data);
      }
      if (docsRes.status === 'fulfilled' && docsRes.value?.data) {
        setMyDocs(docsRes.value.data);
      }
      if (isManOrHR && teamRes.status === 'fulfilled' && teamRes.value) {
        const res = teamRes.value as (ApiListResponse<OnboardingItem> & { stats: OnboardingStats }) | null;
        if (res) {
          setTeamItems((res.data ?? []).filter((o) => o.employeeId !== employeeId));
          setTeamStats((res as any).stats ?? null);
        }
      }
    } finally {
      setSideLoading(false);
    }
  }, [employeeId, role]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadSideData(); }, [loadSideData]);

  // ── Derived contacts ─────────────────────────────────────────────────────
  const contacts = useMemo((): { hrPartner: Contact | null; manager: Contact | null; buddy: Contact | null } => {
    if (!item) return { hrPartner: null, manager: null, buddy: null };
    const find = (id: string | null | undefined): Contact | null => {
      if (!id) return null;
      return allEmployees.find((x) => x.id === id) ?? null;
    };
    const hrPartner = find(item.hrPartnerId);
    const buddy = find(item.buddyId ?? null);
    const manager: Contact | null = item.employee.manager
      ? find(item.employee.manager.id) ?? {
          id: item.employee.manager.id,
          firstName: item.employee.manager.firstName,
          lastName: item.employee.manager.lastName,
          employeeCode: item.employee.manager.employeeCode,
        }
      : null;
    return { hrPartner, manager, buddy };
  }, [item, allEmployees]);

  // ── Task helpers ─────────────────────────────────────────────────────────
  const isOwnerOf = (t: ChecklistTask) =>
    t.assignedTo?.toLowerCase().includes('joiner') ||
    t.assignedTo?.toLowerCase().includes('employee');

  const myTasks = useMemo(() => draft.filter(isOwnerOf), [draft]);
  const otherTasks = useMemo(() => draft.filter((t) => !isOwnerOf(t)), [draft]);

  const myCompleted = myTasks.filter((t) => t.status === 'COMPLETED').length;
  const myTotal = myTasks.length;
  const myPct = myTotal === 0 ? 0 : Math.round((myCompleted / myTotal) * 100);

  const isDirty = useMemo(() => {
    if (!item) return false;
    return JSON.stringify(draft) !== JSON.stringify(item.checklist);
  }, [draft, item]);

  function setTaskStatus(taskId: string, next: TaskStatus) {
    setDraft((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: next } : t)));
  }

  async function save() {
    if (!item || !employeeId || !isDirty) return;
    setSaving(true);
    try {
      const url = `/api/hrms/onboarding/${item.id}`;
      const updated = await api.patch<ApiItemResponse<OnboardingItem>>(url, { checklist: draft });
      setItem(updated.data);
      setDraft(updated.data.checklist.map((t) => ({ ...t })));
      toastSuccess('Progress saved', 'Your onboarding tasks were updated.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to save tasks';
      toastError('Save failed', msg);
    } finally {
      setSaving(false);
    }
  }

  const isManagerOrHR = role ? MANAGER_HR_ROLES.includes(role) : false;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('onboardingTasks.eyebrow')}
        title={t('onboardingTasks.title')}
        description={t('onboardingTasks.description')}
        icon={Sparkles}
        accent="emerald"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Onboarding', href: '/hrms/onboarding' },
          { label: 'My tasks' },
        ]}
        actions={item ? (
          <Button variant="primary" icon={saving ? Loader2 : Save} onClick={save} disabled={!isDirty || saving}>
            {saving ? 'Saving…' : 'Save progress'}
          </Button>
        ) : null}
        stats={item ? [
          { label: 'My progress', value: `${myPct}%` },
          { label: 'Tasks completed', value: `${myCompleted} / ${myTotal}` },
          { label: 'Start date', value: fmtDate(item.startDate) },
          { label: 'Target', value: fmtDate(item.targetCompletionDate) },
        ] : []}
      />

      {/* ── Loading ─────────────────────────────────────────────────────── */}
      {loading ? (
        <SectionCard padding="md">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        </SectionCard>

      ) : error ? (
        /* ── Error ────────────────────────────────────────────────────── */
        <SectionCard padding="md">
          <EmptyState
            icon={AlertTriangle}
            title="Couldn't load onboarding"
            description={error}
            action={<Button variant="primary" onClick={load}>Try again</Button>}
          />
        </SectionCard>

      ) : !item ? (
        /* ── No onboarding — role-aware empty state ───────────────────── */
        <>
          <SectionCard padding="md">
            <EmptyState
              icon={Sparkles}
              title="No active onboarding"
              description={
                isManagerOrHR
                  ? "You don't have an active onboarding record. Manage your team's onboarding from the main page."
                  : "You're all set! If you believe this is a mistake, please reach out to your HR partner."
              }
              action={
                isManagerOrHR
                  ? <LinkButton href="/hrms/onboarding" variant="primary" iconRight={ChevronRight}>Manage onboarding</LinkButton>
                  : undefined
              }
            />
          </SectionCard>

          {/* Manager / HR: team pipeline + stats */}
          {isManagerOrHR && (
            <>
              {sideLoading && !teamStats ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
                </div>
              ) : teamStats ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <StatCard label="Active joiners" value={teamStats.inFlight}                           icon={Users}        accent="sky"     hint="Currently in progress" />
                  <StatCard label="Avg progress"   value={`${Math.round(teamStats.avgProgress)}%`}     icon={TrendingUp}   accent="emerald" />
                  <StatCard label="Completed"      value={teamStats.completed}                          icon={CheckCircle2} accent="brand" />
                  <StatCard label="Overdue"        value={teamStats.overdue}                            icon={AlertTriangle} accent={teamStats.overdue > 0 ? 'rose' : 'stone'} />
                </div>
              ) : null}

              {teamItems.length > 0 && (
                <SectionCard
                  title={`Team pipeline (${teamItems.length})`}
                  description="Direct reports currently going through onboarding"
                  actions={<LinkButton href="/hrms/onboarding" variant="ghost" size="sm" iconRight={ChevronRight}>View all</LinkButton>}
                >
                  <ul className="divide-y divide-stone-100">
                    {teamItems.slice(0, 8).map((o) => <TeamOnboardingRow key={o.id} onboarding={o} />)}
                  </ul>
                </SectionCard>
              )}
            </>
          )}

          {/* Employee: quick-start links + training preview + docs preview */}
          {!isManagerOrHR && (
            <>
              <SectionCard title="Getting started" description="While your HR partner sets up your onboarding plan, explore these areas">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'My profile',  href: '/hrms/employees',    icon: User,           bg: 'bg-brand-50',   text: 'text-brand-600' },
                    { label: 'Training',    href: '/hrms/training/my',  icon: GraduationCap,  bg: 'bg-emerald-50', text: 'text-emerald-600' },
                    { label: 'Documents',   href: '/hrms/documents/my', icon: FileText,       bg: 'bg-sky-50',     text: 'text-sky-600' },
                    { label: 'Dashboard',   href: '/hrms/dashboard',    icon: TrendingUp,     bg: 'bg-amber-50',   text: 'text-amber-600' },
                  ].map((link) => (
                    <a key={link.href} href={link.href}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl border border-stone-200/60 bg-white/80 hover:shadow-md hover:-translate-y-0.5 transition-all text-center"
                    >
                      <span className={cx('w-10 h-10 rounded-xl flex items-center justify-center', link.bg)}>
                        <link.icon className={cx('w-5 h-5', link.text)} />
                      </span>
                      <span className="text-sm font-semibold text-stone-800">{link.label}</span>
                    </a>
                  ))}
                </div>
              </SectionCard>

              {(sideLoading || myTraining.length > 0) && (
                <SectionCard
                  title="My training"
                  description="Your current training assignments"
                  actions={<LinkButton href="/hrms/training/my" variant="ghost" size="sm" iconRight={ChevronRight}>View all</LinkButton>}
                >
                  {sideLoading ? (
                    <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
                  ) : (
                    <ul className="divide-y divide-stone-100">
                      {myTraining.slice(0, 4).map((e) => <TrainingRow key={e.id} enrollment={e} />)}
                    </ul>
                  )}
                </SectionCard>
              )}

              {(sideLoading || myDocs.length > 0) && (
                <SectionCard
                  title="My documents"
                  description="Documents on file for you"
                  actions={<LinkButton href="/hrms/documents/my" variant="ghost" size="sm" iconRight={ChevronRight}>View all</LinkButton>}
                >
                  {sideLoading ? (
                    <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
                  ) : (
                    <ul className="divide-y divide-stone-100">
                      {myDocs.slice(0, 4).map((d) => <DocRow key={d.id} doc={d} />)}
                    </ul>
                  )}
                </SectionCard>
              )}
            </>
          )}
        </>

      ) : (
        /* ── Active onboarding ────────────────────────────────────────── */
        <>
          {/* Progress overview */}
          <SectionCard title={`Onboarding · ${item.employee.firstName} ${item.employee.lastName}`}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="My progress"    value={`${myPct}%`}                  icon={CheckCircle2} accent="emerald" />
              <StatCard label="Overall"        value={`${item.progressPercentage}%`} icon={ListChecks}   accent="brand" />
              <StatCard
                label="Days to target"
                value={Math.max(0, Math.ceil((new Date(item.targetCompletionDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))}
                icon={Calendar}
                accent="amber"
              />
              <StatCard label="Status" value={item.status.replace(/_/g, ' ')} icon={Sparkles} accent="violet" />
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 mb-2">
                <span>My checklist progress</span>
                <span className="font-mono text-stone-700">{myCompleted} / {myTotal}</span>
              </div>
              <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 transition-all duration-500"
                  style={{ width: `${myPct}%` }}
                />
              </div>
            </div>

            {item.orientationScheduled && item.orientationDate && (
              <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-sky-50/80 border border-sky-200/60">
                <Calendar className="w-4 h-4 text-sky-600 flex-shrink-0" />
                <span className="text-sm font-semibold text-sky-800">
                  Orientation {item.orientationCompleted ? 'completed' : 'scheduled'}: {fmtDate(item.orientationDate)}
                </span>
                {item.orientationCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-auto" />}
              </div>
            )}
          </SectionCard>

          {/* Key contacts */}
          {(contacts.hrPartner || contacts.manager || contacts.buddy) && (
            <SectionCard title="Your key contacts" description="People supporting your onboarding journey">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {contacts.hrPartner && <ContactCard person={contacts.hrPartner} role="HR Partner" accent="emerald" />}
                {contacts.manager   && <ContactCard person={contacts.manager}   role="Manager"    accent="brand" />}
                {contacts.buddy     && <ContactCard person={contacts.buddy}     role="Buddy"      accent="amber" />}
              </div>
            </SectionCard>
          )}

          {/* My actionable tasks */}
          <SectionCard
            title={`My tasks (${myTotal})`}
            description="Items assigned to you personally. Tap the status badge to advance."
          >
            {myTasks.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Nothing to action"
                description="Your HR partner hasn't assigned any tasks directly to you yet."
              />
            ) : (
              <ul className="divide-y divide-stone-100">
                {myTasks.map((t) => <TaskRow key={t.id} task={t} onChange={setTaskStatus} />)}
              </ul>
            )}
          </SectionCard>

          {/* Read-only — handled by HR/IT/Manager */}
          {otherTasks.length > 0 && (
            <SectionCard
              title={`Handled for you (${otherTasks.length})`}
              description="These items are owned by HR, IT, your manager or your buddy."
            >
              <ul className="divide-y divide-stone-100">
                {otherTasks.map((t) => <TaskRow key={t.id} task={t} readOnly />)}
              </ul>
            </SectionCard>
          )}

          {/* My training */}
          <SectionCard
            title="My training"
            description="Training programs assigned as part of your onboarding"
            actions={<LinkButton href="/hrms/training/my" variant="ghost" size="sm" iconRight={ChevronRight}>View all</LinkButton>}
          >
            {sideLoading ? (
              <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : myTraining.length === 0 ? (
              <EmptyState icon={GraduationCap} title="No training assigned" description="Training programs will appear here once your HR partner assigns them." />
            ) : (
              <ul className="divide-y divide-stone-100">
                {myTraining.map((e) => <TrainingRow key={e.id} enrollment={e} />)}
              </ul>
            )}
          </SectionCard>

          {/* My documents */}
          <SectionCard
            title="My documents"
            description="Documents submitted or shared with you during onboarding"
            actions={<LinkButton href="/hrms/documents/my" variant="ghost" size="sm" iconRight={ChevronRight}>View all</LinkButton>}
          >
            {sideLoading ? (
              <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : myDocs.length === 0 ? (
              <EmptyState icon={FileText} title="No documents yet" description="Documents you upload or HR shares with you will appear here." />
            ) : (
              <ul className="divide-y divide-stone-100">
                {myDocs.map((d) => <DocRow key={d.id} doc={d} />)}
              </ul>
            )}
          </SectionCard>

          {/* Manager / HR: team pipeline while viewing own tasks */}
          {isManagerOrHR && teamItems.length > 0 && (
            <SectionCard
              title={`Team pipeline (${teamItems.length})`}
              description="Your direct reports currently going through onboarding"
              actions={<LinkButton href="/hrms/onboarding" variant="ghost" size="sm" iconRight={ChevronRight}>Manage all</LinkButton>}
            >
              <ul className="divide-y divide-stone-100">
                {teamItems.slice(0, 5).map((o) => <TeamOnboardingRow key={o.id} onboarding={o} />)}
              </ul>
            </SectionCard>
          )}

          {/* Unsaved changes sticky bar */}
          {isDirty && (
            <div className="sticky bottom-3 z-20 flex justify-end">
              <div className="rounded-2xl bg-white border border-stone-200 shadow-lg px-4 py-3 flex items-center gap-3">
                <span className="text-xs font-semibold text-stone-600">You have unsaved changes</span>
                <Button variant="ghost" size="sm" onClick={() => setDraft(item ? item.checklist.map((t) => ({ ...t })) : [])} disabled={saving}>
                  Discard
                </Button>
                <Button variant="primary" size="sm" icon={saving ? Loader2 : Save} onClick={save} disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ContactCard
// ─────────────────────────────────────────────────────────────────────────────

function ContactCard({ person, role, accent }: {
  person: Contact;
  role: string;
  accent: 'emerald' | 'brand' | 'amber';
}) {
  const name = `${person.firstName} ${person.lastName}`;
  const accentMap: Record<string, string> = {
    emerald: 'bg-emerald-50 border-emerald-200/70',
    brand:   'bg-brand-50 border-brand-200/70',
    amber:   'bg-amber-50 border-amber-200/70',
  };
  return (
    <div className={cx('rounded-xl border p-3 flex items-center gap-3', accentMap[accent])}>
      <Avatar name={name} size={40} />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{role}</p>
        <p className="text-sm font-bold text-stone-900 truncate">{name}</p>
        {person.designation?.title && (
          <p className="text-[11px] text-stone-500 truncate">{person.designation.title}</p>
        )}
        {person.employeeCode && (
          <p className="text-[11px] text-stone-400">{person.employeeCode}</p>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TrainingRow
// ─────────────────────────────────────────────────────────────────────────────

function TrainingRow({ enrollment }: { enrollment: TrainingEnrollment }) {
  const tone = TRAINING_TONE[enrollment.status] ?? 'stone';
  return (
    <li className="py-3 flex items-center gap-3">
      <span className={cx(
        'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 border',
        enrollment.status === 'COMPLETED'  ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
          : enrollment.status === 'IN_PROGRESS' ? 'bg-amber-50 border-amber-200 text-amber-600'
          : 'bg-stone-50 border-stone-200 text-stone-500',
      )}>
        <GraduationCap className="w-4 h-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-stone-900 truncate">{enrollment.program.title}</p>
        <p className="text-[11px] text-stone-500 mt-0.5">
          {enrollment.program.category.replace(/_/g, ' ')}
          {' · '}{enrollment.program.deliveryMode.replace(/_/g, ' ')}
          {enrollment.program.durationHours > 0 && ` · ${enrollment.program.durationHours}h`}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {enrollment.status === 'IN_PROGRESS' && (
          <div className="hidden sm:flex items-center gap-1.5">
            <div className="w-14 h-1.5 rounded-full bg-stone-100 overflow-hidden">
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${enrollment.progressPercentage}%` }} />
            </div>
            <span className="text-[11px] font-mono text-stone-500">{enrollment.progressPercentage}%</span>
          </div>
        )}
        <Pill tone={tone as PillTone}>{enrollment.status.replace(/_/g, ' ')}</Pill>
        {enrollment.mandatory && <Pill tone="rose">Required</Pill>}
      </div>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DocRow
// ─────────────────────────────────────────────────────────────────────────────

function DocRow({ doc }: { doc: DocItem }) {
  const now = Date.now();
  const expTs = doc.expiresAt ? new Date(doc.expiresAt).getTime() : null;
  const isExpired = expTs !== null && expTs < now;
  const isSoon    = expTs !== null && !isExpired && expTs - now < 60 * 24 * 60 * 60 * 1000;
  return (
    <li className="py-3 flex items-center gap-3">
      <span className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center flex-shrink-0">
        <FileText className="w-4 h-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-stone-900 truncate">{doc.name}</p>
        <p className="text-[11px] text-stone-500 mt-0.5">
          {doc.category.replace(/_/g, ' ')}
          {doc.fileType && ` · ${doc.fileType.toUpperCase()}`}
          {doc.expiresAt && ` · Expires ${fmtDate(doc.expiresAt)}`}
        </p>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {isExpired   && <Pill tone="rose">Expired</Pill>}
        {isSoon      && <Pill tone="amber">Expiring soon</Pill>}
        {doc.confidential && <Pill tone="stone">Confidential</Pill>}
      </div>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TeamOnboardingRow
// ─────────────────────────────────────────────────────────────────────────────

function TeamOnboardingRow({ onboarding }: { onboarding: OnboardingItem }) {
  const name = `${onboarding.employee.firstName} ${onboarding.employee.lastName}`;
  const pct  = Math.round(onboarding.progressPercentage);
  const tone = (STATUS_TONE[onboarding.status] ?? 'stone') as PillTone;
  return (
    <li className="py-3 flex items-center gap-3">
      <Avatar name={name} size={36} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-stone-900 truncate">{name}</p>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-stone-100 overflow-hidden max-w-[100px] sm:max-w-[160px]">
            <div
              className={cx(
                'h-full rounded-full',
                onboarding.status === 'OVERDUE'
                  ? 'bg-gradient-to-r from-rose-400 to-pink-400'
                  : 'bg-gradient-to-r from-emerald-400 to-teal-500',
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs font-mono text-stone-500">{pct}%</span>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-[11px] text-stone-400 hidden sm:block">
          {onboarding.completedTasks}/{onboarding.totalTasks} tasks
        </span>
        <Pill tone={tone}>{onboarding.status.replace(/_/g, ' ')}</Pill>
      </div>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TaskRow
// ─────────────────────────────────────────────────────────────────────────────

function TaskRow({
  task, onChange, readOnly,
}: {
  task: ChecklistTask;
  onChange?: (id: string, next: TaskStatus) => void;
  readOnly?: boolean;
}) {
  const Icon = CATEGORY_ICON[task.category] ?? ListChecks;
  const nextStatus: Record<TaskStatus, TaskStatus> = {
    PENDING: 'IN_PROGRESS', IN_PROGRESS: 'COMPLETED', COMPLETED: 'PENDING',
  };
  const StatusIcon = task.status === 'COMPLETED' ? CheckCircle2 : task.status === 'IN_PROGRESS' ? Clock : CircleDot;

  return (
    <li className="py-3 flex items-start gap-3">
      <span className={cx(
        'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 border mt-0.5',
        task.status === 'COMPLETED'  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : task.status === 'IN_PROGRESS' ? 'bg-amber-50 border-amber-200 text-amber-700'
          : 'bg-stone-50 border-stone-200 text-stone-500',
      )}>
        <Icon className="w-4 h-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className={cx(
              'text-sm font-semibold',
              task.status === 'COMPLETED' ? 'text-stone-500 line-through' : 'text-stone-900',
            )}>
              {task.title}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              <span className="font-semibold">{task.assignedTo}</span>
              <span className="ml-2">· {task.category.replace(/_/g, ' ')}</span>
              {task.attachmentRequired && <span className="ml-2 text-amber-700 font-semibold">· Attachment required</span>}
            </p>
            {task.description && (
              <p className="text-[11px] text-stone-500 mt-1 line-clamp-2">{task.description}</p>
            )}
          </div>
          {readOnly ? (
            <Pill tone={TASK_TONE[task.status]} icon={StatusIcon}>{task.status.replace(/_/g, ' ')}</Pill>
          ) : (
            <button
              type="button"
              onClick={() => onChange?.(task.id, nextStatus[task.status])}
              className={cx(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all flex-shrink-0',
                task.status === 'COMPLETED'  && 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
                task.status === 'IN_PROGRESS' && 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
                task.status === 'PENDING'    && 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100',
              )}
              title="Click to advance status"
            >
              <StatusIcon className="w-3 h-3" />
              {task.status.replace(/_/g, ' ')}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
