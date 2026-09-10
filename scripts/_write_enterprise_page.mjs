import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(__dirname, '../src/app/portal/settings/enterprise/page.tsx');

const content = `'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CreditCard,
  Globe2,
  Loader2,
  Shield,
  CheckCircle2,
  Users,
  Crown,
  Mail,
} from 'lucide-react';
import {
  PortalLoading,
  PortalNoticeModal,
  PortalShell,
  usePortalSession,
} from '@/components/portal/PortalShell';
import {
  EntConfirmModal,
  EntEmpty,
  EntSkeleton,
} from '@/components/enterprise/EntKit';

type Tab = 'sso' | 'billing' | 'residency' | 'team';

interface RegionOption {
  id: string;
  name: string;
  location?: string;
  gdprCompliant?: boolean;
  available?: boolean;
}

interface BillingView {
  plan: string;
  status: string;
  seatLimit: number | null;
  seatsUsed: number | null;
  renewsAt: string | null;
  hasSubscription: boolean;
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
  confirmLabel: string;
  tone?: 'default' | 'danger';
  requireText?: string;
  onConfirm: () => Promise<void>;
} | null;

function EnterpriseSettingsInner() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'sso';
  const { session, loading: sessionLoading, logout } = usePortalSession();
  const [tab, setTab] = useState<Tab>(
    ['sso', 'billing', 'residency', 'team'].includes(initialTab) ? initialTab : 'sso',
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    title: string;
    body: string;
    link?: string;
    linkHint?: string;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [ssoConfigured, setSsoConfigured] = useState(false);
  const [ssoProvider, setSsoProvider] = useState('saml');
  const [ssoDomain, setSsoDomain] = useState('');
  const [autoProvision, setAutoProvision] = useState(true);

  const [billing, setBilling] = useState<BillingView>({
    plan: 'FREE',
    status: 'active',
    seatLimit: 5,
    seatsUsed: null,
    renewsAt: null,
    hasSubscription: false,
  });
  const [plans, setPlans] = useState<
    Array<{ plan: string; name: string; description: string; monthlyPrice: number }>
  >([]);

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

  const load = useCallback(async (tenantId: string) => {
    setLoading(true);
    try {
      const [ssoRes, billRes, plansRes, regionsRes, configRes] = await Promise.all([
        fetch(\`/api/platform/sso?tenantId=\${encodeURIComponent(tenantId)}\`),
        fetch(\`/api/platform/billing?tenantId=\${encodeURIComponent(tenantId)}\`),
        fetch('/api/platform/billing?action=plans'),
        fetch('/api/platform/data-residency?action=all-regions'),
        fetch(
          \`/api/platform/data-residency?action=tenant-config&tenantId=\${encodeURIComponent(tenantId)}\`,
        ),
        loadTeam(),
      ]);

      const ssoData = await ssoRes.json().catch(() => ({}));
      const billData = await billRes.json().catch(() => ({}));
      const plansData = await plansRes.json().catch(() => ({}));
      const regionsData = await regionsRes.json().catch(() => ({}));
      const configData = await configRes.json().catch(() => ({}));

      setSsoConfigured(!!ssoData.configured);
      setSsoEnabled(!!ssoData.enabled);
      if (ssoData.provider) setSsoProvider(ssoData.provider);
      if (typeof ssoData.autoProvision === 'boolean') setAutoProvision(ssoData.autoProvision);
      if (typeof ssoData.domain === 'string') setSsoDomain(ssoData.domain);

      const limits = billData.limits || {};
      setBilling({
        plan: billData.billing?.plan || billData.subscription?.plan || billData.plan || 'FREE',
        status: (billData.billing?.status || billData.subscription?.status || billData.status || 'active').toLowerCase(),
        seatLimit: billData.billing?.seatLimit ?? billData.seatLimit ?? limits.maxUsers ?? null,
        seatsUsed: billData.billing?.seatsUsed ?? billData.seatsUsed ?? null,
        renewsAt: billData.billing?.renewsAt || billData.renewsAt
          ? new Date(billData.billing?.renewsAt || billData.renewsAt).toLocaleDateString()
          : null,
        hasSubscription: !!billData.hasSubscription,
      });

      setPlans(
        (plansData.plans || []).map(
          (p: { plan: string; name: string; description: string; monthlyPrice: number }) => ({
            plan: p.plan,
            name: p.name,
            description: p.description,
            monthlyPrice: p.monthlyPrice,
          }),
        ),
      );

      const available = (regionsData.regions || []).filter(
        (r: RegionOption) => r.available !== false,
      );
      setRegions(available);
      if (configData.configured && configData.config?.primaryRegion) {
        setRegion(configData.config.primaryRegion);
      } else if (available[0]?.id) {
        setRegion(available[0].id);
      }
    } catch {
      setNotice({
        title: 'Unable to load settings',
        body: 'Enterprise settings could not be loaded. Please refresh and try again.',
      });
    } finally {
      setLoading(false);
    }
  }, [loadTeam]);

  useEffect(() => {
    if (session?.tenantId) void load(session.tenantId);
    else if (session) setLoading(false);
  }, [session, load]);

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
          enforceSso: false,
        }),
      });
      const configureData = await configureRes.json().catch(() => ({}));
      if (!configureRes.ok) {
        setNotice({
          title: 'Save failed',
          body: configureData.error || 'Could not configure SSO for this workspace.',
        });
        return;
      }
      setNotice({
        title: 'SSO updated',
        body: ssoEnabled
          ? 'Single sign-on is configured and enabled for this workspace.'
          : 'SSO settings saved. Identity-provider sign-in remains disabled until you enable it.',
      });
      setSsoConfigured(true);
      await load(session.tenantId);
    } catch {
      setNotice({ title: 'Save failed', body: 'A network error occurred while saving SSO settings.' });
    } finally {
      setSaving(false);
    }
  };

  const requestUpgrade = async (plan: string) => {
    if (!session?.tenantId) return;
    if (!iAmOwner) {
      setNotice({
        title: 'Owner required',
        body: 'Only the workspace Owner can request plan upgrades. Ask the Owner or transfer ownership first.',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-checkout',
          tenantId: session.tenantId,
          plan,
          billingCycle: 'monthly',
          email: session.email,
          tenantName: session.tenantName || 'Organization',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request-upgrade',
          tenantId: session.tenantId,
          plan,
        }),
      }).catch(() => null);
      setNotice({
        title: 'Upgrade requested',
        body:
          data.message ||
          \`Upgrade to \${plan} was recorded for your operator. Self-serve Stripe checkout is not configured on this install.\`,
      });
    } catch {
      setNotice({ title: 'Upgrade failed', body: 'Could not start the upgrade flow. Try again later.' });
    } finally {
      setSaving(false);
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
      if (!res.ok) {
        setNotice({ title: 'Update failed', body: data.error || 'Could not update data residency.' });
      } else {
        setNotice({
          title: 'Residency updated',
          body: 'Your preferred data region has been recorded for this workspace.',
        });
      }
    } catch {
      setNotice({ title: 'Update failed', body: 'A network error occurred while updating residency.' });
    } finally {
      setSaving(false);
    }
  };

  if (sessionLoading || !session) return <PortalLoading />;

  const tabs: Array<{ id: Tab; label: string; icon: typeof Shield }> = [
    { id: 'team', label: 'Team & ownership', icon: Users },
    { id: 'sso', label: 'Security & SSO', icon: Shield },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'residency', label: 'Data residency', icon: Globe2 },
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
      if (!res.ok) {
        setNotice({ title: 'Invite failed', body: data.error || 'Could not invite admin.' });
        return;
      }
      setInviteName('');
      setInviteEmail('');
      const emailSent = !!data.emailSent;
      setNotice(
        emailSent
          ? {
              title: 'Invitation sent',
              body: \`An activation email was sent to \${data.member?.email || inviteEmail}. They will open the link, set their password, then sign in to the workspace portal.\`,
            }
          : {
              title: 'Invitation ready',
              body: 'Email delivery is not set up on this install yet. Copy the secure activation link below and share it privately with your teammate. They will set their own password on that page.',
              link: data.acceptUrl,
              linkHint: 'Share this link only with the invited person',
            },
      );
      await loadTeam();
    } catch {
      setNotice({ title: 'Invite failed', body: 'Network error while inviting admin.' });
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
      if (!res.ok) {
        setNotice({ title: 'Action failed', body: data.error || 'Could not update team.' });
        return;
      }
      if (data.team?.members) setMembers(data.team.members);
      else await loadTeam();
      if (action === 'resend-invite') {
        setNotice(
          data.emailSent
            ? {
                title: 'Invitation resent',
                body: 'A new activation email was sent to your teammate.',
              }
            : {
                title: 'New activation link ready',
                body: 'Email delivery is not set up on this install yet. Copy the secure link below and share it privately with your teammate.',
                link: data.acceptUrl,
                linkHint: 'Share this link only with the invited person',
              },
        );
      }
      setEditingId(null);
    } catch {
      setNotice({ title: 'Action failed', body: 'Network error while updating team.' });
    } finally {
      setSaving(false);
    }
  };

  const requestTeamAction = (
    action: string,
    payload: Record<string, unknown>,
    opts?: { title: string; body: string; confirmLabel?: string; tone?: 'default' | 'danger'; requireText?: string },
  ) => {
    if (!iAmOwner) return;
    if (!opts) {
      void runTeamAction(action, payload);
      return;
    }
    setConfirmAction({
      title: opts.title,
      body: opts.body,
      confirmLabel: opts.confirmLabel || 'Confirm',
      tone: opts.tone || 'danger',
      requireText: opts.requireText,
      onConfirm: async () => {
        await runTeamAction(action, payload);
      },
    });
  };

  const doTransfer = async () => {
    if (!iAmOwner || !transferToId) return;
    const target = members.find((m) => m.id === transferToId);
    setConfirmAction({
      title: 'Transfer ownership',
      body: \`Transfer ownership to \${target?.name || 'this member'}? You will become a Tenant Admin. Billing authority moves with ownership. This cannot be undone without their cooperation.\`,
      confirmLabel: 'Transfer ownership',
      tone: 'danger',
      requireText: target?.email || target?.name || 'TRANSFER',
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await fetch('/api/platform/team', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'transfer-ownership', toUserId: transferToId }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setNotice({ title: 'Transfer failed', body: data.error || 'Could not transfer ownership.' });
            return;
          }
          setNotice({
            title: 'Ownership transferred',
            body: \`\${target?.name || 'Member'} is now the Owner across Portal, ATS, and HRMS. Billing authority moved with ownership.\`,
          });
          setTransferToId('');
          await loadTeam();
        } catch {
          setNotice({ title: 'Transfer failed', body: 'Network error while transferring ownership.' });
        } finally {
          setSaving(false);
        }
      },
    });
  };

  return (
    <PortalShell
      title="Enterprise settings"
      subtitle="Team, SSO, billing, and data residency for your workspace."
      session={session}
      onLogout={logout}
    >
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        link={notice?.link}
        linkHint={notice?.linkHint}
        onClose={() => setNotice(null)}
      />

      <EntConfirmModal
        open={!!confirmAction}
        title={confirmAction?.title || ''}
        body={confirmAction?.body || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        tone={confirmAction?.tone || 'default'}
        requireText={confirmAction?.requireText}
        busy={confirmBusy || saving}
        variant="ws"
        onCancel={() => !confirmBusy && setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          setConfirmBusy(true);
          try {
            await confirmAction.onConfirm();
            setConfirmAction(null);
          } finally {
            setConfirmBusy(false);
          }
        }}
      />

      <div className="ws-tab-bar mb-6" role="tablist" aria-label="Enterprise settings sections">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={\`ws-tab \${tab === id ? 'is-active' : ''}\`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {!session.tenantId ? (
        <div className="ws-card p-5" style={{ borderColor: 'rgba(251, 191, 36, 0.28)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Workspace not linked</p>
          <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
            Your account is not linked to a workspace tenant yet. Return to the portal home to finish setup before changing enterprise settings.
          </p>
        </div>
      ) : loading ? (
        <div className="ws-card p-5">
          <EntSkeleton rows={7} />
        </div>
      ) : tab === 'team' ? (
        <div className="space-y-5 max-w-3xl">
          <div className="ws-card p-5">
            <div className="flex items-start gap-3 mb-4">
              <div className="ws-icon-tile">
                <Crown className="w-4 h-4" style={{ color: 'var(--ws-accent)' }} />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Billing & founding Owner</p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
                  The Owner cannot be removed or demoted except by transferring ownership. Plan upgrades and billing authority stay locked to this account.
                </p>
              </div>
            </div>
            {ownerMember ? (
              <div className="ws-owner-card">
                <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>{ownerMember.name}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--ws-fg-subtle)' }}>{ownerMember.email}</p>
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--ws-fg-subtle)' }}>Owner is being resolved…</p>
            )}
          </div>

          <div className="ws-card p-5 overflow-hidden">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Members</h3>
              <span className="text-[11px]" style={{ color: 'var(--ws-fg-subtle)' }}>{members.length} total</span>
            </div>
            {members.length === 0 ? (
              <EntEmpty
                icon={<Users className="w-5 h-5" />}
                title="No members yet"
                body="Invite a Tenant Admin to collaborate on this workspace."
              />
            ) : (
              <ul className="divide-y" style={{ borderColor: 'var(--ws-border)' }}>
                {members.map((m) => (
                  <li key={m.id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {editingId === m.id ? (
                          <div className="flex flex-wrap gap-2">
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="ws-input flex-1 min-w-[10rem]"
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
                              className="ws-btn ws-btn-primary text-xs"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="ws-btn text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm font-medium truncate" style={{ color: 'var(--ws-fg)' }}>{m.name}</p>
                            <p className="text-xs truncate" style={{ color: 'var(--ws-fg-subtle)' }}>{m.email}</p>
                          </>
                        )}
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          <span className={\`ws-member-badge \${m.isOwner ? 'is-owner' : ''}\`}>
                            {m.roleLabel}
                          </span>
                          {!m.isActive && (
                            <span className="ws-member-badge is-inactive">Inactive</span>
                          )}
                          {m.invitePending && (
                            <span className="ws-member-badge is-pending">Invite pending</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {iAmOwner && !m.isOwner && (
                      <div className="flex flex-wrap gap-2">
                        {editingId !== m.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(m.id);
                              setEditName(m.name);
                            }}
                            className="ws-link-btn"
                          >
                            Edit name
                          </button>
                        )}
                        {m.invitePending && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void runTeamAction('resend-invite', { memberId: m.id })}
                            className="ws-link-btn"
                          >
                            Resend invite
                          </button>
                        )}
                        {m.isActive ? (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              requestTeamAction(
                                'set-active',
                                { memberId: m.id, isActive: false },
                                {
                                  title: 'Deactivate member',
                                  body: \`Deactivate \${m.name}? They will lose portal, ATS, and HRMS access until reactivated.\`,
                                  confirmLabel: 'Deactivate',
                                  tone: 'danger',
                                },
                              )
                            }
                            className="ws-link-btn is-warn"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void runTeamAction('set-active', { memberId: m.id, isActive: true })
                            }
                            className="ws-link-btn is-ok"
                          >
                            Reactivate
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            requestTeamAction(
                              'remove-member',
                              { memberId: m.id },
                              {
                                title: 'Remove member',
                                body: \`Remove \${m.name} from this workspace? They will be deactivated across the suite.\`,
                                confirmLabel: 'Remove member',
                                tone: 'danger',
                                requireText: m.email || m.name,
                              },
                            )
                          }
                          className="ws-link-btn is-danger"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {iAmOwner && (
            <>
              <form onSubmit={inviteAdmin} className="ws-card p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="ws-icon-tile">
                    <Mail className="w-4 h-4" style={{ color: 'var(--ws-accent)' }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Invite Tenant Admin</h3>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
                      Sends an email invitation link. They set their own password, then get Portal + ATS Admin + HRMS HR Admin access. Does not grant ownership.
                    </p>
                  </div>
                </div>
                {!smtpConfigured && (
                  <div className="ws-callout-warn text-xs leading-relaxed">
                    Automatic email is not configured on this install yet. You can still invite teammates — after inviting, copy the activation link and share it privately.
                  </div>
                )}
                <input
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="ws-input"
                />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Work email"
                  required
                  className="ws-input"
                />
                <button type="submit" disabled={saving} className="ws-btn ws-btn-primary">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Send invite
                </button>
              </form>

              <div className="ws-card p-5 space-y-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Transfer ownership</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
                  Moves Owner across Portal, ATS, and HRMS. You become Tenant Admin. Invitee must have activated their account first.
                </p>
                <select
                  value={transferToId}
                  onChange={(e) => setTransferToId(e.target.value)}
                  className="ws-input"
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
                  className="ws-btn ws-btn-danger"
                >
                  Transfer ownership
                </button>
              </div>
            </>
          )}
        </div>
      ) : tab === 'sso' ? (
        <form onSubmit={saveSso} className="max-w-xl space-y-5">
          <div className="ws-card p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--ws-fg-subtle)' }}>Status</span>
              <span className="font-semibold uppercase tracking-wide" style={{ color: ssoConfigured && ssoEnabled ? 'var(--ws-ok, #6ee7b7)' : 'var(--ws-fg-muted)' }}>
                {ssoConfigured ? (ssoEnabled ? 'Enabled' : 'Configured') : 'Not configured'}
              </span>
            </div>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Enable SSO</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--ws-fg-muted)' }}>
                  Allow users to sign in via your identity provider.
                </p>
              </div>
              <input
                type="checkbox"
                checked={ssoEnabled}
                onChange={(e) => setSsoEnabled(e.target.checked)}
                className="h-4 w-4 rounded"
              />
            </label>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>Provider</label>
              <select
                value={ssoProvider}
                onChange={(e) => setSsoProvider(e.target.value)}
                className="ws-input"
              >
                <option value="saml">SAML 2.0</option>
                <option value="oidc">OpenID Connect</option>
                <option value="google">Google Workspace</option>
                <option value="microsoft">Microsoft Entra ID</option>
                <option value="okta">Okta</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>
                Organization domain
              </label>
              <input
                value={ssoDomain}
                onChange={(e) => setSsoDomain(e.target.value)}
                placeholder="company.com"
                className="ws-input"
              />
            </div>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>Auto-provision users</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--ws-fg-muted)' }}>
                  Create workspace accounts on first successful SSO login.
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoProvision}
                onChange={(e) => setAutoProvision(e.target.checked)}
                className="h-4 w-4 rounded"
              />
            </label>
          </div>
          <button type="submit" disabled={saving} className="ws-btn ws-btn-primary">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save SSO settings
          </button>
        </form>
      ) : tab === 'billing' ? (
        <div className="space-y-4 max-w-3xl">
          <div className="ws-card p-5 grid sm:grid-cols-3 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold" style={{ color: 'var(--ws-fg-subtle)' }}>Plan</p>
              <p className="text-lg font-semibold mt-1" style={{ color: 'var(--ws-fg)' }}>{billing.plan}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold" style={{ color: 'var(--ws-fg-subtle)' }}>Status</p>
              <p className="text-lg font-semibold mt-1 capitalize" style={{ color: 'var(--ws-fg)' }}>{billing.status}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold" style={{ color: 'var(--ws-fg-subtle)' }}>Seat limit</p>
              <p className="text-lg font-semibold mt-1" style={{ color: 'var(--ws-fg)' }}>
                {billing.seatLimit != null ? billing.seatLimit : '—'}
              </p>
            </div>
          </div>
          <div className="ws-callout-warn text-xs leading-relaxed">
            <span className="font-semibold">Billing owner: </span>
            {ownerMember
              ? \`\${ownerMember.name} (\${ownerMember.email})\`
              : 'Resolving…'}
            . Only the Owner can request plan upgrades for this workspace.
          </div>
          {billing.renewsAt && (
            <p className="text-xs" style={{ color: 'var(--ws-fg-subtle)' }}>Current period ends {billing.renewsAt}.</p>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {plans
              .filter((p) => p.plan !== 'FREE')
              .map((p) => (
                <div key={p.plan} className="ws-card p-4 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>{p.name}</h3>
                    {billing.plan === p.plan && (
                      <span className="ws-plan-current">Current</span>
                    )}
                  </div>
                  <p className="text-xs flex-1" style={{ color: 'var(--ws-fg-muted)' }}>{p.description}</p>
                  <p className="text-sm mt-3 mb-3" style={{ color: 'var(--ws-fg)' }}>
                    {p.monthlyPrice === 0 ? 'Custom' : \`$\${p.monthlyPrice}/mo\`}
                  </p>
                  <button
                    type="button"
                    disabled={saving || billing.plan === p.plan}
                    onClick={() => requestUpgrade(p.plan)}
                    className="ws-btn ws-btn-primary w-full justify-center text-xs"
                  >
                    {billing.plan === p.plan ? 'Current plan' : \`Request \${p.name}\`}
                  </button>
                </div>
              ))}
          </div>
          {plans.filter((p) => p.plan !== 'FREE').length === 0 && (
            <EntEmpty
              title="No paid plans listed"
              body="Your operator has not published upgrade plans on this install yet."
            />
          )}
          <p className="text-xs" style={{ color: 'var(--ws-fg-subtle)' }}>
            Free workspaces do not generate invoices. Paid plans are fulfilled by your platform operator or Stripe when configured.
          </p>
        </div>
      ) : (
        <div className="max-w-xl space-y-5">
          <div className="ws-card p-5 space-y-4">
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
              Choose where your workspace data should primarily reside. Availability depends on your operator&apos;s deployment regions.
            </p>
            {regions.length === 0 ? (
              <EntEmpty
                icon={<Globe2 className="w-5 h-5" />}
                title="No regions available"
                body="Your operator has not published residency options for this install."
              />
            ) : (
              <div className="space-y-2">
                {regions.map((r) => (
                  <label
                    key={r.id}
                    className={\`ws-region-option \${region === r.id ? 'is-active' : ''}\`}
                  >
                    <input
                      type="radio"
                      name="region"
                      checked={region === r.id}
                      onChange={() => setRegion(r.id)}
                      className="sr-only"
                    />
                    <CheckCircle2
                      className="w-4 h-4 shrink-0"
                      style={{ color: region === r.id ? 'var(--ws-accent)' : 'var(--ws-fg-subtle)' }}
                    />
                    <div className="min-w-0">
                      <span className="text-sm font-medium block" style={{ color: 'var(--ws-fg)' }}>{r.name}</span>
                      {r.location && (
                        <span className="text-[11px]" style={{ color: 'var(--ws-fg-subtle)' }}>
                          {r.location}
                          {r.gdprCompliant ? ' · GDPR' : ''}
                        </span>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={saving || regions.length === 0}
            onClick={saveResidency}
            className="ws-btn ws-btn-primary"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save data residency
          </button>
        </div>
      )}
    </PortalShell>
  );
}

export default function EnterpriseSettingsPage() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <EnterpriseSettingsInner />
    </Suspense>
  );
}
`;

fs.writeFileSync(out, content, 'utf8');
console.log('wrote', out, fs.statSync(out).size);
