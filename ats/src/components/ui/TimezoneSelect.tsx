'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, ChevronDown, Search, Check, Crosshair, Globe2 } from 'lucide-react';

/**
 * Enterprise timezone picker.
 * - Searchable, region-grouped list built from the browser's IANA tz database
 *   (`Intl.supportedValuesOf('timeZone')`) with a curated fallback.
 * - Shows the live UTC offset + current local time for every zone.
 * - Accepts and preserves legacy `UTC±N` values so older saved profiles keep working.
 */

type TimezoneSelectProps = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
};

// Curated fallback for runtimes without Intl.supportedValuesOf (older Safari).
const FALLBACK_ZONES = [
  'UTC',
  'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York',
  'America/Sao_Paulo', 'America/Mexico_City', 'America/Toronto',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Madrid', 'Europe/Moscow',
  'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos',
  'Asia/Dubai', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Bangkok',
  'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul',
  'Australia/Sydney', 'Pacific/Auckland',
];

function listZones(): string[] {
  try {
    const supported = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] })
      .supportedValuesOf?.('timeZone');
    if (Array.isArray(supported) && supported.length) {
      return ['UTC', ...supported.filter((z) => z !== 'UTC')];
    }
  } catch {
    /* fall through */
  }
  return FALLBACK_ZONES;
}

/** Current UTC offset (in minutes) for an IANA zone, via Intl. */
function offsetMinutes(zone: string): number {
  try {
    const now = new Date();
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    const parts = dtf.formatToParts(now);
    const map: Record<string, number> = {};
    for (const p of parts) if (p.type !== 'literal') map[p.type] = Number(p.value);
    const asUTC = Date.UTC(map.year, map.month - 1, map.day, map.hour % 24, map.minute, map.second);
    return Math.round((asUTC - now.getTime()) / 60000);
  } catch {
    return 0;
  }
}

function formatOffset(min: number): string {
  if (min === 0) return 'UTC±0';
  const sign = min > 0 ? '+' : '−';
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

function currentTime(zone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: zone === 'UTC' ? 'UTC' : zone,
      hour: '2-digit', minute: '2-digit', hour12: true,
    }).format(new Date());
  } catch {
    return '';
  }
}

function labelFor(zone: string): string {
  if (zone === 'UTC') return 'Coordinated Universal Time';
  const city = zone.split('/').slice(1).join(' / ').replace(/_/g, ' ');
  return city || zone;
}

function regionFor(zone: string): string {
  if (zone === 'UTC') return 'Universal';
  const region = zone.split('/')[0];
  return region.replace(/_/g, ' ');
}

type ZoneRow = { value: string; label: string; region: string; offset: number; offsetLabel: string };

export default function TimezoneSelect({ value, onChange, id }: TimezoneSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const zones = useMemo<ZoneRow[]>(() => {
    const base = listZones();
    // Preserve a legacy `UTC±N` value that isn't a real IANA name.
    if (value && !base.includes(value) && /^UTC/i.test(value)) base.unshift(value);
    return base.map((z) => {
      const off = /^UTC/i.test(z) && z !== 'UTC' && !z.includes('/') ? NaN : offsetMinutes(z);
      const legacy = Number.isNaN(off);
      return {
        value: z,
        label: legacy ? z : labelFor(z),
        region: legacy ? 'Universal' : regionFor(z),
        offset: legacy ? 0 : off,
        offsetLabel: legacy ? z.toUpperCase().replace('UTC', 'UTC') : formatOffset(off),
      };
    });
  }, [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? zones.filter(
          (z) =>
            z.label.toLowerCase().includes(q) ||
            z.region.toLowerCase().includes(q) ||
            z.value.toLowerCase().includes(q) ||
            z.offsetLabel.toLowerCase().includes(q),
        )
      : zones;
    const groups = new Map<string, ZoneRow[]>();
    for (const r of rows) {
      const arr = groups.get(r.region) ?? [];
      arr.push(r);
      groups.set(r.region, arr);
    }
    for (const arr of groups.values()) arr.sort((a, b) => a.offset - b.offset || a.label.localeCompare(b.label));
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [zones, query]);

  const selected = useMemo(
    () => zones.find((z) => z.value === value),
    [zones, value],
  );

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    const timer = setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      clearTimeout(timer);
    };
  }, [open]);

  const detect = () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        onChange(tz);
        setOpen(false);
      }
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center gap-3 pl-11 pr-10 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-left outline-none transition-all hover:bg-white focus:bg-white focus:ring-2 focus:ring-brand-500/15 focus:border-brand-500 relative"
      >
        <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
        <span className="flex-1 min-w-0">
          <span className="block font-medium text-stone-900 truncate">
            {selected ? selected.label : value || 'Select timezone'}
          </span>
          {selected && (
            <span className="block text-xs text-stone-400 truncate">
              {selected.offsetLabel}
              {currentTime(selected.value) ? ` · ${currentTime(selected.value)} local` : ''}
            </span>
          )}
        </span>
        <ChevronDown className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-elevated)] overflow-hidden">
          <div className="p-2.5 border-b border-stone-100 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, region, or offset…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 bg-stone-50/60 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/15 focus:border-brand-500"
              />
            </div>
            <button
              type="button"
              onClick={detect}
              title="Detect my timezone"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 flex-shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5 text-brand-600" />
              Detect
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto py-1" role="listbox">
            {filtered.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-stone-400 flex flex-col items-center gap-2">
                <Globe2 className="w-6 h-6 text-stone-300" />
                No timezone matches “{query}”.
              </div>
            )}
            {filtered.map(([region, rows]) => (
              <div key={region}>
                <p className="px-3 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">{region}</p>
                {rows.map((z) => {
                  const active = z.value === value;
                  return (
                    <button
                      key={z.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(z.value);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                        active ? 'bg-brand-50' : 'hover:bg-stone-50'
                      }`}
                    >
                      <span className="flex-1 min-w-0">
                        <span className={`block text-sm truncate ${active ? 'font-semibold text-brand-700' : 'font-medium text-stone-800'}`}>
                          {z.label}
                        </span>
                        <span className="block text-[11px] text-stone-400 truncate">
                          {z.offsetLabel}
                          {currentTime(z.value) ? ` · ${currentTime(z.value)}` : ''}
                        </span>
                      </span>
                      {active && <Check className="w-4 h-4 text-brand-600 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
