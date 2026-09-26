'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Building2, Shield, Settings, Users, FileText,
  ChevronRight, Zap, Server,
  CheckCircle2, Clock, ArrowRight, ShieldCheck,
  Database, Mail, FileIcon as FileLucide,
  Loader2, CreditCard,
} from 'lucide-react';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { PRODUCT_NAME } from '@/lib/product';
import { PageHeader, SectionCard, StatCard, Pill, Button, Skeleton, cx } from '@/components/hrms/ui';
import { api, getActiveRole, toastError } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

interface UsersStats {
  total: number;
  active: number;
  terminated: number;
  admins: number;
}

interface WorkflowStats {
  total: number;
  active: number;
  paused: number;
  draft: number;
}

interface AuditStats {
  total: number;
  last24h: number;
  last7d: number;
  criticals7d: number;
}

export default function SettingsPage() {
  const { t } = useLocale();
  const [userRole, setUserRole] = useState<HrmsRole | null>(null);
  const [usersStats, setUsersStats] = useState<UsersStats | null>(null);
  const [wfStats, setWfStats] = useState<WorkflowStats | null>(null);
  const [auditStats, setAuditStats] = useState<AuditStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    setUserRole(getActiveRole());
  }, []);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    const role = getActiveRole();
    if (!role) { setStatsLoading(false); return; }

    const promises: Promise<void>[] = [];

    // Users stats
    if (hasHrmsPermission(role, 'MANAGE_USERS')) {
      promises.push(
        api.get('/api/hrms/settings/users', { includeStats: true, limit: 1 })
          .then((r: any) => {
            const s = r.stats as UsersStats | undefined;
            if (s) setUsersStats(s);
          })
          .catch(() => {})
      );
    }

    // Workflows stats (available to all allowed roles)
    promises.push(
      api.get('/api/hrms/settings/workflows')
        .then((r: any) => {
          const s = r.stats as WorkflowStats | undefined;
          if (s) setWfStats(s);
        })
        .catch(() => {})
    );

    // Audit stats
    if (hasHrmsPermission(role, 'VIEW_AUDIT_LOGS')) {
      promises.push(
        api.get('/api/hrms/audit-logs', { includeStats: true, limit: 1 })
          .then((r: any) => {
            const s = r.stats as AuditStats | undefined;
            if (s) setAuditStats(s);
          })
          .catch(() => {})
      );
    }

    await Promise.all(promises);
    setStatsLoading(false);
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const canManageCompany = hasHrmsPermission(userRole, 'MANAGE_COMPANY_SETTINGS');
  const canManageUsers = hasHrmsPermission(userRole, 'MANAGE_USERS');
  const canViewAudit = hasHrmsPermission(userRole, 'VIEW_AUDIT_LOGS');
  const canManageWorkflows = hasHrmsPermission(userRole, 'MANAGE_WORKFLOWS');

  const settingsSections = [
    {
      title: 'Company Settings',
      description: 'Organization profile, legal info, work schedule and policies',
      icon: Building2,
      href: '/hrms/settings/company',
      permission: canManageCompany,
      accent: 'brand' as const,
      stats: 'Configure org identity',
      badge: 'Verified'
    },
    {
      title: 'Users & Roles',
      description: 'User accounts, role assignments, permissions and access control',
      icon: Users,
      href: '/hrms/settings/users',
      permission: canManageUsers,
      accent: 'violet' as const,
      stats: usersStats ? `${usersStats.total} total, ${usersStats.active} active` : 'Loading…',
      badge: '6 roles'
    },
    {
      title: 'Workflows',
      description: 'Approval flows, automation rules and business process configs',
      icon: Settings,
      href: '/hrms/settings/workflows',
      permission: canManageWorkflows,
      accent: 'sky' as const,
      stats: wfStats ? `${wfStats.active} active, ${wfStats.paused} paused` : 'Loading…',
      badge: `${wfStats?.total ?? 0} total`
    },
    {
      title: 'Audit Logs',
      description: 'System activity, security events and change history tracking',
      icon: FileText,
      href: '/hrms/audit-logs',
      permission: canViewAudit,
      accent: 'amber' as const,
      stats: auditStats ? `${auditStats.total.toLocaleString()} events` : 'Loading…',
      badge: `${auditStats?.criticals7d ?? 0} critical this week`
    },
    {
      title: 'Subscription & Billing',
      description: 'Manage your HRMS plan, seats, and Stripe payment details',
      icon: CreditCard,
      href: '/hrms/settings/billing',
      permission: canManageCompany,
      accent: 'emerald' as const,
      stats: 'Stripe-powered billing',
      badge: 'Billing'
    },
  ].filter(section => section.permission);

  const ACCENT_STYLES = {
    brand:   'from-brand-500 to-teal-600 bg-brand-50 text-brand-700 border-brand-100',
    violet:  'from-violet-500 to-fuchsia-600 bg-violet-50 text-violet-700 border-violet-100',
    sky:     'from-sky-500 to-indigo-600 bg-sky-50 text-sky-700 border-sky-100',
    amber:   'from-amber-500 to-orange-600 bg-amber-50 text-amber-700 border-amber-100',
    emerald: 'from-emerald-500 to-teal-600 bg-emerald-50 text-emerald-700 border-emerald-100',
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('settingsMain.eyebrow')}
        title={t('settingsMain.title')}
        description={t('settingsMain.description')}
        icon={Shield}
        accent="stone"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Settings' }
        ]}
        stats={[
          { label: 'Modules', value: settingsSections.length },
          { label: 'System status', value: 'Online' },
          { label: 'Version', value: 'v2.0.0' },
          { label: 'Data export', value: 'Available' },
        ]}
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statsLoading ? (
          <>
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </>
        ) : (
          <>
            <StatCard
              label="Active Users"
              value={usersStats?.active?.toLocaleString() ?? '—'}
              icon={Users}
              accent="violet"
              hint={`${usersStats?.total ?? 0} total accounts`}
            />
            <StatCard
              label="Workflows"
              value={wfStats?.total?.toString() ?? '—'}
              icon={Settings}
              accent="sky"
              hint={`${wfStats?.active ?? 0} active, ${wfStats?.paused ?? 0} paused`}
            />
            <StatCard
              label="Audit Events"
              value={auditStats?.total ? `${(auditStats.total / 1000).toFixed(1)}k` : '—'}
              icon={FileText}
              accent="amber"
              hint={`${auditStats?.last7d ?? 0} this week`}
            />
            <StatCard
              label="System Health"
              value="100%"
              icon={ShieldCheck}
              accent="emerald"
              hint="All systems operational"
            />
          </>
        )}
      </div>

      {/* Settings Grid */}
      <SectionCard 
        title="Configuration Modules" 
        description={`${settingsSections.length} modules available based on your permissions`}
      >
        {settingsSections.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-stone-400" />
            </div>
            <h3 className="font-bold text-stone-900 mb-2">No Access</h3>
            <p className="text-sm text-stone-500">You don&apos;t have permission to access any settings modules.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {settingsSections.map((section, i) => {
              const style = ACCENT_STYLES[section.accent];
              return (
                <motion.div
                  key={section.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link
                    href={section.href}
                    className="group block h-full rounded-2xl border border-stone-200 bg-white p-5 hover:border-stone-300 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className={cx(
                        'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br',
                        style
                      )}>
                        <section.icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-stone-900 group-hover:text-brand-600 transition-colors">
                              {section.title}
                            </h3>
                            <p className="text-sm text-stone-500 mt-0.5 line-clamp-2">{section.description}</p>
                          </div>
                          <ChevronRight className="w-5 h-5 text-stone-300 group-hover:text-brand-600 group-hover:translate-x-1 transition-all flex-shrink-0 mt-0.5" />
                        </div>
                        
                        <div className="mt-3 flex items-center gap-2 flex-wrap">
                          <span className={cx(
                            'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border',
                            style
                          )}>
                            {section.badge}
                          </span>
                          <span className="text-xs text-stone-400">•</span>
                          <span className="text-xs text-stone-500">{section.stats}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* System Status & Info */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <SectionCard 
          title="System Health" 
          className="lg:col-span-2"
          actions={<Pill tone="emerald" icon={CheckCircle2}>Operational</Pill>}
        >
          <div className="space-y-4">
            {[
              { label: 'API Status', status: 'Healthy', latency: '45ms', icon: Server, color: 'emerald' },
              { label: 'Database', status: 'Connected', latency: '12ms', icon: DatabaseIcon, color: 'emerald' },
              { label: 'Email Service', status: 'Active', latency: '230ms', icon: MailIcon, color: 'emerald' },
              { label: 'File Storage', status: 'Available', latency: '89ms', icon: FileIcon, color: 'emerald' },
            ].map((service) => (
              <div key={service.label} className="flex items-center justify-between p-3 rounded-xl border border-stone-100 bg-stone-50/50">
                <div className="flex items-center gap-3">
                  <div className={cx(
                    'w-9 h-9 rounded-lg flex items-center justify-center',
                    `bg-${service.color}-100`
                  )}>
                    <service.icon className={cx('w-4 h-4', `text-${service.color}-600`)} />
                  </div>
                  <div>
                    <p className="font-semibold text-stone-900 text-sm">{service.label}</p>
                    <p className="text-xs text-stone-500">{service.status}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-stone-400">{service.latency}</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="System Information">
          <div className="space-y-4">
            <InfoRow label="Version" value={`${PRODUCT_NAME} v2.0.0`} icon={Zap} />
            <InfoRow label="Environment" value="Production" icon={Server} />
            <InfoRow label="Database" value="PostgreSQL (tenant-isolated)" icon={Database} />
            <InfoRow label="Last Updated" value={new Date().toLocaleDateString('en-GB')} icon={Clock} />
            <div className="pt-3 border-t border-stone-100 space-y-2">
              <Button
                variant="secondary"
                className="w-full"
                icon={FileText}
                onClick={async () => {
                  try {
                    const res = await fetch('/api/hrms/export/data', { credentials: 'include' });
                    if (!res.ok) {
                      const err = await res.json().catch(() => ({}));
                      toastError('Export failed', err.error ?? 'Unable to export');
                      return;
                    }
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `hrms-export-${new Date().toISOString().slice(0, 10)}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {
                    toastError('Export failed', 'Network error');
                  }
                }}
              >
                Download my data (GDPR)
              </Button>
              <Button variant="secondary" className="w-full" icon={ArrowRight}>View Changelog</Button>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Quick Actions */}
      <SectionCard title="Quick Actions" description="Frequently used configuration tasks">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <QuickAction 
            icon={Building2} 
            label="Edit Company" 
            href="/hrms/settings/company" 
            description="Update org details"
            color="brand"
          />
          <QuickAction 
            icon={Users} 
            label="Add User" 
            href="/hrms/settings/users" 
            description="Create new account"
            color="violet"
          />
          <QuickAction 
            icon={Settings} 
            label="New Workflow" 
            href="/hrms/settings/workflows" 
            description="Create automation"
            color="sky"
          />
          <QuickAction 
            icon={FileText} 
            label="View Logs" 
            href="/hrms/audit-logs" 
            description="Check activity"
            color="amber"
          />
          <QuickAction 
            icon={Zap} 
            label="Integrations" 
            href="/hrms/settings/integrations" 
            description="Slack, payroll, accounting"
            color="brand"
          />
        </div>
      </SectionCard>
    </div>
  );
}

// Helper Components
function InfoRow({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Zap }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-stone-500">
        <Icon className="w-4 h-4" />
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-sm font-medium text-stone-900">{value}</span>
    </div>
  );
}

function QuickAction({ 
  icon: Icon, 
  label, 
  href, 
  description,
  color 
}: { 
  icon: typeof Building2; 
  label: string; 
  href: string; 
  description: string;
  color: 'brand' | 'violet' | 'sky' | 'amber';
}) {
  const colorMap = {
    brand:  'from-brand-500 to-teal-600 bg-brand-50 text-brand-600',
    violet: 'from-violet-500 to-fuchsia-600 bg-violet-50 text-violet-600',
    sky:    'from-sky-500 to-indigo-600 bg-sky-50 text-sky-600',
    amber:  'from-amber-500 to-orange-600 bg-amber-50 text-amber-600',
  };
  
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 p-4 rounded-xl border border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm transition-all"
    >
      <div className={cx(
        'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 bg-gradient-to-br',
        colorMap[color]
      )}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-stone-900 text-sm">{label}</p>
        <p className="text-xs text-stone-500">{description}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 group-hover:translate-x-1 transition-all" />
    </Link>
  );
}

// Icon aliases
const DatabaseIcon = Database;
const MailIcon = Mail;
const FileIcon = FileLucide;
