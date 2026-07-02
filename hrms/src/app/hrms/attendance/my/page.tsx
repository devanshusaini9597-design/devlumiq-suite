'use client';

/**
 * My attendance — self-service attendance wired to the real DB.
 * Persists check-in / check-out and renders the month calendar from /api/hrms/attendance.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock, MapPin, CheckCircle2, LogIn, LogOut, Calendar as CalendarIcon,
  Coffee, Home as HomeIcon, XCircle, TrendingUp, Loader2,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse, type CurrentEmployee } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  status: 'PRESENT' | 'WORK_FROM_HOME' | 'ON_LEAVE' | 'HALF_DAY' | 'WOFF' | 'HOLIDAY' | 'ABSENT';
  checkIn: string | null;
  checkOut: string | null;
  workingHours: number | null;
  notes: string | null;
}

type DayStatus = 'PRESENT' | 'WFH' | 'LEAVE' | 'HALF_DAY' | 'ABSENT' | 'WOFF' | 'HOLIDAY' | 'NONE';

function toDayStatus(s: AttendanceRecord['status']): DayStatus {
  switch (s) {
    case 'PRESENT': return 'PRESENT';
    case 'WORK_FROM_HOME': return 'WFH';
    case 'ON_LEAVE': return 'LEAVE';
    case 'HALF_DAY': return 'HALF_DAY';
    case 'ABSENT': return 'ABSENT';
    case 'WOFF': return 'WOFF';
    case 'HOLIDAY': return 'HOLIDAY';
    default: return 'NONE';
  }
}

const STATUS_TONE: Record<DayStatus, PillTone> = {
  PRESENT: 'emerald', WFH: 'sky', LEAVE: 'amber', HALF_DAY: 'violet',
  ABSENT: 'rose', WOFF: 'stone', HOLIDAY: 'stone', NONE: 'stone',
};

const STATUS_BG: Record<DayStatus, string> = {
  PRESENT:  'bg-gradient-to-br from-emerald-400 to-green-600',
  WFH:      'bg-gradient-to-br from-sky-400 to-indigo-600',
  LEAVE:    'bg-gradient-to-br from-amber-400 to-orange-600',
  HALF_DAY: 'bg-gradient-to-br from-violet-400 to-fuchsia-600',
  ABSENT:   'bg-gradient-to-br from-rose-400 to-pink-600',
  WOFF:     'bg-stone-200',
  HOLIDAY:  'bg-stone-300',
  NONE:     'bg-stone-100',
};

function toIsoDate(d: Date) { return d.toISOString().slice(0, 10); }

export default function MyAttendancePage() {
  const { t } = useLocale();
  const [now, setNow] = useState(new Date());
  const [me, setMe] = useState<CurrentEmployee | null>(null);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [monthRecords, setMonthRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tick clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Resolve current employee
  useEffect(() => {
    (async () => {
      const emp = await fetchCurrentEmployee();
      setMe(emp);
      if (!emp) {
        toastError(t('attendance.my.signInRequired'), t('attendance.my.pleaseSignIn'));
        setLoading(false);
      }
    })();
  }, []);

  const monthLabel = now.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const todayDay = now.getDate();

  const fetchData = useCallback(async () => {
    if (!me) return;
    setLoading(true);
    setError(null);
    try {
      const start = toIsoDate(new Date(year, month, 1));
      const end = toIsoDate(new Date(year, month, lastDay));
      const r = await api.get<ApiListResponse<AttendanceRecord>>('/api/hrms/attendance', {
        page: 1,
        limit: 100,
        employeeId: me.id,
        startDate: start,
        endDate: end,
      });
      setMonthRecords(r.data);
      // Identify today's record using a stable "today" string (not the per-second clock)
      const todayIso = toIsoDate(new Date());
      const today = (r.data ?? []).find((x) => toIsoDate(new Date(x.date)) === todayIso);
      setTodayRecord(today || null);
    } catch (err) {
      const msg = (err as Error).message || t('attendance.toast.loadFailed');
      setError(msg);
      toastError(t('attendance.toast.loadFailed'), msg);
    } finally {
      setLoading(false);
    }
    // Intentionally exclude `now` so the clock tick (every second) does not
    // re-trigger the API call.
  }, [me, year, month, lastDay]);

  useEffect(() => { if (me) fetchData(); }, [me, fetchData]);

  // Derive day-of-month -> status for heatmap
  const monthMap = useMemo(() => {
    const m = new Map<number, AttendanceRecord>();
    monthRecords.forEach((r) => {
      const d = new Date(r.date);
      if (d.getMonth() === month && d.getFullYear() === year) {
        m.set(d.getDate(), r);
      }
    });
    return m;
  }, [monthRecords, month, year]);

  const monthCells = useMemo(() => Array.from({ length: lastDay }, (_, i) => {
    const day = i + 1;
    const d = new Date(year, month, day);
    const dow = d.getDay();
    const rec = monthMap.get(day);
    let status: DayStatus = 'NONE';
    if (rec) status = toDayStatus(rec.status);
    else if (day > todayDay) status = 'NONE';
    else if (dow === 0 || dow === 6) status = 'WOFF';
    return { day, status, dow };
  }), [lastDay, year, month, todayDay, monthMap]);

  const counts = useMemo(() => {
    const c: Record<DayStatus, number> = { PRESENT:0,WFH:0,LEAVE:0,HALF_DAY:0,ABSENT:0,WOFF:0,HOLIDAY:0,NONE:0 };
    monthCells.forEach((d) => { c[d.status]++; });
    return c;
  }, [monthCells]);

  const firstDow = new Date(year, month, 1).getDay();
  const calendarCells: Array<{ day: number; status: DayStatus } | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...monthCells.map((d) => ({ day: d.day, status: d.status })),
  ];

  const checkedIn = todayRecord?.checkIn ? new Date(todayRecord.checkIn) : null;
  const checkedOut = todayRecord?.checkOut ? new Date(todayRecord.checkOut) : null;

  async function doCheckIn() {
    if (!me) return;
    setActing(true);
    try {
      await api.post('/api/hrms/attendance', {
        employeeId: me.id,
        date: toIsoDate(now),
        status: 'PRESENT',
        checkIn: now.toISOString(),
      });
      toastSuccess(t('attendance.my.checkedIn'), now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      await fetchData();
    } catch (err) {
      toastError(t('attendance.my.checkInFailed'), (err as Error).message);
    } finally {
      setActing(false);
    }
  }

  async function doCheckOut() {
    if (!me || !todayRecord) return;
    setActing(true);
    try {
      await api.put(`/api/hrms/attendance/${todayRecord.id}`, {
        checkOut: now.toISOString(),
      });
      toastSuccess(t('attendance.my.checkedOut'), now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      await fetchData();
    } catch (err) {
      toastError(t('attendance.my.checkOutFailed'), (err as Error).message);
    } finally {
      setActing(false);
    }
  }

  const elapsed = checkedIn && !checkedOut
    ? Math.floor((now.getTime() - checkedIn.getTime()) / 1000)
    : 0;
  function fmtElapsed(s: number) {
    const h = Math.floor(s / 3600).toString().padStart(2, '0');
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }

  const state: 'idle' | 'working' | 'done' =
    !checkedIn ? 'idle' : !checkedOut ? 'working' : 'done';

  const recentDays = useMemo(() => {
    const sorted = [...monthRecords]
      .filter((r) => new Date(r.date).getDate() <= todayDay)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
    return sorted;
  }, [monthRecords, todayDay]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('attendance.eyebrow')}
        title={t('attendance.my.title')}
        description={t('attendance.my.description')}
        icon={Clock}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('attendance.eyebrow') }, { label: t('attendance.my.title') }]}
      />

      {/* Clock + check-in card */}
      <SectionCard padding="none">
        <div className="relative overflow-hidden rounded-2xl p-5 sm:p-7 bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 text-white">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl bg-brand-500/30" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl bg-teal-500/20" />
          <div className="relative flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10">
            {/* Time */}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-300">
                {now.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' })}
              </p>
              <p className="mt-1 text-4xl sm:text-5xl font-extrabold font-mono tracking-tight tabular-nums">
                {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs text-stone-300">
                <MapPin className="w-3.5 h-3.5" />
                Bangalore · IST
              </div>
            </div>

            {/* Status card */}
            <div className="flex-1 rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-stone-400">{t('attendance.my.today')}</p>
                  <p className="text-lg font-bold mt-0.5">
                    {state === 'idle'    && t('attendance.my.notCheckedIn')}
                    {state === 'working' && t('attendance.my.currentlyWorking')}
                    {state === 'done'    && t('attendance.my.dayComplete')}
                  </p>
                </div>
                <Pill tone={state === 'working' ? 'emerald' : state === 'done' ? 'sky' : 'amber'}>
                  {state === 'working' ? t('attendance.my.active') : state === 'done' ? t('attendance.my.done') : t('attendance.my.idle')}
                </Pill>
              </div>

              {/* Timeline */}
              <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <TimeTick label={t('attendance.field.checkIn')}  value={checkedIn  ? checkedIn.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'} />
                <TimeTick label={t('attendance.my.elapsed')}   value={state === 'working' ? fmtElapsed(elapsed) : checkedIn && checkedOut ? fmtElapsed(Math.floor((checkedOut.getTime() - checkedIn.getTime()) / 1000)) : '—'} />
                <TimeTick label={t('attendance.field.checkOut')} value={checkedOut ? checkedOut.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'} />
              </div>

              <div className="mt-5 flex items-center gap-2">
                {!me ? (
                  <Button variant="secondary" disabled className="!bg-white/10 !text-white !border-white/20">
                    {t('attendance.my.signInToCheckIn')}
                  </Button>
                ) : state === 'idle' ? (
                  <Button variant="primary" icon={LogIn} onClick={doCheckIn} disabled={acting}>
                    {acting ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('attendance.my.checkingIn')}</span> : t('attendance.my.checkInNow')}
                  </Button>
                ) : state === 'working' ? (
                  <>
                    <Button variant="primary" icon={LogOut} onClick={doCheckOut} disabled={acting}>
                      {acting ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('attendance.my.checkingOut')}</span> : t('attendance.my.checkOutAction')}
                    </Button>
                    <Button variant="secondary" icon={Coffee} className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20" disabled>
                      {t('attendance.my.startBreak')}
                    </Button>
                  </>
                ) : (
                  <Pill tone="emerald" icon={CheckCircle2}>{t('attendance.my.dayComplete')}</Pill>
                )}
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Error state */}
      {error && !loading && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rose-800">{t('attendance.toast.loadFailed')}</p>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => me && fetchData()}>{t('attendance.my.retry')}</Button>
        </div>
      )}

      {/* Monthly KPIs */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[112px] rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard label={t('attendance.stats.present')}  value={counts.PRESENT}  icon={CheckCircle2} accent="emerald" hint={t('attendance.my.onSiteDays')} />
          <StatCard label={t('attendance.stats.wfh')}      value={counts.WFH}      icon={HomeIcon}     accent="sky"     hint={t('attendance.stats.wfhHint')} />
          <StatCard label={t('attendance.stats.leave')}    value={counts.LEAVE + counts.HALF_DAY} icon={CalendarIcon} accent="amber" hint={t('attendance.stats.leaveHint')} />
          <StatCard label={t('attendance.stats.absent')}   value={counts.ABSENT}   icon={XCircle}      accent="rose"    hint={t('attendance.stats.absentHint')} />
        </div>
      )}

      {/* Calendar heatmap */}
      <SectionCard
        title={t('attendance.my.monthOverview', { month: monthLabel })}
        description={t('attendance.my.dailyStatusHover')}
        actions={
          <div className="hidden sm:flex items-center gap-2 text-[10px] font-semibold text-stone-500">
            <Legend tone="PRESENT"  label={t('attendance.stats.present')} />
            <Legend tone="WFH"      label={t('attendance.stats.wfh')} />
            <Legend tone="LEAVE"    label={t('attendance.dayStatus.LEAVE')} />
            <Legend tone="HALF_DAY" label={t('attendance.my.legendHalf')} />
            <Legend tone="ABSENT"   label={t('attendance.stats.absent')} />
            <Legend tone="WOFF"     label={t('attendance.status.WOFF')} />
          </div>
        }
      >
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {['S','M','T','W','T','F','S'].map((d, i) => (
            <div key={i} className="text-center text-[10px] font-bold uppercase tracking-wider text-stone-400 pb-1">{d}</div>
          ))}
          {calendarCells.map((c, i) => (
            c === null ? (
              <div key={i} className="aspect-square" />
            ) : (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.005 }}
                title={`${monthLabel} ${c.day} · ${c.status}`}
                className={cx(
                  'aspect-square rounded-lg flex items-start justify-end p-1.5 relative overflow-hidden transition-transform hover:scale-105 cursor-default',
                  STATUS_BG[c.status],
                  c.status === 'NONE' ? 'text-stone-400 border border-stone-200/60' : 'text-white',
                  c.status !== 'NONE' && 'shadow-sm'
                )}
              >
                <span className={cx('text-[10px] sm:text-xs font-bold', c.status === 'WOFF' && 'text-stone-500', c.status === 'HOLIDAY' && 'text-stone-600')}>
                  {c.day}
                </span>
              </motion.div>
            )
          ))}
        </div>

        {/* Mobile legend */}
        <div className="mt-4 flex sm:hidden flex-wrap gap-1.5 text-[10px] font-semibold">
          <Legend tone="PRESENT" label={t('attendance.stats.present')} />
          <Legend tone="WFH"     label={t('attendance.stats.wfh')} />
          <Legend tone="LEAVE"   label={t('attendance.dayStatus.LEAVE')} />
          <Legend tone="ABSENT"  label={t('attendance.stats.absent')} />
          <Legend tone="WOFF"    label={t('attendance.my.legendOff')} />
        </div>
      </SectionCard>

      {/* Recent activity */}
      <SectionCard title={t('attendance.my.recentActivity')} description={loading ? t('employees.loadingEllipsis') : t('attendance.my.last5Entries')}>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
          </div>
        ) : recentDays.length === 0 ? (
          <EmptyState icon={Clock} title={t('attendance.my.noAttendanceYet')} description={t('attendance.my.checkInAboveHint')} />
        ) : (
          <ul className="divide-y divide-stone-100">
            <AnimatePresence>
            {recentDays.map((r, i) => {
              const day = new Date(r.date).getDate();
              const status = toDayStatus(r.status);
              const ci = r.checkIn ? new Date(r.checkIn).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null;
              const co = r.checkOut ? new Date(r.checkOut).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null;
              return (
                <motion.li
                  key={r.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-3 px-2 py-2.5"
                >
                  <div className={cx('w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold', STATUS_BG[status])}>
                    {day}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900">{monthLabel.split(' ')[0]} {day}</p>
                    <p className="text-[11px] text-stone-500 font-mono">
                      {ci ?? '—'} {co ? `→ ${co}` : ''} {r.workingHours ? `· ${r.workingHours.toFixed(1)}h` : ''}
                      {!ci && status !== 'WOFF' && t('attendance.my.noCheckIn')}
                    </p>
                  </div>
                  <Pill tone={STATUS_TONE[status]}>{t(`attendance.dayStatus.${status}`)}</Pill>
                </motion.li>
              );
            })}
            </AnimatePresence>
          </ul>
        )}
        <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
          <span className="inline-flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> {t('attendance.my.summary', { month: monthLabel })}</span>
          <span className="font-semibold text-stone-700">{counts.PRESENT + counts.WFH} / {counts.PRESENT + counts.WFH + counts.LEAVE + counts.HALF_DAY + counts.ABSENT} {t('attendance.my.workingDays')}</span>
        </div>
      </SectionCard>
    </div>
  );
}

function TimeTick({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{label}</p>
      <p className="text-sm font-extrabold font-mono tabular-nums mt-0.5">{value}</p>
    </div>
  );
}

function Legend({ tone, label }: { tone: DayStatus; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cx('w-2.5 h-2.5 rounded', STATUS_BG[tone])} />
      {label}
    </span>
  );
}
