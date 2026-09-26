'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, ChevronDown, Search, Check, Crosshair, Globe2 } from 'lucide-react';

/**
 * Enterprise timezone picker with country flag + country name.
 * Uses IANA zones from Intl when available, with curated country metadata.
 */

type TimezoneSelectProps = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
};

/** ISO country code → display name (short enterprise labels). */
const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States', CA: 'Canada', MX: 'Mexico', BR: 'Brazil', AR: 'Argentina',
  GB: 'United Kingdom', IE: 'Ireland', FR: 'France', DE: 'Germany', ES: 'Spain',
  IT: 'Italy', PT: 'Portugal', NL: 'Netherlands', BE: 'Belgium', CH: 'Switzerland',
  AT: 'Austria', SE: 'Sweden', NO: 'Norway', DK: 'Denmark', FI: 'Finland',
  PL: 'Poland', CZ: 'Czechia', RO: 'Romania', HU: 'Hungary', GR: 'Greece',
  TR: 'Türkiye', RU: 'Russia', UA: 'Ukraine',
  EG: 'Egypt', ZA: 'South Africa', NG: 'Nigeria', KE: 'Kenya', MA: 'Morocco',
  GH: 'Ghana', CI: 'Côte d\'Ivoire', SN: 'Senegal', ET: 'Ethiopia',
  ML: 'Mali', GM: 'Gambia', BF: 'Burkina Faso', TG: 'Togo', TN: 'Tunisia', DZ: 'Algeria',
  AE: 'United Arab Emirates', SA: 'Saudi Arabia', IL: 'Israel', QA: 'Qatar',
  IN: 'India', PK: 'Pakistan', BD: 'Bangladesh', LK: 'Sri Lanka', NP: 'Nepal',
  TH: 'Thailand', VN: 'Vietnam', MY: 'Malaysia', SG: 'Singapore', ID: 'Indonesia',
  PH: 'Philippines', JP: 'Japan', KR: 'South Korea', CN: 'China', HK: 'Hong Kong',
  TW: 'Taiwan', AU: 'Australia', NZ: 'New Zealand', FJ: 'Fiji',
  CL: 'Chile', CO: 'Colombia', PE: 'Peru', VE: 'Venezuela',
};

/**
 * IANA zone → ISO 3166-1 alpha-2. Covers common business zones;
 * unknown zones fall back to region label without a flag.
 */
const ZONE_COUNTRY: Record<string, string> = {
  UTC: 'UN',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US',
  'America/Los_Angeles': 'US', 'America/Phoenix': 'US', 'America/Anchorage': 'US',
  'America/Honolulu': 'US', 'America/Detroit': 'US', 'America/Indiana/Indianapolis': 'US',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA', 'America/Halifax': 'CA', 'America/St_Johns': 'CA',
  'America/Mexico_City': 'MX', 'America/Tijuana': 'MX', 'America/Cancun': 'MX',
  'America/Sao_Paulo': 'BR', 'America/Manaus': 'BR', 'America/Fortaleza': 'BR',
  'America/Argentina/Buenos_Aires': 'AR', 'America/Santiago': 'CL',
  'America/Bogota': 'CO', 'America/Lima': 'PE', 'America/Caracas': 'VE',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT',
  'Europe/Lisbon': 'PT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE',
  'Europe/Zurich': 'CH', 'Europe/Vienna': 'AT', 'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO', 'Europe/Copenhagen': 'DK', 'Europe/Helsinki': 'FI',
  'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ', 'Europe/Bucharest': 'RO',
  'Europe/Budapest': 'HU', 'Europe/Athens': 'GR', 'Europe/Istanbul': 'TR',
  'Europe/Moscow': 'RU', 'Europe/Kyiv': 'UA', 'Europe/Kiev': 'UA',
  'Africa/Cairo': 'EG', 'Africa/Johannesburg': 'ZA', 'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE', 'Africa/Casablanca': 'MA', 'Africa/Accra': 'GH',
  'Africa/Abidjan': 'CI', 'Africa/Dakar': 'SN', 'Africa/Addis_Ababa': 'ET',
  'Africa/Bamako': 'ML', 'Africa/Banjul': 'GM', 'Africa/Ouagadougou': 'BF',
  'Africa/Lome': 'TG', 'Africa/Tunis': 'TN', 'Africa/Algiers': 'DZ',
  'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Jerusalem': 'IL', 'Asia/Qatar': 'QA',
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP',
  'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Kuala_Lumpur': 'MY',
  'Asia/Singapore': 'SG', 'Asia/Jakarta': 'ID', 'Asia/Manila': 'PH',
  'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU', 'Australia/Adelaide': 'AU', 'Australia/Darwin': 'AU',
  'Pacific/Auckland': 'NZ', 'Pacific/Fiji': 'FJ', 'Pacific/Honolulu': 'US',
};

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
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return '';
  }
}

/** Regional indicator flag emoji from ISO alpha-2 (e.g. IN → 🇮🇳). */
function flagEmoji(code: string | null): string | null {
  if (!code || code.length !== 2 || code === 'UN') return null;
  const cc = code.toUpperCase();
  return String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0)));
}

function cityLabel(zone: string): string {
  if (zone === 'UTC') return 'UTC';
  const parts = zone.split('/');
  const city = parts[parts.length - 1].replace(/_/g, ' ');
  // Prefer modern spelling
  if (city === 'Calcutta') return 'Kolkata';
  if (city === 'Kiev') return 'Kyiv';
  return city;
}

