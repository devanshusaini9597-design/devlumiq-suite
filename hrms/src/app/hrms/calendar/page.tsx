'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Users, Clock, Star, Plus, Trash2, Loader2, Pencil, Check, X, HelpCircle, MapPin } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Modal, Field, inputClass, Avatar,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError, type ApiListResponse } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface CalendarEvent {
  id: string; type: string;
  title: string; date: string; endDate?: string | null; description?: string | null;
  employeeId?: string | null; employeeName?: string | null;
  department?: string | null; color?: string | null;
  location?: string | null;
  isCustom?: boolean;
  attendees?: EventAttendee[];
  createdBy?: { id: string; firstName: string; lastName: string } | null;
}

interface EventAttendee {
  id: string;
  rsvpStatus: string;
  respondedAt?: string | null;
  employee: { id: string; firstName: string; lastName: string; photoUrl?: string | null };
}

interface Employee { id: string; firstName: string; lastName: string; employeeCode: string; }

const TYPE_CONFIG: Record<string, { tone: PillTone; label: string; color: string }> = {
  HOLIDAY:        { tone: 'rose',    label: 'Holiday',     color: 'bg-rose-100 text-rose-700 border-rose-200' },
  LEAVE:          { tone: 'amber',   label: 'Leave',       color: 'bg-amber-100 text-amber-700 border-amber-200' },
  WORK_FROM_HOME: { tone: 'emerald', label: 'WFH',         color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  ABSENT:         { tone: 'stone',   label: 'Absent',      color: 'bg-stone-100 text-stone-700 border-stone-200' },
  EVENT:          { tone: 'brand',   label: 'Event',       color: 'bg-brand-50 text-brand-700 border-brand-200' },
  MEETING:        { tone: 'violet',  label: 'Meeting',     color: 'bg-violet-100 text-violet-700 border-violet-200' },
  ANNOUNCEMENT:   { tone: 'sky',     label: 'Announcement',color: 'bg-sky-100 text-sky-700 border-sky-200' },
  DEADLINE:       { tone: 'rose',    label: 'Deadline',    color: 'bg-rose-100 text-rose-700 border-rose-200' },
};

const RSVP_CONFIG: Record<string, { label: string; icon: typeof Check; color: string }> = {
  ACCEPTED: { label: 'Accepted', icon: Check,       color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  DECLINED: { label: 'Declined', icon: X,           color: 'text-rose-600 bg-rose-50 border-rose-200' },
  MAYBE:    { label: 'Maybe',    icon: HelpCircle,  color: 'text-amber-600 bg-amber-50 border-amber-200' },
  PENDING:  { label: 'Pending',  icon: Clock,       color: 'text-stone-500 bg-stone-50 border-stone-200' },
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function isSameDay(a: Date, b: Date) {
  return a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}

const BLANK_EVENT = { title: '', type: 'EVENT', date: '', endDate: '', description: '', department: '', location: '', attendeeIds: [] as string[] };

export default function CalendarPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string } | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [today] = useState(new Date());
  const [current, setCurrent] = useState(() => new Date());
  const [selected, setSelected] = useState<Date | null>(null);
  const [filterType, setFilterType] = useState('');
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState(BLANK_EVENT);
  const [saving, setSaving] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState<CalendarEvent | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [editForm, setEditForm] = useState(BLANK_EVENT);
  const [viewingEvent, setViewingEvent] = useState<CalendarEvent | null>(null);
  const [rsvpSaving, setRsvpSaving] = useState(false);
  const [allEmployees, setAllEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as { id: string }); });
    api.get<ApiListResponse<Employee>>('/api/hrms/employees', { limit: 500 })
      .then(res => setAllEmployees(res.data ?? []))
      .catch(() => {});
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_CALENDAR_EVENTS') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { year: String(current.getFullYear()), month: String(current.getMonth() + 1) };
      const [res, evRes] = await Promise.all([
        api.get<{ data: CalendarEvent[] }>('/api/hrms/calendar', params),
        api.get<{ data: Array<{ id: string; title: string; description?: string | null; type: string; startDate: string; endDate: string; location?: string | null; attendees?: EventAttendee[]; createdBy?: { id: string; firstName: string; lastName: string } | null }> }>('/api/hrms/calendar/events', params),
      ]);
      const toDate = (d: string) => typeof d === 'string' ? d.slice(0, 10) : new Date(d).toISOString().slice(0, 10);
      const rawHolidays = (res.data ?? []).map((e: CalendarEvent) => ({
        ...e,
        date: toDate(e.date),
        endDate: e.endDate ? toDate(e.endDate) : null,
      }));
      const customEvents: CalendarEvent[] = (evRes.data ?? []).map(e => ({
        id: e.id, type: e.type, title: e.title,
        date: toDate(e.startDate), endDate: toDate(e.endDate),
        description: e.description, location: e.location,
        attendees: e.attendees, createdBy: e.createdBy,
        isCustom: true,
      }));
      setEvents([...rawHolidays, ...customEvents]);
    } catch { toastError('Failed to load calendar'); }
    finally { setLoading(false); }
  }, [current]);

  useEffect(() => { if (role) load(); }, [load, role]);

  async function createEvent() {
    if (!form.title.trim() || !form.date) return toastError('Title and date are required');
    setSaving(true);
    try {
      if (form.type === 'HOLIDAY') {
        await api.post('/api/hrms/calendar', { title: form.title, date: form.date, endDate: form.endDate || null, description: form.description, type: 'HOLIDAY', createdById: currentEmployee?.id });
      } else {
        await api.post('/api/hrms/calendar/events', { title: form.title, description: form.description, type: form.type, startDate: form.date, endDate: form.endDate || form.date, location: form.location, attendeeIds: form.attendeeIds });
      }
      toastSuccess('Event created');
      setCreateModal(false);
      setForm(BLANK_EVENT);
      load();
    } catch { toastError('Failed to create event'); }
    finally { setSaving(false); }
  }

  async function openEdit(e: CalendarEvent) {
    setEditForm({ title: e.title, type: e.type, date: e.date, endDate: e.endDate ?? '', description: e.description ?? '', department: e.department ?? '', location: e.location ?? '', attendeeIds: (e.attendees ?? []).map(a => a.employee.id) });
    setEditingEvent(e);
  }

  async function updateEvent() {
    if (!editingEvent || !editForm.title.trim() || !editForm.date) return toastError('Title and date are required');
    setSaving(true);
    try {
      if (editingEvent.isCustom) {
        await api.patch(`/api/hrms/calendar/events/${editingEvent.id}`, { title: editForm.title, description: editForm.description, type: editForm.type, startDate: editForm.date, endDate: editForm.endDate || editForm.date, location: editForm.location, attendeeIds: editForm.attendeeIds });
      } else {
        await api.patch(`/api/hrms/calendar/${editingEvent.id}`, { title: editForm.title, description: editForm.description || null, endDate: editForm.endDate || null });
      }
      toastSuccess('Event updated');
      setEditingEvent(null);
      if (viewingEvent?.id === editingEvent.id) setViewingEvent(null);
      load();
    } catch { toastError('Failed to update event'); }
    finally { setSaving(false); }
  }

  async function deleteEvent() {
    if (!deletingEvent) return;
    try {
      if (deletingEvent.isCustom) {
        await api.delete(`/api/hrms/calendar/events/${deletingEvent.id}`);
      } else {
        await api.delete(`/api/hrms/calendar/${deletingEvent.id}`);
      }
      toastSuccess('Event deleted');
      setDeletingEvent(null);
      if (viewingEvent?.id === deletingEvent.id) setViewingEvent(null);
      load();
    } catch { toastError('Failed to delete event'); }
  }

  async function handleRsvp(eventId: string, status: string) {
    setRsvpSaving(true);
    try {
      await api.patch(`/api/hrms/calendar/events/${eventId}/rsvp`, { status });
      toastSuccess('RSVP saved', status === 'ACCEPTED' ? 'You accepted this event' : status === 'DECLINED' ? 'You declined this event' : 'Marked as maybe');
      load();
      if (viewingEvent?.id === eventId) {
        const updated = await api.get<{ data: CalendarEvent[] }>('/api/hrms/calendar/events', { year: String(current.getFullYear()), month: String(current.getMonth() + 1) });
        const ev = (updated.data ?? []).find((e: { id: string }) => e.id === eventId);
        if (ev) setViewingEvent({ ...ev, date: (ev as unknown as { startDate: string }).startDate?.slice(0, 10) ?? viewingEvent.date, isCustom: true });
      }
    } catch { toastError('Failed to update RSVP'); }
    finally { setRsvpSaving(false); }
  }

  // Build calendar grid
  const year  = current.getFullYear();
  const month = current.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (grid.length % 7 !== 0) grid.push(null);

  function eventsForDay(day: number): CalendarEvent[] {
    const d = new Date(year, month, day);
    return events.filter(e => {
      const start = new Date(e.date);
      const end   = e.endDate ? new Date(e.endDate) : start;
      return d >= start && d <= end && (!filterType || e.type === filterType);
    });
  }

  const selectedEvents = selected ? eventsForDay(selected.getDate()) : [];
  const upcomingEvents = events
    .filter(e => new Date(e.date) >= today && (!filterType || e.type === filterType))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 10);

  const holidays = events.filter(e => e.type === 'HOLIDAY').length;
  const leaves   = events.filter(e => e.type === 'LEAVE').length;
  const wfh      = events.filter(e => e.type === 'WORK_FROM_HOME').length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('hrmsCalendar.eyebrow')}
        title={t('hrmsCalendar.title')}
        description={t('hrmsCalendar.description')}
        icon={CalendarDays}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Calendar' }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={() => { setForm({ ...BLANK_EVENT, date: new Date().toISOString().slice(0, 10) }); setCreateModal(true); }}>Add Event</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="This Month Events" value={events.length} icon={CalendarDays} accent="brand" />
        <StatCard label="Holidays" value={holidays} icon={Star} accent="rose" />
        <StatCard label="On Leave" value={leaves} icon={Clock} accent="amber" />
        <StatCard label="WFH Today" value={wfh} icon={Users} accent="violet" />
      </div>

      {/* Type filter */}
      <div className="flex gap-1.5 flex-wrap">
        {(['', 'HOLIDAY', 'LEAVE', 'WORK_FROM_HOME', 'ABSENT', 'EVENT', 'MEETING', 'ANNOUNCEMENT', 'DEADLINE'] as const).map(t => (
          <button key={t} onClick={() => setFilterType(t)}
            className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all', filterType === t ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600')}>
            {t ? (TYPE_CONFIG[t]?.label ?? t) : 'All'}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Calendar grid */}
        <div className="lg:col-span-2">
          <SectionCard padding="md">
            {/* Month nav */}
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
              <h2 className="font-semibold text-stone-900 text-lg">{MONTHS[month]} {year}</h2>
              <button onClick={() => setCurrent(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"><ChevronRight className="w-4 h-4" /></button>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 mb-2">
              {DAYS.map(d => <div key={d} className="text-center text-[11px] font-semibold text-stone-400 uppercase tracking-wide py-1">{d}</div>)}
            </div>

            {/* Calendar cells */}
            {loading ? (
              <div className="grid grid-cols-7 gap-1">{Array.from({ length: 35 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {grid.map((day, idx) => {
                  if (!day) return <div key={idx} />;
                  const dayDate  = new Date(year, month, day);
                  const isToday  = isSameDay(dayDate, today);
                  const isSel    = selected ? isSameDay(dayDate, selected) : false;
                  const dayEvts  = eventsForDay(day);
                  const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
                  return (
                    <button key={idx} onClick={() => setSelected(isSel ? null : dayDate)}
                      className={cx(
                        'relative flex flex-col items-center rounded-xl p-1.5 min-h-[52px] transition-all text-center',
                        isToday  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20' :
                        isSel    ? 'bg-brand-50 border border-brand-300 text-brand-700' :
                        isWeekend ? 'text-stone-400 hover:bg-stone-50' : 'text-stone-700 hover:bg-stone-100',
                      )}>
                      <span className={cx('text-xs font-semibold', isToday ? 'text-white' : '')}>{day}</span>
                      {dayEvts.length > 0 && (
                        <div className="flex gap-0.5 mt-auto flex-wrap justify-center">
                          {dayEvts.slice(0, 3).map((e, i) => (
                            <div key={i} className={cx('w-1.5 h-1.5 rounded-full', isToday ? 'bg-white/70' : e.type === 'HOLIDAY' ? 'bg-rose-400' : e.type === 'LEAVE' ? 'bg-amber-400' : e.type === 'WORK_FROM_HOME' ? 'bg-emerald-400' : 'bg-stone-400')} />
                          ))}
                          {dayEvts.length > 3 && <span className={cx('text-[8px] font-bold', isToday ? 'text-white/70' : 'text-stone-400')}>+{dayEvts.length - 3}</span>}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected day events */}
            {selected && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-sm font-semibold text-stone-700 mb-2">
                  {selected.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
                {selectedEvents.length === 0 ? (
                  <p className="text-sm text-stone-400 italic">No events on this day.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedEvents.map(e => (
                      <button key={e.id} onClick={() => e.isCustom ? setViewingEvent(e) : undefined}
                        className={cx('w-full text-left flex items-start gap-2 rounded-lg border px-3 py-2 transition-colors', TYPE_CONFIG[e.type]?.color ?? 'bg-stone-50 border-stone-200 text-stone-700', e.isCustom && 'hover:shadow-sm cursor-pointer')}>
                        <Pill tone={TYPE_CONFIG[e.type]?.tone ?? 'stone'}>{TYPE_CONFIG[e.type]?.label ?? e.type}</Pill>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold">{e.title}</p>
                          {e.employeeName && <p className="text-[11px] opacity-70">{e.employeeName}</p>}
                          {e.location && <p className="text-[11px] opacity-70 flex items-center gap-1"><MapPin className="w-2.5 h-2.5" />{e.location}</p>}
                          {e.attendees && e.attendees.length > 0 && (
                            <p className="text-[11px] opacity-70 flex items-center gap-1"><Users className="w-2.5 h-2.5" />{e.attendees.length} attendee{e.attendees.length !== 1 ? 's' : ''}</p>
                          )}
                        </div>
                        {canManage && (
                          <button onClick={ev => { ev.stopPropagation(); openEdit(e); }} className="p-1 rounded text-stone-300 hover:text-brand-500 transition-colors shrink-0" title="Edit event"><Pencil className="w-3.5 h-3.5" /></button>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Upcoming events */}
        <div>
          <SectionCard title="Upcoming Events" padding="md">
            {loading ? (
              <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
            ) : upcomingEvents.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No upcoming events" description="All clear for the rest of the month" />
            ) : (
              <div className="space-y-2">
                {upcomingEvents.map(e => {
                  const d = new Date(e.date);
                  const isThisWeek = (d.getTime() - today.getTime()) / 86400000 <= 7;
                  return (
                    <div key={e.id} className="flex items-start gap-3 p-2.5 rounded-xl border border-stone-200/60 bg-white/80 backdrop-blur-sm hover:shadow-sm transition-all duration-200">
                      <div className={cx('flex flex-col items-center justify-center rounded-lg w-10 h-10 shrink-0 text-white text-center', e.type === 'HOLIDAY' ? 'bg-rose-500' : e.type === 'LEAVE' ? 'bg-amber-500' : e.type === 'WORK_FROM_HOME' ? 'bg-emerald-500' : 'bg-stone-400')}>
                        <span className="text-[10px] font-bold leading-none uppercase">{MONTHS[d.getMonth()].slice(0, 3)}</span>
                        <span className="text-sm font-bold leading-none">{d.getDate()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-stone-900 leading-snug">{e.title}</p>
                        {e.employeeName && <p className="text-[11px] text-stone-500">{e.employeeName}</p>}
                        {isThisWeek && <span className="text-[10px] font-semibold text-rose-600">This week</span>}
                      </div>
                      {canManage && (
                          <div className="flex gap-0.5">
                            <button onClick={() => openEdit(e)} className="p-1 rounded text-stone-300 hover:text-brand-500 transition-colors" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeletingEvent(e)} className="p-1 rounded text-stone-300 hover:text-rose-500 transition-colors" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Add Calendar Event" size="md">
        <div className="space-y-4">
          <Field label="Event Title" required><input className={inputClass} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. All-hands meeting" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type">
              <select className={inputClass} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                <option value="EVENT">Event</option>
                <option value="MEETING">Meeting</option>
                <option value="ANNOUNCEMENT">Announcement</option>
                <option value="DEADLINE">Deadline</option>
                <option value="HOLIDAY">Holiday</option>
              </select>
            </Field>
            <Field label="Location"><input className={inputClass} value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Room / link" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date" required><input type="date" className={inputClass} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></Field>
            <Field label="End Date"><input type="date" className={inputClass} value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
          </div>
          <Field label="Description"><textarea className={cx(inputClass, 'min-h-[64px]')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional details..." /></Field>
          {form.type !== 'HOLIDAY' && (
            <Field label="Invite Attendees" hint="Hold Ctrl/Cmd to select multiple">
              <select multiple className={cx(inputClass, 'min-h-[100px]')} value={form.attendeeIds}
                onChange={e => setForm(f => ({ ...f, attendeeIds: Array.from(e.target.selectedOptions, o => o.value) }))}>
                {allEmployees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
                ))}
              </select>
            </Field>
          )}
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="secondary" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={createEvent} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Add Event</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!editingEvent} onClose={() => setEditingEvent(null)} title="Edit Calendar Event" size="md">
        <div className="space-y-4">
          <Field label="Event Title" required><input className={inputClass} value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type">
              <select className={inputClass} value={editForm.type} onChange={e => setEditForm(f => ({ ...f, type: e.target.value }))} disabled={!editingEvent?.isCustom}>
                <option value="EVENT">Event</option>
                <option value="MEETING">Meeting</option>
                <option value="ANNOUNCEMENT">Announcement</option>
                <option value="DEADLINE">Deadline</option>
                <option value="HOLIDAY">Holiday</option>
              </select>
            </Field>
            <Field label="Location"><input className={inputClass} value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))} placeholder="Room / link" disabled={!editingEvent?.isCustom} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date" required><input type="date" className={inputClass} value={editForm.date} onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))} /></Field>
            <Field label="End Date"><input type="date" className={inputClass} value={editForm.endDate} onChange={e => setEditForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
          </div>
          <Field label="Description"><textarea className={cx(inputClass, 'min-h-[64px]')} value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></Field>
          {editingEvent?.isCustom && (
            <Field label="Attendees" hint="Hold Ctrl/Cmd to select multiple">
              <select multiple className={cx(inputClass, 'min-h-[100px]')} value={editForm.attendeeIds}
                onChange={e => setEditForm(f => ({ ...f, attendeeIds: Array.from(e.target.selectedOptions, o => o.value) }))}>
                {allEmployees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
                ))}
              </select>
            </Field>
          )}
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="secondary" onClick={() => setEditingEvent(null)}>Cancel</Button>
            <Button variant="primary" onClick={updateEvent} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Save Changes</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deletingEvent} onClose={() => setDeletingEvent(null)} onConfirm={deleteEvent} title="Delete Event" description={`Delete "${deletingEvent?.title}"?`} confirmLabel="Delete" destructive />

      {/* Event detail / RSVP modal */}
      <Modal open={!!viewingEvent} onClose={() => setViewingEvent(null)} title={viewingEvent?.title ?? ''} size="md">
        {viewingEvent && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 flex-wrap">
              <Pill tone={TYPE_CONFIG[viewingEvent.type]?.tone ?? 'stone'}>{TYPE_CONFIG[viewingEvent.type]?.label ?? viewingEvent.type}</Pill>
              <span className="text-sm text-stone-500">
                {new Date(viewingEvent.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                {viewingEvent.endDate && viewingEvent.endDate !== viewingEvent.date && (
                  <> &rarr; {new Date(viewingEvent.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</>
                )}
              </span>
              {viewingEvent.location && (
                <span className="flex items-center gap-1 text-sm text-stone-500"><MapPin className="w-3.5 h-3.5" />{viewingEvent.location}</span>
              )}
            </div>

            {viewingEvent.description && (
              <p className="text-sm text-stone-700 leading-relaxed">{viewingEvent.description}</p>
            )}

            {/* RSVP buttons */}
            {(() => {
              const myRsvp = viewingEvent.attendees?.find(a => a.employee.id === currentEmployee?.id);
              const isInvited = !!myRsvp;
              if (!isInvited) return null;
              const cur = myRsvp.rsvpStatus;
              return (
                <div className="pt-1">
                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Your RSVP</p>
                  <div className="flex gap-2 flex-wrap">
                    {(['ACCEPTED', 'MAYBE', 'DECLINED'] as const).map(s => {
                      const cfg = RSVP_CONFIG[s];
                      const Icon = cfg.icon;
                      const isActive = cur === s;
                      return (
                        <button key={s} disabled={rsvpSaving}
                          onClick={() => handleRsvp(viewingEvent.id, s)}
                          className={cx('flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all', isActive ? cfg.color + ' ring-1 ring-offset-1 ring-current' : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50')}>
                          {rsvpSaving && isActive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
                          {cfg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Attendee list */}
            {viewingEvent.attendees && viewingEvent.attendees.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Attendees ({viewingEvent.attendees.length})</p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {viewingEvent.attendees.map(a => {
                    const cfg = RSVP_CONFIG[a.rsvpStatus] ?? RSVP_CONFIG.PENDING;
                    const Icon = cfg.icon;
                    return (
                      <div key={a.id} className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg hover:bg-stone-50">
                        <Avatar name={`${a.employee.firstName} ${a.employee.lastName}`} size={28} photoUrl={a.employee.photoUrl ?? undefined} />
                        <span className="flex-1 text-sm text-stone-800">{a.employee.firstName} {a.employee.lastName}</span>
                        <span className={cx('flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border', cfg.color)}>
                          <Icon className="w-3 h-3" />{cfg.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1 border-t border-stone-100">
              {canManage && (
                <>
                  <Button variant="secondary" icon={Pencil} onClick={() => { openEdit(viewingEvent); setViewingEvent(null); }}>Edit</Button>
                  <Button variant="danger" icon={Trash2} onClick={() => { setDeletingEvent(viewingEvent); setViewingEvent(null); }}>Delete</Button>
                </>
              )}
              <Button variant="secondary" onClick={() => setViewingEvent(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
