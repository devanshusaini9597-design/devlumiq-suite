'use client';

/**
 * AttendanceWidget — live check-in / check-out card for ANY dashboard.
 * Self-contained: resolves the current employee, fetches today's attendance,
 * and exposes Check In / Check Out / Break actions.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  LogIn, LogOut, Coffee, Loader2, MapPin, Clock,
  CheckCircle2, AlertCircle,
} from 'lucide-react';
import { api, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { Button, Pill, cx } from '@/components/hrms/ui';

interface TodayRecord {
  id: string;
  date: string;
  status: string;
  checkIn: string | null;
  checkOut: string | null;
  breakDuration: number | null;
  workingHours: number | null;
}

export default function AttendanceWidget() {
  const [now, setNow] = useState(new Date());
  const [me, setMe] = useState<{ id: string } | null>(null);
  const [todayRecord, setTodayRecord] = useState<TodayRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Live clock
  useEffect(() => {
    intervalRef.current = setInterval(() => setNow(new Date()), 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const toIsoDate = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const load = useCallback(async () => {
    try {
      const employee = await fetchCurrentEmployee();
      if (!employee?.id) { setLoading(false); return; }
      setMe(employee);

      const today = toIsoDate(new Date());
      const res = await api.get<{ data: TodayRecord[] }>('/api/hrms/attendance', {
        date: today,
        employeeId: employee.id,
        limit: 1,
      });
      const rec = (res.data ?? []).find((r: TodayRecord) => r.date.startsWith(today));
      setTodayRecord(rec ?? null);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const checkedIn = todayRecord?.checkIn ? new Date(todayRecord.checkIn) : null;
  const checkedOut = todayRecord?.checkOut ? new Date(todayRecord.checkOut) : null;

  const state: 'idle' | 'working' | 'done' =
    !checkedIn ? 'idle' : !checkedOut ? 'working' : 'done';

  const elapsed = checkedIn && !checkedOut
    ? Math.floor((now.getTime() - checkedIn.getTime()) / 1000)
    : checkedIn && checkedOut
      ? Math.floor((checkedOut.getTime() - checkedIn.getTime()) / 1000)
      : 0;

  function fmtElapsed(s: number) {
    const h = Math.floor(s / 3600).toString().padStart(2, '0');
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }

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
      toastSuccess('Checked in', now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      await load();
    } catch (err) {
      toastError('Check-in failed', (err as Error).message);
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
      toastSuccess('Checked out', now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      await load();
    } catch (err) {
      toastError('Check-out failed', (err as Error).message);
    } finally {
      setActing(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="h-24 bg-stone-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!me) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-stone-400 text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>Could not resolve your employee record.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 text-white shadow-lg">
      <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full blur-3xl bg-brand-500/25" />
      <div className="absolute -bottom-20 -left-20 w-56 h-56 rounded-full blur-3xl bg-teal-500/15" />

      <div className="relative flex flex-col lg:flex-row lg:items-center gap-5 lg:gap-8">
        {/* Clock */}
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand-300">
            {now.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' })}
          </p>
          <p className="mt-1 text-3xl sm:text-4xl font-extrabold font-mono tracking-tight tabular-nums">
            {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
          <div className="mt-1 flex items-center gap-2 text-xs text-stone-400">
            <MapPin className="w-3.5 h-3.5" />
            <span>Local time</span>
          </div>
        </div>

        {/* Status card */}
        <div className="flex-1 rounded-xl border border-white/10 bg-white/5 backdrop-blur p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-stone-500">Today</p>
              <p className="text-base font-bold mt-0.5">
                {state === 'idle' && 'Not checked in yet'}
                {state === 'working' && 'Currently working'}
                {state === 'done' && 'Day complete'}
              </p>
            </div>
            <Pill tone={state === 'working' ? 'emerald' : state === 'done' ? 'sky' : 'amber'}>
              {state === 'working' ? 'Active' : state === 'done' ? 'Done' : 'Idle'}
            </Pill>
          </div>

          {/* Timeline */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <TimeTick label="Check in" value={checkedIn ? checkedIn.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'} />
            <TimeTick label="Elapsed" value={state === 'working' ? fmtElapsed(elapsed) : checkedIn && checkedOut ? fmtElapsed(elapsed) : '—'} />
            <TimeTick label="Check out" value={checkedOut ? checkedOut.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'} />
          </div>

          {/* Actions */}
          <div className="mt-4 flex items-center gap-2">
            {state === 'idle' ? (
              <Button variant="primary" icon={LogIn} onClick={doCheckIn} disabled={acting}>
                {acting ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Checking in…</span> : 'Check in now'}
              </Button>
            ) : state === 'working' ? (
              <>
                <Button variant="primary" icon={LogOut} onClick={doCheckOut} disabled={acting}>
                  {acting ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Checking out…</span> : 'Check out'}
                </Button>
                <Button variant="secondary" icon={Coffee} className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20" disabled>
                  Start break
                </Button>
              </>
            ) : (
              <Pill tone="emerald" icon={CheckCircle2}>Day complete</Pill>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="relative mt-3 flex items-center gap-2 text-rose-300 text-xs bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </div>
      )}
    </div>
  );
}

function TimeTick({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-0.5">{label}</p>
      <p className="font-mono font-semibold text-stone-200">{value}</p>
    </div>
  );
}