function guessCountryCode(zone: string): string | null {
  if (ZONE_COUNTRY[zone]) return ZONE_COUNTRY[zone];
  // Continent/city heuristics for unlisted zones
  if (zone.startsWith('America/Argentina')) return 'AR';
  if (zone.startsWith('America/')) return null;
  if (zone.startsWith('Europe/')) return null;
  if (zone.startsWith('Asia/')) return null;
  if (zone.startsWith('Africa/')) return null;
  if (zone.startsWith('Australia/')) return 'AU';
  if (zone.startsWith('Pacific/')) return null;
  return null;
}

function countryName(code: string | null, zone: string): string {
  if (zone === 'UTC') return 'Worldwide';
  if (code && COUNTRY_NAMES[code]) return COUNTRY_NAMES[code];
  const region = zone.split('/')[0]?.replace(/_/g, ' ') || 'International';
  return region;
}

function regionGroup(zone: string): string {
  if (zone === 'UTC') return 'Universal';
  return (zone.split('/')[0] || 'Other').replace(/_/g, ' ');
}

type ZoneRow = {
  value: string;
  city: string;
  country: string;
  countryCode: string | null;
  flag: string | null;
  region: string;
  offset: number;
  offsetLabel: string;
  searchText: string;
};

function FlagBadge({ code, flag, size = 'md' }: { code: string | null; flag: string | null; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'w-7 h-7 text-sm' : 'w-9 h-9 text-base';
  if (flag) {
    return (
      <span
        className={`${box} rounded-lg bg-stone-100 border border-stone-200/80 flex items-center justify-center flex-shrink-0 leading-none`}
        title={code || undefined}
        aria-hidden
      >
        {flag}
      </span>
    );
  }
  return (
    <span className={`${box} rounded-lg bg-stone-100 border border-stone-200/80 flex items-center justify-center flex-shrink-0`}>
      <Globe2 className={size === 'sm' ? 'w-3.5 h-3.5 text-stone-400' : 'w-4 h-4 text-stone-400'} />
    </span>
  );
}

export default function TimezoneSelect({ value, onChange, id }: TimezoneSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const zones = useMemo<ZoneRow[]>(() => {
    const base = listZones();
    if (value && !base.includes(value) && /^UTC/i.test(value)) base.unshift(value);
    // Ensure Kolkata alias is present for Indian users
    if (!base.includes('Asia/Kolkata') && base.includes('Asia/Calcutta') === false) {
      base.push('Asia/Kolkata');
    }
    return base.map((z) => {
      const legacy = /^UTC/i.test(z) && z !== 'UTC' && !z.includes('/');
      const off = legacy ? 0 : offsetMinutes(z);
      const code = legacy ? null : guessCountryCode(z);
      const city = legacy ? z : cityLabel(z);
      const country = legacy ? 'Legacy offset' : countryName(code, z);
      const flag = legacy ? null : flagEmoji(code);
      return {
        value: z,
        city,
        country,
        countryCode: code,
        flag,
        region: legacy ? 'Universal' : regionGroup(z),
        offset: off,
        offsetLabel: legacy ? z.toUpperCase() : formatOffset(off),
        searchText: `${city} ${country} ${z} ${code || ''}`.toLowerCase(),
      };
    });
  }, [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? zones.filter(
          (z) =>
            z.searchText.includes(q) ||
            z.offsetLabel.toLowerCase().includes(q) ||
            z.region.toLowerCase().includes(q),
        )
      : zones;
    const groups = new Map<string, ZoneRow[]>();
    for (const r of rows) {
      const arr = groups.get(r.region) ?? [];
      arr.push(r);
      groups.set(r.region, arr);
    }
    for (const arr of groups.values()) {
      arr.sort((a, b) => a.offset - b.offset || a.country.localeCompare(b.country) || a.city.localeCompare(b.city));
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [zones, query]);

  const selected = useMemo(() => zones.find((z) => z.value === value), [zones, value]);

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
        onChange(tz === 'Asia/Calcutta' ? 'Asia/Kolkata' : tz);
        setOpen(false);
      }
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="relative z-20" ref={wrapRef}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-left outline-none transition-all hover:bg-white focus:bg-white focus:ring-2 focus:ring-brand-500/15 focus:border-brand-500"
      >
        <FlagBadge code={selected?.countryCode ?? null} flag={selected?.flag ?? null} />
        <span className="flex-1 min-w-0">
          <span className="block font-medium text-stone-900 truncate">
            {selected
              ? selected.value === 'UTC'
                ? 'Coordinated Universal Time'
                : `${selected.city}, ${selected.country}`
              : value || 'Select timezone'}
          </span>
          {selected && (
            <span className="block text-xs text-stone-400 truncate">
              {selected.offsetLabel}
              {currentTime(selected.value) ? ` · ${currentTime(selected.value)} local` : ''}
            </span>
          )}
        </span>
        <ChevronDown className={`w-4 h-4 text-stone-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl border border-stone-200 bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.18)] overflow-hidden">
          <div className="p-2.5 border-b border-stone-100 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, country, or offset…"
                className="input-ats input-icon-left !py-2 !text-sm"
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
                <p className="px-3 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  {region}
                </p>
                {rows.map((z) => {
                  const active = z.value === value;
                  return (
                    <button
                      key={z.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(z.value === 'Asia/Calcutta' ? 'Asia/Kolkata' : z.value);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                        active ? 'bg-brand-50' : 'hover:bg-stone-50'
                      }`}
                    >
                      <FlagBadge code={z.countryCode} flag={z.flag} size="sm" />
                      <span className="flex-1 min-w-0">
                        <span
                          className={`block text-sm truncate ${
                            active ? 'font-semibold text-brand-700' : 'font-medium text-stone-800'
                          }`}
                        >
                          {z.value === 'UTC' ? 'Coordinated Universal Time' : `${z.city}, ${z.country}`}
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
