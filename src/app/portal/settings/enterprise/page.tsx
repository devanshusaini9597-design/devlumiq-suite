'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FileDown,
  Globe2,
  Loader2,
  Shield,
  CheckCircle2,
  Users,
  Crown,
  MonitorSmartphone,
  Network,
  Fingerprint,
  KeyRound,
  ShieldCheck,
  MapPin,
  ScrollText,
  Link2,
  Ban,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import {
  PortalNoticeModal,
  usePortal,
} from '@/components/portal/PortalShell';
import {
  EntConfirmModal,
  EntSkeleton,
  EntToastStack,
  downloadCsv,
  extractRequestId,
  useEntToasts,
} from '@/components/enterprise/EntKit';
import OpsHRail from '@/components/ops/OpsHRail';
import { usePortalT } from '@/lib/portal-i18n';
import { prettyStatus } from '@/lib/portal-format';
import {
  deviceLabelFromUa,
  scimOverallLabel,
  ssoStatusLabel,
} from '@/lib/portal-security-ui';

type Tab = 'sso' | 'residency' | 'team' | 'audit' | 'sessions' | 'network';

interface ScimAppRow {
  app: string;
  status: string;
  enabled: boolean;
  hasToken: boolean;
  lastSyncedAt: string | null;
  configureHint: string;
}

interface SessionRow {
  id: string;
  label?: string;
  device?: string;
  ip?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt?: string | null;
  lastSeenAt?: string | null;
  expiresAt?: string | null;
  current?: boolean;
}

interface IpAllowlistRow {
  id: string;
  cidr: string;
  label?: string | null;
  createdAt?: string | null;
}

interface AuditEntry {
  id?: string;
  timestamp?: string;
  createdAt?: string;
  action?: string;
  actionName?: string;
  category?: string;
  severity?: string;
  result?: string;
  actor?: { id?: string; email?: string; name?: string } | string;
  actorEmail?: string;
  actorName?: string;
}

interface RegionOption {
  id: string;
  name: string;
  location?: string;
  gdprCompliant?: boolean;
  available?: boolean;
}

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: string;
  roleLabel: string;
  isOwner: boolean;
  isActive: boolean;
  invitePending: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

type ConfirmState = {
  title: string;
  body: string;
  confirmLabel?: string;
  tone?: 'default' | 'danger';
  requireText?: string;
  onConfirm: () => void | Promise<void>;
} | null;

const TAB_IDS: Tab[] = ['team', 'sso', 'sessions', 'network', 'residency', 'audit'];

function actorLabel(entry: AuditEntry): string {
  if (typeof entry.actor === 'string') return entry.actor;
  if (entry.actor && typeof entry.actor === 'object') {
    return entry.actor.name || entry.actor.email || entry.actor.id || '—';
  }
  return entry.actorName || entry.actorEmail || '—';
}

function EnterpriseSettingsInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawTab = searchParams.get('tab');
  const initialTab = (rawTab as Tab) || 'team';
  const { session, setMeta } = usePortal();
  const { toasts, pushToast, dismissToast } = useEntToasts();
  const pt = usePortalT();
  const [tab, setTab] = useState<Tab>(TAB_IDS.includes(initialTab) ? initialTab : 'team');

  useEffect(() => {
    if (rawTab === 'billing') {
      router.replace('/portal/billing');
    }
  }, [rawTab, router]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [testingSso, setTestingSso] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [notice, setNotice] = useState<{
    title: string;
    body: string;
    link?: string;
    linkHint?: string;
  } | null>(null);

  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [ssoConfigured, setSsoConfigured] = useState(false);
  const [ssoProvider, setSsoProvider] = useState('saml');
  const [ssoDomain, setSsoDomain] = useState('');
  const [autoProvision, setAutoProvision] = useState(true);
  const [enforceSso, setEnforceSso] = useState(false);
  const [metadataUrl, setMetadataUrl] = useState('');
  const [discoveryUrl, setDiscoveryUrl] = useState('');
  const [scimOverall, setScimOverall] = useState<string | null>(null);
  const [scimApps, setScimApps] = useState<ScimAppRow[]>([]);
  const [scimLoading, setScimLoading] = useState(false);

  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsUnavailable, setSessionsUnavailable] = useState(false);

  const [ipEntries, setIpEntries] = useState<IpAllowlistRow[]>([]);
  const [ipLoading, setIpLoading] = useState(false);
  const [ipUnavailable, setIpUnavailable] = useState(false);
  const [clientIp, setClientIp] = useState<string | null>(null);
  const [clientAllowed, setClientAllowed] = useState<boolean | null>(null);
  const [ipEnforced, setIpEnforced] = useState(false);
  const [newCidr, setNewCidr] = useState('');
  const [newCidrLabel, setNewCidrLabel] = useState('');

  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditUnavailable, setAuditUnavailable] = useState(false);

  const [region, setRegion] = useState('us-east');
  const [regions, setRegions] = useState<RegionOption[]>([]);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [iAmOwner, setIAmOwner] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [transferToId, setTransferToId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const selectTab = useCallback(
    (id: Tab) => {
      setTab(id);
      router.replace(`/portal/settings/enterprise?tab=${id}`, { scroll: false });
    },
    [router],
  );

  useEffect(() => {
    const fromUrl = searchParams.get('tab') as Tab | null;
    if (fromUrl && TAB_IDS.includes(fromUrl) && fromUrl !== tab) {
      setTab(fromUrl);
    }
  }, [searchParams, tab]);

  const loadTeam = useCallback(async () => {
    const res = await fetch('/api/platform/team');
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.team) {
      setMembers(data.team.members || []);
      setSmtpConfigured(data.team.smtpConfigured !== false);
      const meId = data.me?.id;
      setIAmOwner(
        !!(data.team.members || []).find(
          (m: TeamMember) => m.id === meId && m.isOwner,
        ),
      );
    }
  }, []);

  const loadScim = useCallback(async (tenantId: string) => {
    setScimLoading(true);
    try {
      const res = await fetch(
        `/api/platform/scim/status?tenantId=${encodeURIComponent(tenantId)}`,
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setScimOverall(data.overall || 'unknown');
        setScimApps(Array.isArray(data.apps) ? data.apps : []);
      } else {
        setScimOverall('unknown');
        setScimApps([]);
      }
    } catch {
      setScimOverall('unknown');
      setScimApps([]);
    } finally {
      setScimLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const res = await fetch('/api/platform/sessions', { cache: 'no-store' });
      if (res.status === 404) {
        setSessionsUnavailable(true);
        setSessions([]);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSessionsUnavailable(true);
        setSessions([]);
        return;
      }
      setSessionsUnavailable(false);
      const list = Array.isArray(data.sessions)
        ? data.sessions
        : Array.isArray(data.items)
          ? data.items
          : Array.isArray(data)
            ? data
            : [];
      setSessions(
        list.map((s: SessionRow & { ipAddress?: string | null }) => {
          const ip = s.ipAddress ?? s.ip ?? null;
          return {
            ...s,
            ip,
            ipAddress: ip,
            label: s.label || s.device || deviceLabelFromUa(s.userAgent),
          };
        }),
      );
    } catch {
      setSessionsUnavailable(true);
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  const loadIpAllowlist = useCallback(async () => {
    if (!session?.tenantId) {
      setIpUnavailable(true);
      setIpEntries([]);
      return;
    }
    setIpLoading(true);
    try {
      const res = await fetch(
        `/api/platform/ip-allowlist?tenantId=${encodeURIComponent(session.tenantId)}`,
        { cache: 'no-store' },
      );
      if (res.status === 404) {
        setIpUnavailable(true);
        setIpEntries([]);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setIpUnavailable(true);
        setIpEntries([]);
        return;
      }
      setIpUnavailable(false);
      const list = Array.isArray(data.entries)
        ? data.entries
        : Array.isArray(data.items)
          ? data.items
          : Array.isArray(data.allowlist)
            ? data.allowlist
            : Array.isArray(data)
              ? data
              : [];
      setIpEntries(list);
      setClientIp(typeof data.clientIp === 'string' ? data.clientIp : null);
      setClientAllowed(typeof data.clientAllowed === 'boolean' ? data.clientAllowed : null);
      setIpEnforced(!!data.enforced);
    } catch {
      setIpUnavailable(true);
      setIpEntries([]);
    } finally {
      setIpLoading(false);
    }
  }, [session?.tenantId]);

  const loadAudit = useCallback(async (tenantId: string) => {
    setAuditLoading(true);
    try {
      const res = await fetch(
        `/api/platform/audit?action=query&tenantId=${encodeURIComponent(tenantId)}&limit=40`,
        { cache: 'no-store' },
      );
      if (res.status === 404) {
        setAuditUnavailable(true);
        setAuditEntries([]);
        setAuditTotal(0);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuditUnavailable(true);
        setAuditEntries([]);
        setAuditTotal(0);
        return;
      }
      setAuditUnavailable(false);
      const entries = Array.isArray(data.entries)
        ? data.entries
        : Array.isArray(data.events)
          ? data.events
          : Array.isArray(data.logs)
            ? data.logs
            : [];
      setAuditEntries(entries);
      setAuditTotal(typeof data.total === 'number' ? data.total : entries.length);
    } catch {
      setAuditUnavailable(true);
      setAuditEntries([]);
      setAuditTotal(0);
    } finally {
      setAuditLoading(false);
    }
  }, []);

  const load = useCallback(async (tenantId: string, soft = false) => {
    if (soft) setRefreshing(true);
    else setLoading(true);
    try {
      const [ssoRes, regionsRes, configRes] = await Promise.all([
        fetch(`/api/platform/sso?tenantId=${encodeURIComponent(tenantId)}`, { cache: 'no-store' }),
        fetch('/api/platform/data-residency?action=all-regions', { cache: 'no-store' }),
        fetch(
          `/api/platform/data-residency?action=tenant-config&tenantId=${encodeURIComponent(tenantId)}`,
          { cache: 'no-store' },
        ),
        loadTeam(),
      ]);

      const ssoData = await ssoRes.json().catch(() => ({}));
      const regionsData = await regionsRes.json().catch(() => ({}));
      const configData = await configRes.json().catch(() => ({}));

      setSsoConfigured(!!ssoData.configured);
      setSsoEnabled(!!ssoData.enabled);
      if (ssoData.provider) setSsoProvider(ssoData.provider);
      if (typeof ssoData.autoProvision === 'boolean') setAutoProvision(ssoData.autoProvision);
      if (typeof ssoData.enforceSso === 'boolean') setEnforceSso(ssoData.enforceSso);
      if (typeof ssoData.domain === 'string') setSsoDomain(ssoData.domain);
      if (typeof ssoData.metadataUrl === 'string') setMetadataUrl(ssoData.metadataUrl);
      else setMetadataUrl('');
      if (typeof ssoData.discoveryUrl === 'string') setDiscoveryUrl(ssoData.discoveryUrl);
      else setDiscoveryUrl('');

      void loadScim(tenantId);
      void loadSessions();
      void loadIpAllowlist();
      void loadAudit(tenantId);

      const available = (regionsData.regions || []).filter(
        (r: RegionOption) => r.available !== false,
      );
      setRegions(available);
      if (configData.configured && configData.config?.primaryRegion) {
        setRegion(configData.config.primaryRegion);
      } else if (available[0]?.id) {
        setRegion(available[0].id);
      }
      setSyncedAt(new Date());
    } catch {
      pushToast('Enterprise settings could not be loaded. Please refresh and try again.', {
        title: 'Unable to load settings',
        tone: 'danger',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadTeam, loadScim, loadSessions, loadIpAllowlist, loadAudit, pushToast]);

  useEffect(() => {
    if (session?.tenantId) void load(session.tenantId);
    else if (session) setLoading(false);
  }, [session, load]);

  useEffect(() => {
    if (!session?.tenantId) return;
    if (tab === 'sessions') void loadSessions();
    if (tab === 'network') void loadIpAllowlist();
    if (tab === 'audit') void loadAudit(session.tenantId);
  }, [tab, session?.tenantId, loadSessions, loadIpAllowlist, loadAudit]);

  useEffect(() => {
    const ssoOk = ssoConfigured && ssoEnabled;
    const tone: 'ok' | 'warn' | 'muted' =
      ssoOk && scimOverall === 'active' ? 'ok' : ssoConfigured || members.length > 0 ? 'warn' : 'muted';
    setMeta({
      title: 'Security center',
      subtitle: syncedAt
        ? `Access, identity, and compliance · updated ${syncedAt.toLocaleTimeString()}`
        : 'Team access, single sign-on, sessions, network controls, and audit trail.',
      refreshing,
      onRefresh: () => session?.tenantId && void load(session.tenantId, true),
      healthLabel: ssoOk ? 'Protected' : ssoConfigured ? 'Partial' : 'Baseline',
      healthTone: tone,
    });
  }, [setMeta, syncedAt, refreshing, session, load, ssoConfigured, ssoEnabled, scimOverall, members.length]);

  const saveSso = async (e: FormEvent) => {
    e.preventDefault();
    if (!session?.tenantId) return;
    setSaving(true);
    try {
      const configureRes = await fetch('/api/platform/sso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure',
          tenantId: session.tenantId,
          provider: ssoProvider,
          enabled: ssoEnabled,
          autoProvision,
          domain: ssoDomain,
          enforceSso,
          metadataUrl: metadataUrl.trim() || undefined,
          discoveryUrl: discoveryUrl.trim() || undefined,
        }),
      });
      const configureData = await configureRes.json().catch(() => ({}));
      const requestId = extractRequestId(configureRes) || configureData.requestId || null;
      if (!configureRes.ok) {
        pushToast(configureData.error || 'Could not configure SSO for this workspace.', {
          title: 'Save failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast(
        ssoEnabled
          ? 'Single sign-on is configured and enabled for this workspace.'
          : 'SSO settings saved. Identity-provider sign-in remains disabled until you enable it.',
        { title: 'SSO updated', tone: 'ok', requestId },
      );
      setSsoConfigured(true);
      await load(session.tenantId);
    } catch {
      pushToast('A network error occurred while saving SSO settings.', {
        title: 'Save failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const testSsoConnection = async () => {
    if (!session?.tenantId) return;
    setTestingSso(true);
    try {
      const res = await fetch('/api/platform/sso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test', tenantId: session.tenantId }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || data.message || 'SSO connection test failed.', {
          title: 'Test failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      const handshake = data.handshake as string | undefined;
      const tone =
        handshake === 'passed' ? 'ok' : handshake === 'skipped' ? 'warn' : handshake === 'failed' ? 'danger' : 'ok';
      pushToast(
        data.message ||
          (handshake
            ? `IdP handshake ${handshake}.`
            : 'SSO configuration looks valid.'),
        {
          title:
            handshake === 'passed'
              ? 'Handshake passed'
              : handshake === 'skipped'
                ? 'Handshake skipped'
                : handshake === 'failed'
                  ? 'Handshake failed'
                  : 'Connection test',
          tone,
          requestId,
        },
      );
    } catch {
      pushToast('A network error occurred while testing SSO.', {
        title: 'Test failed',
        tone: 'danger',
      });
    } finally {
      setTestingSso(false);
    }
  };

  const saveResidency = async () => {
    if (!session?.tenantId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/data-residency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure',
          tenantId: session.tenantId,
          primaryRegion: region,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not update data residency.', {
          title: 'Update failed',
          tone: 'danger',
          requestId,
        });
      } else {
        pushToast('Your preferred data region has been recorded for this workspace.', {
          title: 'Residency updated',
          tone: 'ok',
          requestId,
        });
      }
    } catch {
      pushToast('A network error occurred while updating residency.', {
        title: 'Update failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const exportAudit = async () => {
    if (!session?.tenantId) return;
    setExporting(true);
    try {
      const res = await fetch(
        `/api/platform/audit?action=export&format=csv&tenantId=${encodeURIComponent(session.tenantId)}`,
      );
      const requestId = extractRequestId(res);
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const filename = `audit-${session.tenantId}-${new Date().toISOString().slice(0, 10)}.csv`;

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        pushToast(data.error || 'Could not export audit events.', {
          title: 'Export failed',
          tone: 'danger',
          requestId: requestId || data.requestId || null,
        });
        return;
      }

      if (contentType.includes('text/csv') || contentType.includes('application/csv')) {
        const text = await res.text();
        const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const data = await res.json().catch(() => null);
        const rows: unknown[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.rows)
            ? data.rows
            : Array.isArray(data?.events)
              ? data.events
              : Array.isArray(data?.logs)
                ? data.logs
                : [];
        if (!rows.length) {
          downloadCsv(filename, [['message'], ['No audit events available for export']]);
        } else {
          const keys = Object.keys(rows[0] as Record<string, unknown>);
          const csvRows = [
            keys,
            ...rows.map((row) =>
              keys.map((k) => {
                const v = (row as Record<string, unknown>)[k];
                if (v == null) return '';
                if (typeof v === 'object') return JSON.stringify(v);
                return String(v);
              }),
            ),
          ];
          downloadCsv(filename, csvRows);
        }
      }

      pushToast('Audit CSV downloaded for this workspace.', {
        title: 'Export ready',
        tone: 'ok',
        requestId,
      });
    } catch {
      pushToast('A network error occurred while exporting audit logs.', {
        title: 'Export failed',
        tone: 'danger',
      });
    } finally {
      setExporting(false);
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: typeof Shield }> = [
    { id: 'team', label: pt('enterprise.tab.team'), icon: Users },
    { id: 'sso', label: pt('enterprise.tab.sso'), icon: Shield },
    { id: 'sessions', label: pt('enterprise.tab.sessions'), icon: MonitorSmartphone },
    { id: 'network', label: pt('enterprise.tab.network'), icon: Network },
    { id: 'residency', label: pt('enterprise.tab.residency'), icon: Globe2 },
    { id: 'audit', label: pt('enterprise.tab.audit'), icon: FileDown },
  ];

  const ownerMember = members.find((m) => m.isOwner);

  const inviteAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!iAmOwner) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite-admin',
          name: inviteName,
          email: inviteEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not invite admin.', {
          title: 'Invite failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      setInviteName('');
      setInviteEmail('');
      const emailSent = !!data.emailSent;
      if (emailSent) {
        pushToast(
          `An activation email was sent to ${data.member?.email || inviteEmail}. They will open the link, set their password, then sign in to the workspace portal.`,
          { title: 'Invitation sent', tone: 'ok', requestId },
        );
      } else {
        setNotice({
          title: 'Invitation ready',
          body: 'Email delivery is not set up on this install yet. Copy the secure activation link below and share it privately with your teammate. They will set their own password on that page.',
          link: data.acceptUrl,
          linkHint: 'Share this link only with the invited person',
        });
      }
      await loadTeam();
    } catch {
      pushToast('Network error while inviting admin.', {
        title: 'Invite failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const runTeamAction = async (action: string, payload: Record<string, unknown>) => {
    if (!iAmOwner) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not update team.', {
          title: 'Action failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      if (data.team?.members) setMembers(data.team.members);
      else await loadTeam();
      if (action === 'resend-invite') {
        if (data.emailSent) {
          pushToast('A new activation email was sent to your teammate.', {
            title: 'Invitation resent',
            tone: 'ok',
            requestId,
          });
        } else {
          setNotice({
            title: 'New activation link ready',
            body: 'Email delivery is not set up on this install yet. Copy the secure link below and share it privately with your teammate.',
            link: data.acceptUrl,
            linkHint: 'Share this link only with the invited person',
          });
        }
      } else if (action === 'remove-member') {
        pushToast('Member removed from this workspace.', {
          title: 'Member removed',
          tone: 'ok',
          requestId,
        });
      } else if (action === 'set-active') {
        pushToast(
          payload.isActive ? 'Member reactivated.' : 'Member deactivated.',
          { title: 'Access updated', tone: 'ok', requestId },
        );
      } else if (action === 'update-member') {
        pushToast('Member details saved.', { title: 'Saved', tone: 'ok', requestId });
      }
      setEditingId(null);
    } catch {
      pushToast('Network error while updating team.', {
        title: 'Action failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const askConfirm = (state: Exclude<ConfirmState, null>) => {
    setConfirm(state);
  };

  const revokeSession = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/platform/sessions?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not revoke session.', {
          title: 'Revoke failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast('Session revoked.', { title: 'Session revoked', tone: 'ok', requestId });
      await loadSessions();
    } catch {
      pushToast('Network error while revoking session.', {
        title: 'Revoke failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const revokeSessionsBulk = async (action: 'revoke-others' | 'revoke-all') => {
    setSaving(true);
    try {
      const res = await fetch('/api/platform/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not revoke sessions.', {
          title: 'Revoke failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast(
        action === 'revoke-all'
          ? 'All sessions were revoked. You may need to sign in again.'
          : 'Other sessions were revoked.',
        { title: 'Sessions updated', tone: 'ok', requestId },
      );
      if (action === 'revoke-all') {
        window.location.href = '/login?redirect=/portal';
        return;
      }
      await loadSessions();
    } catch {
      pushToast('Network error while revoking sessions.', {
        title: 'Revoke failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const addIpEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCidr.trim() || !session?.tenantId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/ip-allowlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: session.tenantId,
          cidr: newCidr.trim(),
          label: newCidrLabel.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not add IP / CIDR.', {
          title: 'Add failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      setNewCidr('');
      setNewCidrLabel('');
      pushToast('IP allowlist entry added.', { title: 'Allowlist updated', tone: 'ok', requestId });
      await loadIpAllowlist();
    } catch {
      pushToast('Network error while updating allowlist.', {
        title: 'Add failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const removeIpEntry = async (id: string) => {
    if (!session?.tenantId) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/platform/ip-allowlist?tenantId=${encodeURIComponent(session.tenantId)}&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not remove entry.', {
          title: 'Remove failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast('Allowlist entry removed.', { title: 'Allowlist updated', tone: 'ok', requestId });
      await loadIpAllowlist();
    } catch {
      pushToast('Network error while removing entry.', {
        title: 'Remove failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const doTransfer = async () => {
    if (!iAmOwner || !transferToId) return;
    const target = members.find((m) => m.id === transferToId);
    const requireText = target?.email || target?.name || 'TRANSFER';
    askConfirm({
      title: 'Transfer ownership',
      body: `Transfer ownership to ${target?.name || 'this member'} (${target?.email || 'unknown'})? You will become a Tenant Admin. This cannot be undone without their cooperation.`,
      confirmLabel: 'Transfer ownership',
      tone: 'danger',
      requireText,
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await fetch('/api/platform/team', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'transfer-ownership', toUserId: transferToId }),
          });
          const data = await res.json().catch(() => ({}));
          const requestId = extractRequestId(res) || data.requestId || null;
          if (!res.ok) {
            pushToast(data.error || 'Could not transfer ownership.', {
              title: 'Transfer failed',
              tone: 'danger',
              requestId,
            });
            return;
          }
          pushToast(
            `${target?.name || 'Member'} is now the Owner across Portal, ATS, and HRMS. Billing authority moved with ownership.`,
            { title: 'Ownership transferred', tone: 'ok', requestId },
          );
          setTransferToId('');
          await loadTeam();
        } catch {
          pushToast('Network error while transferring ownership.', {
            title: 'Transfer failed',
            tone: 'danger',
          });
        } finally {
          setSaving(false);
          setConfirm(null);
        }
      },
    });
  };

  return (
    <>
      <EntToastStack toasts={toasts} onDismiss={dismissToast} variant="ws" />
      <EntConfirmModal
        open={!!confirm}
        title={confirm?.title || ''}
        body={confirm?.body || ''}
        confirmLabel={confirm?.confirmLabel}
        tone={confirm?.tone}
        requireText={confirm?.requireText}
        busy={saving}
        variant="ws"
        onCancel={() => !saving && setConfirm(null)}
        onConfirm={async () => {
          if (confirm) await confirm.onConfirm();
        }}
      />
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        link={notice?.link}
        linkHint={notice?.linkHint}
        onClose={() => setNotice(null)}
      />

      {session.tenantId && !loading ? (
      <div data-tour="portal-security-posture">
      <OpsHRail className="mb-5" label="Security posture cards">
        {[
          {
            icon: Users,
            value: String(members.length),
            label: 'Team members',
            hint: iAmOwner ? 'You are Owner' : 'Workspace access',
            bar: 'ops-kpi-bar-teal',
          },
          {
            icon: Fingerprint,
            value: ssoStatusLabel(ssoConfigured, ssoEnabled),
            label: 'Single sign-on',
            hint: ssoProvider ? ssoProvider.toUpperCase() : 'IdP',
            bar: 'ops-kpi-bar-indigo',
          },
          {
            icon: Link2,
            value: scimOverallLabel(scimOverall),
            label: 'Directory sync',
            hint: `${scimApps.filter((a) => a.enabled || a.hasToken).length} of ${Math.max(scimApps.length, 2)} apps`,
            bar: 'ops-kpi-bar-sky',
          },
          {
            icon: MonitorSmartphone,
            value: sessionsUnavailable ? '—' : String(sessions.length),
            label: 'Active sessions',
            hint: sessions.find((s) => s.current) ? 'This device signed in' : 'Device inventory',
            bar: 'ops-kpi-bar-violet',
          },
          {
            icon: Network,
            value: ipUnavailable ? '—' : ipEnforced ? 'Restricted' : 'Open',
            label: 'Network access',
            hint: ipEnforced ? `${ipEntries.length} allowlist ${ipEntries.length === 1 ? 'entry' : 'entries'}` : 'No IP restrictions',
            bar: 'ops-kpi-bar-amber',
          },
          {
            icon: ScrollText,
            value: auditUnavailable ? '—' : String(auditTotal),
            label: 'Audit events',
            hint: 'This workspace only',
            bar: 'ops-kpi-bar-emerald',
          },
        ].map((s) => (
          <div key={s.label} className={`ops-card ops-posture-item ops-lift ${s.bar}`}>
            <div className="ops-icon-tile shrink-0">
              <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base sm:text-lg font-semibold tracking-tight leading-snug" style={{ color: 'var(--ops-fg)', overflowWrap: 'normal', wordBreak: 'normal' }}>
                {s.value}
              </p>
              <p className="text-[12px] font-medium mt-0.5 leading-snug" style={{ color: 'var(--ops-fg)' }}>{s.label}</p>
              <p className="text-[11px] mt-0.5 leading-snug break-words" style={{ color: 'var(--ops-fg-subtle)' }}>{s.hint}</p>
            </div>
          </div>
        ))}
      </OpsHRail>
      </div>
      ) : null}

      <div className="ops-card ops-card-static overflow-hidden mb-5" data-tour="portal-security">
        <div className="ops-dir-toolbar">
          <div className="ops-seg" role="tablist">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? 'is-on' : ''}
                onClick={() => selectTab(id)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {!session.tenantId ? (
        <div className="ops-alert ops-alert-warn">
          {pt('enterprise.noTenant')}
        </div>
      ) : loading ? (
        <div className="ops-card p-5">
          <EntSkeleton rows={8} />
        </div>
      ) : tab === 'team' ? (
        <div className="space-y-5" data-tour="portal-security-team">
          <div className="ops-card p-5">
            <div className="flex items-start gap-3 mb-4">
              <div className="ops-icon-tile shrink-0">
                <Crown className="w-4 h-4" style={{ color: 'var(--ops-warn)' }} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  {pt('enterprise.team.ownerTitle')}
                </p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  {pt('enterprise.team.ownerDescription')}
                </p>
              </div>
            </div>
            {ownerMember ? (
              <table className="ops-kv">
                <tbody>
                  <tr>
                    <th>Name</th>
                    <td className="break-words">{ownerMember.name}</td>
                  </tr>
                  <tr>
                    <th>Email</th>
                    <td className="break-words">{ownerMember.email}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>Owner details are loading…</p>
            )}
          </div>

          <div className="ops-card ops-card-static overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                Team members
              </h3>
              <span className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>{members.length} total</span>
            </div>
            <div className="ops-h-rail is-plain">
              <table className="ops-table" style={{ minWidth: '40rem' }}>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Last access</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {editingId === m.id ? (
                          <div className="flex flex-wrap gap-2">
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="ops-field flex-1 min-w-[10rem]"
                            />
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                void runTeamAction('update-member', {
                                  memberId: m.id,
                                  name: editName,
                                })
                              }
                              className="ops-btn ops-btn-primary"
                            >
                              {pt('common.save')}
                            </button>
                            <button type="button" onClick={() => setEditingId(null)} className="ops-btn">
                              {pt('common.cancel')}
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold break-words" style={{ color: 'var(--ops-fg)' }}>
                              {m.name}
                              {m.isOwner ? ' · Owner' : ''}
                            </p>
                            <p className="text-[11px] mt-0.5 break-words" style={{ color: 'var(--ops-fg-subtle)' }}>
                              {m.email}
                            </p>
                          </>
                        )}
                      </td>
                      <td>
                        <span className="break-words">{m.roleLabel || prettyStatus(m.role)}</span>
                        {!m.isActive && (
                          <span className="ops-badge ops-badge-danger ml-2">Inactive</span>
                        )}
                        {m.invitePending && (
                          <span className="ops-badge ops-badge-accent ml-2">Pending</span>
                        )}
                      </td>
                      <td>
                        {m.lastLoginAt
                          ? new Date(m.lastLoginAt).toLocaleDateString(undefined, {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="text-right">
                        {iAmOwner && !m.isOwner && editingId !== m.id && (
                          <div className="inline-flex flex-wrap gap-1 justify-end">
                            <button
                              type="button"
                              className="ops-btn"
                              onClick={() => {
                                setEditingId(m.id);
                                setEditName(m.name);
                              }}
                            >
                              Edit
                            </button>
                            {m.invitePending && (
                              <button
                                type="button"
                                disabled={saving}
                                className="ops-btn"
                                onClick={() => void runTeamAction('resend-invite', { memberId: m.id })}
                              >
                                Resend
                              </button>
                            )}
                            {m.isActive ? (
                              <button
                                type="button"
                                disabled={saving}
                                className="ops-btn"
                                onClick={() =>
                                  askConfirm({
                                    title: 'Deactivate member',
                                    body: `Deactivate ${m.name}? They will lose Portal, ATS, and HRMS access.`,
                                    confirmLabel: 'Deactivate',
                                    tone: 'danger',
                                    onConfirm: () =>
                                      runTeamAction('set-active', {
                                        memberId: m.id,
                                        isActive: false,
                                      }),
                                  })
                                }
                              >
                                Deactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={saving}
                                className="ops-btn"
                                onClick={() =>
                                  void runTeamAction('set-active', { memberId: m.id, isActive: true })
                                }
                              >
                                Reactivate
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={saving}
                              className="ops-btn ops-btn-danger"
                              onClick={() =>
                                askConfirm({
                                  title: 'Remove member',
                                  body: `Remove ${m.name} (${m.email}) from this workspace? Access will be revoked across the suite.`,
                                  confirmLabel: 'Remove member',
                                  tone: 'danger',
                                  requireText: m.email || m.name,
                                  onConfirm: () =>
                                    runTeamAction('remove-member', { memberId: m.id }),
                                })
                              }
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {iAmOwner && (
            <>
              <form onSubmit={inviteAdmin} className="ops-card p-5 space-y-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  Invite administrator
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  Sends a secure activation link. The invitee sets their own password and receives Portal, ATS Admin, and HRMS Admin access. Ownership is not transferred.
                </p>
                {!smtpConfigured && (
                  <div className="ops-alert ops-alert-warn text-xs">
                    Outbound email is not configured on this installation. After inviting, copy the activation link and share it privately.
                  </div>
                )}
                <input
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="ops-field w-full"
                />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Work email"
                  required
                  className="ops-field w-full"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="ops-btn ops-btn-primary"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Send invitation
                </button>
              </form>

              <div className="ops-card p-5 space-y-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  Transfer ownership
                </h3>
                <p className="text-xs" style={{ color: 'var(--ops-fg-muted)' }}>
                  Transfers ownership across Portal, ATS, and HRMS. You become a tenant administrator. The recipient must have an activated account.
                </p>
                <select
                  value={transferToId}
                  onChange={(e) => setTransferToId(e.target.value)}
                  className="ops-field w-full"
                >
                  <option value="">Select member…</option>
                  {members
                    .filter((m) => !m.isOwner && m.isActive && !m.invitePending)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={saving || !transferToId}
                  onClick={() => void doTransfer()}
                  className="ops-btn"
                >
                  Transfer ownership
                </button>
              </div>
            </>
          )}
        </div>
      ) : tab === 'sso' ? (
        <div className="max-w-3xl space-y-5" data-tour="portal-security-sso">
          <div className="ops-card p-5 flex items-start gap-3">
            <div className="ops-icon-tile shrink-0">
              <Fingerprint className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  {pt('enterprise.sso.title')}
                </h3>
                <span
                  className={`ops-badge ${
                    ssoConfigured && ssoEnabled
                      ? 'ops-badge-ok'
                      : ssoConfigured
                        ? 'ops-badge-warn'
                        : 'ops-badge-accent'
                  }`}
                >
                  {ssoStatusLabel(ssoConfigured, ssoEnabled)}
                </span>
              </div>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                {pt('enterprise.sso.description')}
              </p>
            </div>
          </div>

          <form onSubmit={saveSso} className="space-y-5">
            <div className="ops-card p-5 space-y-4">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="ops-icon-tile ops-icon-tile-muted shrink-0">
                    <KeyRound className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                      {pt('enterprise.sso.enable')}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-muted)' }}>
                      {pt('enterprise.sso.enableHint')}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={ssoEnabled}
                  onChange={(e) => setSsoEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border shrink-0"
                  style={{ borderColor: 'var(--ops-border)', accentColor: 'var(--ops-accent)' }}
                />
              </label>
              <div>
                <label
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--ops-fg-muted)' }}
                >
                  {pt('common.provider')}
                </label>
                <select
                  value={ssoProvider}
                  onChange={(e) => setSsoProvider(e.target.value)}
                  className="ops-field"
                >
                  <option value="saml">SAML 2.0</option>
                  <option value="oidc">OpenID Connect</option>
                  <option value="google">Google Workspace</option>
                  <option value="microsoft">Microsoft Entra ID</option>
                  <option value="okta">Okta</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--ops-fg-muted)' }}
                >
                  {pt('enterprise.sso.domain')}
                </label>
                <input
                  value={ssoDomain}
                  onChange={(e) => setSsoDomain(e.target.value)}
                  placeholder="company.com"
                  className="ops-field"
                />
              </div>
              {ssoProvider === 'saml' ? (
                <div>
                  <label
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--ops-fg-muted)' }}
                  >
                    SAML metadata URL
                  </label>
                  <input
                    value={metadataUrl}
                    onChange={(e) => setMetadataUrl(e.target.value)}
                    placeholder="https://idp.example.com/metadata"
                    className="ops-field"
                  />
                  <p className="text-[11px] mt-1" style={{ color: 'var(--ops-fg-subtle)' }}>
                    Used for live IdP handshake tests. Prefer an absolute https URL.
                  </p>
                </div>
              ) : (
                <div>
                  <label
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--ops-fg-muted)' }}
                  >
                    OIDC discovery URL
                  </label>
                  <input
                    value={discoveryUrl}
                    onChange={(e) => setDiscoveryUrl(e.target.value)}
                    placeholder="https://issuer.example.com/.well-known/openid-configuration"
                    className="ops-field"
                  />
                  <p className="text-[11px] mt-1" style={{ color: 'var(--ops-fg-subtle)' }}>
                    Optional for Google / Microsoft / Okta when blank. Required for custom OIDC issuers.
                  </p>
                </div>
              )}
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                    {pt('enterprise.sso.autoProvision')}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-muted)' }}>
                    {pt('enterprise.sso.autoProvisionHint')}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoProvision}
                  onChange={(e) => setAutoProvision(e.target.checked)}
                  className="h-4 w-4 rounded border"
                  style={{ borderColor: 'var(--ops-border)', accentColor: 'var(--ops-accent)' }}
                />
              </label>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="ops-icon-tile ops-icon-tile-muted shrink-0">
                    <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                      {pt('enterprise.sso.enforce')}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-muted)' }}>
                      {pt('enterprise.sso.enforceHint')}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={enforceSso}
                  onChange={(e) => setEnforceSso(e.target.checked)}
                  className="h-4 w-4 rounded border shrink-0"
                  style={{ borderColor: 'var(--ops-border)', accentColor: 'var(--ops-accent)' }}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 ops-btn ops-btn-primary text-sm font-semibold disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {pt('enterprise.sso.save')}
              </button>
              <button
                type="button"
                disabled={testingSso || saving}
                onClick={() => void testSsoConnection()}
                className="inline-flex items-center gap-2 ops-btn text-sm font-semibold disabled:opacity-50"
              >
                {testingSso && <Loader2 className="w-4 h-4 animate-spin" />}
                {pt('common.testConnection')}
              </button>
            </div>
          </form>

          <div className="ops-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="ops-icon-tile shrink-0">
                  <Link2 className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                    {pt('enterprise.sso.scimTitle')}
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-muted)' }}>
                    {pt('enterprise.sso.scimDescription')}
                  </p>
                </div>
              </div>
              <span
                className={`ops-badge shrink-0 ${
                  scimOverall === 'active'
                    ? 'ops-badge-ok'
                    : scimOverall === 'partial'
                      ? 'ops-badge-warn'
                      : 'ops-badge-accent'
                }`}
              >
                {scimLoading ? '…' : scimOverallLabel(scimOverall)}
              </span>
            </div>
            {scimLoading ? (
              <EntSkeleton rows={2} />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {(['ATS', 'HRMS'] as const).map((app) => {
                  const row = scimApps.find((a) => a.app === app);
                  const connected = !!(row && (row.enabled || row.hasToken || row.status === 'connected'));
                  return (
                    <div key={app} className="ops-card ops-card-static p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{app}</p>
                        <span className={`ops-badge ${connected ? 'ops-badge-ok' : 'ops-badge-accent'}`}>
                          {connected ? pt('enterprise.sso.scimActive') : pt('enterprise.sso.scimInactive')}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ops-fg-subtle)' }}>
                        {row?.configureHint ||
                          (connected
                            ? 'Directory token present for this application.'
                            : 'Configure SCIM credentials in the linked application.')}
                      </p>
                      {row?.lastSyncedAt && (
                        <p className="text-[11px] mt-2" style={{ color: 'var(--ops-fg-muted)' }}>
                          Last sync {new Date(row.lastSyncedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-xs" style={{ color: 'var(--ops-fg-muted)' }}>
              <Link href="/portal/integrations" className="underline underline-offset-2 hover:opacity-90">
                Open integrations
              </Link>
              {' '}to configure application-side SCIM tokens.
            </p>
          </div>
        </div>
      ) : tab === 'sessions' ? (
        <div className="max-w-3xl space-y-5" data-tour="portal-security-sessions">
          <div className="ops-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="ops-icon-tile shrink-0">
                  <MonitorSmartphone className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                    {pt('enterprise.sessions.title')}
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                    {pt('enterprise.sessions.description')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving || sessionsUnavailable}
                  onClick={() =>
                    askConfirm({
                      title: 'Revoke other sessions',
                      body: 'Sign out every other device while keeping this browser signed in?',
                      confirmLabel: 'Revoke others',
                      tone: 'danger',
                      onConfirm: () => revokeSessionsBulk('revoke-others'),
                    })
                  }
                  className="ops-btn text-xs font-semibold disabled:opacity-50"
                >
                  Revoke others
                </button>
                <button
                  type="button"
                  disabled={saving || sessionsUnavailable}
                  onClick={() =>
                    askConfirm({
                      title: 'Sign out everywhere',
                      body: 'Revoke every session including this one? You will need to sign in again.',
                      confirmLabel: 'Sign out everywhere',
                      tone: 'danger',
                      requireText: 'REVOKE',
                      onConfirm: () => revokeSessionsBulk('revoke-all'),
                    })
                  }
                  className="ops-btn ops-btn-danger text-xs font-semibold disabled:opacity-50"
                >
                  {pt('common.signOutEverywhere')}
                </button>
              </div>
            </div>
            {sessionsLoading ? (
              <EntSkeleton rows={4} />
            ) : sessionsUnavailable ? (
              <div className="rounded-xl border px-4 py-8 text-center" style={{ borderColor: 'var(--ops-border)' }}>
                <Ban className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ops-fg-subtle)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>
                  Unable to load sessions
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                  Session inventory is not available on this installation, or the request was denied.
                </p>
              </div>
            ) : sessions.length === 0 ? (
              <div className="rounded-xl border px-4 py-8 text-center" style={{ borderColor: 'var(--ops-border)' }}>
                <MonitorSmartphone className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ops-fg-subtle)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>
                  {pt('enterprise.sessions.empty')}
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                  When devices sign in, they appear here for remote revocation.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {sessions.map((s) => {
                  const ip = s.ipAddress || s.ip;
                  return (
                    <li
                      key={s.id}
                      className="ops-card ops-card-static p-4 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="ops-icon-tile ops-icon-tile-muted shrink-0">
                          <MonitorSmartphone className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold break-words" style={{ color: 'var(--ops-fg)' }}>
                            {s.label || deviceLabelFromUa(s.userAgent)}
                            {s.current ? (
                              <span className="ops-badge ops-badge-ok ml-2 align-middle">Current</span>
                            ) : null}
                          </p>
                          <p className="text-xs mt-1 break-words" style={{ color: 'var(--ops-fg-muted)' }}>
                            {[
                              ip || null,
                              s.lastSeenAt ? `Last seen ${new Date(s.lastSeenAt).toLocaleString()}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Session details unavailable'}
                          </p>
                        </div>
                      </div>
                      {!s.current && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            askConfirm({
                              title: 'Revoke session',
                              body: 'Revoke this session? That device will need to sign in again.',
                              confirmLabel: 'Revoke',
                              tone: 'danger',
                              onConfirm: () => revokeSession(s.id),
                            })
                          }
                          className="ops-btn ops-btn-danger text-xs shrink-0"
                        >
                          Revoke
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : tab === 'network' ? (
        <div className="max-w-3xl space-y-5" data-tour="portal-security-network">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="ops-card ops-kpi ops-kpi-bar-sky p-4">
              <div className="ops-icon-tile mb-2">
                <MapPin className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ops-fg-subtle)' }}>
                Your address
              </p>
              <p className="text-sm font-semibold mt-1 font-mono break-all" style={{ color: 'var(--ops-fg)' }}>
                {clientIp || '—'}
              </p>
            </div>
            <div className="ops-card ops-kpi ops-kpi-bar-emerald p-4">
              <div className="ops-icon-tile mb-2">
                <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ops-fg-subtle)' }}>
                This request
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: 'var(--ops-fg)' }}>
                {clientAllowed == null ? '—' : clientAllowed ? 'Allowed' : 'Blocked'}
              </p>
            </div>
            <div className="ops-card ops-kpi ops-kpi-bar-amber p-4">
              <div className="ops-icon-tile mb-2">
                <Network className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ops-fg-subtle)' }}>
                Enforcement
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: 'var(--ops-fg)' }}>
                {ipEnforced ? 'Restricted' : 'Open'}
              </p>
            </div>
          </div>

          <div className="ops-card p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="ops-icon-tile shrink-0">
                <Network className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  {pt('enterprise.network.allowlistTitle')}
                </h3>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  {pt('enterprise.network.allowlistDescription')}
                </p>
              </div>
            </div>
            {ipLoading ? (
              <EntSkeleton rows={3} />
            ) : ipUnavailable ? (
              <div className="rounded-xl border px-4 py-8 text-center" style={{ borderColor: 'var(--ops-border)' }}>
                <Ban className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ops-fg-subtle)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>
                  Network controls unavailable
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                  The IP allowlist service is not available on this installation, or access was denied.
                </p>
              </div>
            ) : (
              <>
                <ul className="space-y-2">
                  {ipEntries.length === 0 ? (
                    <li className="rounded-xl border px-4 py-6 text-center text-xs" style={{ borderColor: 'var(--ops-border)', color: 'var(--ops-fg-muted)' }}>
                      {pt('enterprise.network.empty')}
                    </li>
                  ) : (
                    ipEntries.map((entry) => (
                      <li
                        key={entry.id}
                        className="ops-card ops-card-static p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-mono font-semibold break-all" style={{ color: 'var(--ops-fg)' }}>
                            {entry.cidr}
                          </p>
                          {entry.label ? (
                            <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-muted)' }}>{entry.label}</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            askConfirm({
                              title: 'Remove allowlist entry',
                              body: `Remove ${entry.cidr} from the allowlist?`,
                              confirmLabel: 'Remove',
                              tone: 'danger',
                              onConfirm: () => removeIpEntry(entry.id),
                            })
                          }
                          className="ops-btn ops-btn-danger text-xs shrink-0"
                        >
                          Remove
                        </button>
                      </li>
                    ))
                  )}
                </ul>
                <form onSubmit={addIpEntry} className="space-y-3 pt-2">
                  <input
                    value={newCidr}
                    onChange={(e) => setNewCidr(e.target.value)}
                    placeholder="IP or CIDR (e.g. 203.0.113.10 or 10.0.0.0/8)"
                    required
                    className="ops-field"
                  />
                  <input
                    value={newCidrLabel}
                    onChange={(e) => setNewCidrLabel(e.target.value)}
                    placeholder="Label (optional) — office, VPN, partner"
                    className="ops-field"
                  />
                  <button
                    type="submit"
                    disabled={saving || !newCidr.trim()}
                    className="inline-flex items-center gap-2 ops-btn ops-btn-primary text-sm font-semibold disabled:opacity-50"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Add entry
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : tab === 'audit' ? (
        <div className="space-y-5" data-tour="portal-security-audit">
          <div className="ops-card p-5 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="ops-icon-tile shrink-0">
                <ScrollText className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  {pt('enterprise.audit.title')}
                </h3>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  {pt('enterprise.audit.description')}
                </p>
                <p className="text-[11px] mt-2" style={{ color: 'var(--ops-fg-subtle)' }}>
                  {pt('enterprise.audit.retentionNote')}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void exportAudit()}
              className="inline-flex items-center gap-2 ops-btn ops-btn-primary text-sm font-semibold disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              {pt('enterprise.audit.export')}
            </button>
          </div>

          <div className="ops-card ops-card-static overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--ops-border)' }}>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Recent events</h3>
              <span className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>
                {auditTotal} total
              </span>
            </div>
            {auditLoading ? (
              <div className="p-5"><EntSkeleton rows={5} /></div>
            ) : auditUnavailable ? (
              <div className="px-4 py-8 text-center">
                <Ban className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ops-fg-subtle)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>Unable to load audit trail</p>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                  Audit query is unavailable on this installation, or access was denied.
                </p>
              </div>
            ) : auditEntries.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <ScrollText className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ops-fg-subtle)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>No events yet</p>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                  Privileged actions for this workspace will appear here.
                </p>
              </div>
            ) : (
              <div className="ops-h-rail is-plain">
                <table className="ops-table" style={{ minWidth: '44rem' }}>
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Action</th>
                      <th>Actor</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditEntries.map((e, idx) => {
                      const when = e.timestamp || e.createdAt;
                      const action = e.actionName || e.action || e.category || '—';
                      return (
                        <tr key={e.id || `${action}-${idx}`}>
                          <td className="whitespace-nowrap">
                            {when ? new Date(when).toLocaleString() : '—'}
                          </td>
                          <td>
                            <p className="font-medium break-words" style={{ color: 'var(--ops-fg)' }}>{action}</p>
                            {e.category && e.category !== action && (
                              <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>{e.category}</p>
                            )}
                          </td>
                          <td className="break-words">{actorLabel(e)}</td>
                          <td>
                            <span
                              className={`ops-badge ${
                                String(e.result || '').toLowerCase().includes('fail') ||
                                String(e.result || '').toLowerCase().includes('deny')
                                  ? 'ops-badge-danger'
                                  : String(e.severity || '').toLowerCase() === 'high' ||
                                      String(e.severity || '').toLowerCase() === 'critical'
                                    ? 'ops-badge-warn'
                                    : 'ops-badge-ok'
                              }`}
                            >
                              {e.result || e.severity || 'Recorded'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'residency' ? (
        <div className="max-w-3xl space-y-5" data-tour="portal-security-residency">
          <div className="ops-card p-5 flex items-start gap-3">
            <div className="ops-icon-tile shrink-0">
              <Globe2 className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                {pt('enterprise.residency.title')}
              </h3>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                {pt('enterprise.residency.description')}
              </p>
              {regions.find((r) => r.id === region) && (
                <p className="text-xs mt-2" style={{ color: 'var(--ops-fg)' }}>
                  Selected:{' '}
                  <span className="font-semibold">{regions.find((r) => r.id === region)?.name}</span>
                  {regions.find((r) => r.id === region)?.gdprCompliant ? (
                    <span className="ops-badge ops-badge-ok ml-2">GDPR-ready</span>
                  ) : null}
                </p>
              )}
            </div>
          </div>
          <div className="ops-card p-5 space-y-3">
            <div className="space-y-2">
              {regions.map((r) => (
                <label
                  key={r.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer"
                  style={
                    region === r.id
                      ? {
                          borderColor: 'var(--ops-border-strong)',
                          background: 'var(--ops-accent-soft)',
                        }
                      : { borderColor: 'var(--ops-border)' }
                  }
                >
                  <input
                    type="radio"
                    name="region"
                    checked={region === r.id}
                    onChange={() => setRegion(r.id)}
                    className="sr-only"
                  />
                  <Building2
                    className="w-4 h-4 shrink-0"
                    style={{
                      color: region === r.id ? 'var(--ops-accent)' : 'var(--ops-fg-subtle)',
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <span
                      className="text-sm font-medium block"
                      style={{ color: 'var(--ops-fg)' }}
                    >
                      {r.name}
                    </span>
                    {r.location && (
                      <span className="text-[11px]" style={{ color: 'var(--ops-fg-muted)' }}>
                        {r.location}
                      </span>
                    )}
                  </div>
                  {r.gdprCompliant && <span className="ops-badge ops-badge-ok">GDPR</span>}
                  {region === r.id && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--ops-accent)' }} />
                  )}
                </label>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={saving || regions.length === 0}
            onClick={saveResidency}
            className="inline-flex items-center gap-2 ops-btn ops-btn-primary text-sm font-semibold disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {pt('enterprise.residency.save')}
          </button>
        </div>
      ) : null}
    </>
  );
}

export default function EnterpriseSettingsPage() {
  return (
    <Suspense fallback={<EntSkeleton rows={8} />}>
      <EnterpriseSettingsInner />
    </Suspense>
  );
}
