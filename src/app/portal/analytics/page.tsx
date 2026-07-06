'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface AuditStats {
  totalEvents: number;
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
  byResult: Record<string, number>;
  topActors: Array<{ actorId: string; count: number }>;
  topActions: Array<{ action: string; count: number }>;
}

interface APIStats {
  totalRequests: number;
  successRate: number;
  avgResponseTime: number;
  requestsByEndpoint: Record<string, number>;
  requestsByApp: Record<string, number>;
  errorsByCode: Record<string, number>;
  requestsOverTime: Array<{ timestamp: string; count: number }>;
}

interface SecurityAlert {
  id: string;
  severity: string;
  title: string;
  message: string;
  createdAt: string;
  acknowledgedAt?: string;
}

export default function AnalyticsPage() {
  const [auditStats, setAuditStats] = useState<AuditStats | null>(null);
  const [apiStats, setApiStats] = useState<APIStats | null>(null);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'audit' | 'api' | 'security'>('overview');
  const [timeRange, setTimeRange] = useState('24h');

  useEffect(() => {
    fetchData();
  }, [timeRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch audit stats
      const auditRes = await fetch(`/api/platform/audit?action=stats&tenantId=demo-tenant`);
      const auditData = await auditRes.json();
      setAuditStats(auditData);

      // Fetch API stats
      const hours = timeRange === '24h' ? 24 : timeRange === '7d' ? 168 : 720;
      const apiRes = await fetch(`/api/platform/gateway?action=stats&hours=${hours}`);
      const apiData = await apiRes.json();
      setApiStats(apiData);

      // Fetch security alerts
      const alertsRes = await fetch('/api/platform/security/alerts');
      const alertsData = await alertsRes.json();
      setAlerts(alertsData.alerts || []);

    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (n: number) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toString();
  };

  const severityColors: Record<string, string> = {
    info: 'bg-blue-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500',
    critical: 'bg-red-700',
  };

  const categoryIcons: Record<string, string> = {
    auth: '🔐',
    user: '👤',
    data: '📊',
    billing: '💳',
    admin: '⚙️',
    security: '🛡️',
    integration: '🔌',
    system: '🖥️',
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <Link href="/portal" className="text-sm text-blue-600 hover:text-blue-700 mb-2 inline-block">
                ← Back to Portal
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Analytics Dashboard
              </h1>
              <p className="mt-1 text-gray-600 dark:text-gray-400">
                Audit logs, API usage, and security insights
              </p>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
              <button
                onClick={fetchData}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Refresh
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-8">
              {[
                { id: 'overview', label: 'Overview', icon: '📊' },
                { id: 'audit', label: 'Audit Logs', icon: '📋' },
                { id: 'api', label: 'API Usage', icon: '🔌' },
                { id: 'security', label: 'Security', icon: '🛡️' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap
                    ${activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500 dark:text-gray-400">Total API Requests</div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {formatNumber(apiStats?.totalRequests || 0)}
                </div>
                <div className="text-sm text-green-500 mt-1">
                  {((apiStats?.successRate || 0) * 100).toFixed(1)}% success rate
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500 dark:text-gray-400">Avg Response Time</div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {(apiStats?.avgResponseTime || 0).toFixed(0)}ms
                </div>
                <div className="text-sm text-gray-400 mt-1">across all endpoints</div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500 dark:text-gray-400">Audit Events</div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {formatNumber(auditStats?.totalEvents || 0)}
                </div>
                <div className="text-sm text-gray-400 mt-1">in selected period</div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500 dark:text-gray-400">Security Alerts</div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {alerts.filter(a => !a.acknowledgedAt).length}
                </div>
                <div className="text-sm text-amber-500 mt-1">unacknowledged</div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Audit by Category */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Events by Category
                </h3>
                <div className="space-y-3">
                  {auditStats && Object.entries(auditStats.byCategory)
                    .sort(([, a], [, b]) => b - a)
                    .map(([category, count]) => (
                      <div key={category} className="flex items-center gap-3">
                        <span className="text-xl">{categoryIcons[category] || '📁'}</span>
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="capitalize text-gray-700 dark:text-gray-300">{category}</span>
                            <span className="text-gray-500">{count}</span>
                          </div>
                          <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${(count / auditStats.totalEvents) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* API by App */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  API Requests by App
                </h3>
                <div className="space-y-3">
                  {apiStats && Object.entries(apiStats.requestsByApp)
                    .sort(([, a], [, b]) => b - a)
                    .map(([app, count]) => {
                      const colors: Record<string, string> = {
                        landing: 'bg-purple-500',
                        ats: 'bg-teal-500',
                        hrms: 'bg-indigo-500',
                      };
                      return (
                        <div key={app} className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${colors[app] || 'bg-gray-500'}`} />
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="uppercase text-gray-700 dark:text-gray-300">{app}</span>
                              <span className="text-gray-500">{formatNumber(count)}</span>
                            </div>
                            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${colors[app] || 'bg-gray-500'} rounded-full`}
                                style={{ width: `${(count / apiStats.totalRequests) * 100}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Recent Security Alerts */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Recent Security Alerts
                </h3>
                <button
                  onClick={() => setActiveTab('security')}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  View all →
                </button>
              </div>
              {alerts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <span className="text-4xl">✅</span>
                  <p className="mt-2">No security alerts</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.slice(0, 5).map(alert => (
                    <div
                      key={alert.id}
                      className={`flex items-start gap-3 p-3 rounded-lg ${
                        alert.acknowledgedAt ? 'bg-gray-50 dark:bg-gray-700/50' : 'bg-red-50 dark:bg-red-900/20'
                      }`}
                    >
                      <div className={`w-2 h-2 mt-2 rounded-full ${severityColors[alert.severity]}`} />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">{alert.title}</div>
                        <div className="text-sm text-gray-500">
                          {new Date(alert.createdAt).toLocaleString()}
                        </div>
                      </div>
                      {!alert.acknowledgedAt && (
                        <span className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded">New</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Audit Tab */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            {/* Severity Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {auditStats && Object.entries(auditStats.bySeverity).map(([severity, count]) => (
                <div
                  key={severity}
                  className={`rounded-xl p-4 ${
                    severity === 'critical' ? 'bg-red-100 dark:bg-red-900/30' :
                    severity === 'error' ? 'bg-orange-100 dark:bg-orange-900/30' :
                    severity === 'warning' ? 'bg-yellow-100 dark:bg-yellow-900/30' :
                    'bg-blue-100 dark:bg-blue-900/30'
                  }`}
                >
                  <div className="text-2xl font-bold">{formatNumber(count)}</div>
                  <div className="text-sm capitalize">{severity}</div>
                </div>
              ))}
            </div>

            {/* Top Actions */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">Top Actions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b dark:border-gray-700">
                      <th className="pb-3 font-medium">Action</th>
                      <th className="pb-3 font-medium text-right">Count</th>
                      <th className="pb-3 font-medium text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditStats?.topActions.map(({ action, count }) => (
                      <tr key={action} className="border-b dark:border-gray-700">
                        <td className="py-3 font-mono text-xs">{action}</td>
                        <td className="py-3 text-right">{formatNumber(count)}</td>
                        <td className="py-3 text-right text-gray-500">
                          {((count / auditStats.totalEvents) * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Export Options */}
            <div className="flex gap-4">
              <a
                href="/api/platform/audit?action=export&format=csv&tenantId=demo-tenant"
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200"
              >
                Export CSV
              </a>
              <a
                href="/api/platform/audit?action=export&format=json&tenantId=demo-tenant"
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200"
              >
                Export JSON
              </a>
            </div>
          </div>
        )}

        {/* API Tab */}
        {activeTab === 'api' && (
          <div className="space-y-6">
            {/* Top Endpoints */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">Top API Endpoints</h3>
              <div className="space-y-3">
                {apiStats && Object.entries(apiStats.requestsByEndpoint)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 10)
                  .map(([endpoint, count]) => (
                    <div key={endpoint} className="flex items-center gap-4">
                      <code className="flex-1 text-sm font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                        {endpoint}
                      </code>
                      <div className="text-right">
                        <div className="font-medium">{formatNumber(count)}</div>
                        <div className="text-xs text-gray-500">requests</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Errors */}
            {apiStats && Object.keys(apiStats.errorsByCode).length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Errors by Code</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(apiStats.errorsByCode).map(([code, count]) => (
                    <div key={code} className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
                      <div className="text-xl font-bold text-red-600">{count}</div>
                      <div className="text-sm text-red-500">{code}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            {/* Alert Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500">Total Alerts</div>
                <div className="text-3xl font-bold mt-2">{alerts.length}</div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500">Unacknowledged</div>
                <div className="text-3xl font-bold mt-2 text-amber-500">
                  {alerts.filter(a => !a.acknowledgedAt).length}
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
                <div className="text-sm text-gray-500">Critical</div>
                <div className="text-3xl font-bold mt-2 text-red-500">
                  {alerts.filter(a => a.severity === 'critical').length}
                </div>
              </div>
            </div>

            {/* Alert List */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">All Security Alerts</h3>
              {alerts.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <span className="text-6xl">🛡️</span>
                  <p className="mt-4 text-lg">No security alerts to display</p>
                  <p className="text-sm">Your system is running securely</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {alerts.map(alert => (
                    <div
                      key={alert.id}
                      className={`border rounded-lg p-4 ${
                        alert.acknowledgedAt
                          ? 'border-gray-200 dark:border-gray-700'
                          : 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${severityColors[alert.severity]}`} />
                          <div>
                            <div className="font-medium">{alert.title}</div>
                            <div className="text-sm text-gray-500">
                              {new Date(alert.createdAt).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        {alert.acknowledgedAt ? (
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded">
                            Acknowledged
                          </span>
                        ) : (
                          <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                            Acknowledge
                          </button>
                        )}
                      </div>
                      <div className="mt-3 text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                        {alert.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
