'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Region {
  id: string;
  name: string;
  location: string;
  country: string;
  gdprCompliant: boolean;
  soc2Compliant: boolean;
  hipaaCompliant: boolean;
  available: boolean;
}

interface Plan {
  plan: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  features: {
    ats: string[];
    hrms: string[];
    platform: string[];
  };
  limits: {
    maxUsers: number;
    maxJobs: number;
    maxCandidates: number;
    maxEmployees: number;
    storageGb: number;
    apiCallsPerMonth: number;
  };
}

export default function EnterpriseSettingsPage() {
  const [activeTab, setActiveTab] = useState<'sso' | 'billing' | 'residency' | 'api' | 'audit'>('sso');
  const [loading, setLoading] = useState(true);
  
  // SSO State
  const [ssoProvider, setSsoProvider] = useState<string>('');
  const [ssoConfig, setSsoConfig] = useState<Record<string, string>>({});
  const [ssoEnabled, setSsoEnabled] = useState(false);
  
  // Billing State
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<string>('FREE');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  
  // Data Residency State
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string>('eu-west');
  const [complianceFlags, setComplianceFlags] = useState({
    gdpr: false,
    hipaa: false,
    soc2: false,
  });
  
  // API Keys State
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyScopes, setNewKeyScopes] = useState<string[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch plans
      const plansRes = await fetch('/api/platform/billing?action=plans');
      const plansData = await plansRes.json();
      setPlans(plansData.plans || []);

      // Fetch regions
      const regionsRes = await fetch('/api/platform/data-residency?action=all-regions');
      const regionsData = await regionsRes.json();
      setRegions(regionsData.regions || []);

      // Fetch API keys
      const keysRes = await fetch('/api/platform/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list-api-keys', tenantId: 'demo-tenant' }),
      });
      const keysData = await keysRes.json();
      setApiKeys(keysData.keys || []);

    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSSOSave = async () => {
    try {
      const response = await fetch('/api/platform/sso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure',
          tenantId: 'demo-tenant',
          provider: ssoProvider,
          ...(ssoProvider === 'saml' ? {
            saml: {
              entityId: ssoConfig.entityId,
              ssoUrl: ssoConfig.ssoUrl,
              certificate: ssoConfig.certificate,
              signatureAlgorithm: 'sha256',
              nameIdFormat: 'email',
            },
          } : {
            oidc: {
              clientId: ssoConfig.clientId,
              clientSecret: ssoConfig.clientSecret,
              issuer: ssoConfig.issuer,
            },
          }),
        }),
      });
      const data = await response.json();
      
      if (data.success) {
        alert('SSO configured successfully! Please test before enabling.');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('SSO save error:', error);
      alert('Failed to save SSO configuration');
    }
  };

  const handleUpgrade = async (plan: string) => {
    try {
      const response = await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-checkout',
          tenantId: 'demo-tenant',
          plan,
          billingCycle,
          email: 'admin@example.com',
          tenantName: 'Demo Organization',
        }),
      });
      const data = await response.json();
      
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else if (data.manualUpgrade) {
        alert(`Please contact ${data.contactEmail} to upgrade to ${plan}`);
      }
    } catch (error) {
      console.error('Upgrade error:', error);
    }
  };

  const handleDataResidencySave = async () => {
    try {
      const response = await fetch('/api/platform/data-residency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure',
          tenantId: 'demo-tenant',
          primaryRegion: selectedRegion,
          complianceRequirements: complianceFlags,
          encryption: 'platform',
        }),
      });
      const data = await response.json();
      
      if (data.success) {
        alert('Data residency configured successfully!');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Data residency error:', error);
    }
  };

  const handleCreateApiKey = async () => {
    if (!newKeyName) {
      alert('Please enter a key name');
      return;
    }

    try {
      const response = await fetch('/api/platform/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-api-key',
          tenantId: 'demo-tenant',
          name: newKeyName,
          scopes: newKeyScopes.length > 0 ? newKeyScopes : ['*'],
          userId: 'admin',
        }),
      });
      const data = await response.json();
      
      if (data.key) {
        alert(`API Key created!\n\nKey: ${data.key}\n\nSave this key - it won't be shown again!`);
        setNewKeyName('');
        setNewKeyScopes([]);
        fetchData();
      }
    } catch (error) {
      console.error('API key creation error:', error);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Revoke this API key? Applications using it will stop working.')) {
      return;
    }

    try {
      await fetch('/api/platform/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke-api-key', keyId }),
      });
      fetchData();
    } catch (error) {
      console.error('Revoke error:', error);
    }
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
          <Link href="/portal" className="text-sm text-blue-600 hover:text-blue-700 mb-2 inline-block">
            ← Back to Portal
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Enterprise Settings
          </h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            Configure SSO, billing, data residency, and API access
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'sso', label: 'Single Sign-On', icon: '🔐' },
              { id: 'billing', label: 'Stripe Billing (ATS + HRMS)', icon: '💳' },
              { id: 'residency', label: 'Data Residency', icon: '🌍' },
              { id: 'api', label: 'API Gateway', icon: '🔑' },
              { id: 'audit', label: 'Audit Logs', icon: '📋' },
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

        {/* SSO Tab */}
        {activeTab === 'sso' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">SAML/OIDC Federation</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Connect your corporate identity provider (Okta, Azure AD, Google Workspace, etc.)
            </p>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Provider Type</label>
                <select
                  value={ssoProvider}
                  onChange={(e) => setSsoProvider(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select provider...</option>
                  <option value="saml">SAML 2.0</option>
                  <option value="oidc">OpenID Connect (OIDC)</option>
                  <option value="google">Google Workspace</option>
                  <option value="microsoft">Microsoft Azure AD</option>
                  <option value="okta">Okta</option>
                </select>
              </div>

              {ssoProvider === 'saml' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2">IdP Entity ID</label>
                    <input
                      type="text"
                      value={ssoConfig.entityId || ''}
                      onChange={(e) => setSsoConfig({ ...ssoConfig, entityId: e.target.value })}
                      placeholder="https://your-idp.com/entity"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                               bg-white dark:bg-gray-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">SSO URL</label>
                    <input
                      type="text"
                      value={ssoConfig.ssoUrl || ''}
                      onChange={(e) => setSsoConfig({ ...ssoConfig, ssoUrl: e.target.value })}
                      placeholder="https://your-idp.com/sso"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                               bg-white dark:bg-gray-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">X.509 Certificate</label>
                    <textarea
                      value={ssoConfig.certificate || ''}
                      onChange={(e) => setSsoConfig({ ...ssoConfig, certificate: e.target.value })}
                      placeholder="-----BEGIN CERTIFICATE-----..."
                      rows={4}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                               bg-white dark:bg-gray-700 font-mono text-sm"
                    />
                  </div>
                </>
              )}

              {(ssoProvider === 'oidc' || ssoProvider === 'google' || ssoProvider === 'microsoft' || ssoProvider === 'okta') && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2">Client ID</label>
                    <input
                      type="text"
                      value={ssoConfig.clientId || ''}
                      onChange={(e) => setSsoConfig({ ...ssoConfig, clientId: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                               bg-white dark:bg-gray-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Client Secret</label>
                    <input
                      type="password"
                      value={ssoConfig.clientSecret || ''}
                      onChange={(e) => setSsoConfig({ ...ssoConfig, clientSecret: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                               bg-white dark:bg-gray-700"
                    />
                  </div>
                  {ssoProvider === 'oidc' && (
                    <div>
                      <label className="block text-sm font-medium mb-2">Issuer URL</label>
                      <input
                        type="text"
                        value={ssoConfig.issuer || ''}
                        onChange={(e) => setSsoConfig({ ...ssoConfig, issuer: e.target.value })}
                        placeholder="https://your-idp.com"
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                                 bg-white dark:bg-gray-700"
                      />
                    </div>
                  )}
                </>
              )}

              {ssoProvider && (
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={handleSSOSave}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Save Configuration
                  </button>
                  <button
                    className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Test Connection
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Billing Tab */}
        {activeTab === 'billing' && (
          <div>
            <div className="mb-6 flex items-center justify-center gap-4">
              <span className={billingCycle === 'monthly' ? 'font-medium' : 'text-gray-500'}>Monthly</span>
              <button
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
                className="relative w-14 h-7 bg-gray-200 dark:bg-gray-700 rounded-full"
              >
                <div className={`absolute w-5 h-5 bg-blue-600 rounded-full top-1 transition-all
                  ${billingCycle === 'yearly' ? 'left-8' : 'left-1'}`} />
              </button>
              <span className={billingCycle === 'yearly' ? 'font-medium' : 'text-gray-500'}>
                Yearly <span className="text-green-500 text-sm">(2 months free)</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {plans.map(plan => (
                <div
                  key={plan.plan}
                  className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border-2
                    ${currentPlan === plan.plan ? 'border-blue-500' : 'border-transparent'}`}
                >
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{plan.description}</p>
                  
                  <div className="mb-4">
                    <span className="text-3xl font-bold">
                      {(billingCycle === 'yearly' ? plan.yearlyPrice / 12 : plan.monthlyPrice).toLocaleString()}
                    </span>
                    <span className="text-gray-500"> {plan.currency}/mo</span>
                  </div>

                  <ul className="space-y-2 mb-6 text-sm">
                    {plan.features.platform.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="text-green-500">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {currentPlan === plan.plan ? (
                    <button
                      disabled
                      className="w-full py-2 bg-gray-100 dark:bg-gray-700 text-gray-500 rounded-lg"
                    >
                      Current Plan
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpgrade(plan.plan)}
                      className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      {plan.monthlyPrice === 0 ? 'Downgrade' : 'Upgrade'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Data Residency Tab */}
        {activeTab === 'residency' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Data Residency Configuration</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Choose where your data is stored for compliance with regional regulations
            </p>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Primary Region</label>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {regions.filter(r => r.available).map(region => (
                    <button
                      key={region.id}
                      onClick={() => setSelectedRegion(region.id)}
                      className={`p-4 rounded-lg border-2 text-left transition-all
                        ${selectedRegion === region.id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                        }`}
                    >
                      <div className="font-medium">{region.name}</div>
                      <div className="text-sm text-gray-500">{region.location}</div>
                      <div className="mt-2 flex gap-2 flex-wrap">
                        {region.gdprCompliant && (
                          <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded">GDPR</span>
                        )}
                        {region.hipaaCompliant && (
                          <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">HIPAA</span>
                        )}
                        {region.soc2Compliant && (
                          <span className="px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded">SOC2</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Compliance Requirements</label>
                <div className="flex gap-4">
                  {[
                    { id: 'gdpr', label: 'GDPR (EU)' },
                    { id: 'hipaa', label: 'HIPAA (Healthcare)' },
                    { id: 'soc2', label: 'SOC 2' },
                  ].map(flag => (
                    <label key={flag.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={(complianceFlags as any)[flag.id]}
                        onChange={(e) => setComplianceFlags({
                          ...complianceFlags,
                          [flag.id]: e.target.checked,
                        })}
                        className="rounded border-gray-300"
                      />
                      {flag.label}
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={handleDataResidencySave}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Configuration
              </button>
            </div>
          </div>
        )}

        {/* API Gateway Tab */}
        {activeTab === 'api' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">Create API Key</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Key Name</label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="e.g., Production Integration"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                             bg-white dark:bg-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Scopes</label>
                  <select
                    multiple
                    value={newKeyScopes}
                    onChange={(e) => setNewKeyScopes(Array.from(e.target.selectedOptions, o => o.value))}
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                             bg-white dark:bg-gray-700"
                  >
                    <option value="*">All Access</option>
                    <option value="jobs:read">Jobs (Read)</option>
                    <option value="jobs:write">Jobs (Write)</option>
                    <option value="candidates:read">Candidates (Read)</option>
                    <option value="candidates:write">Candidates (Write)</option>
                    <option value="employees:read">Employees (Read)</option>
                    <option value="employees:write">Employees (Write)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleCreateApiKey}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Generate API Key
              </button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">Active API Keys</h2>
              
              {apiKeys.length === 0 ? (
                <p className="text-gray-500">No API keys created yet</p>
              ) : (
                <div className="space-y-4">
                  {apiKeys.map(key => (
                    <div
                      key={key.id}
                      className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <div>
                        <div className="font-medium">{key.name}</div>
                        <div className="text-sm text-gray-500">
                          {key.prefix}... • Created {new Date(key.createdAt).toLocaleDateString()}
                        </div>
                        <div className="flex gap-2 mt-1">
                          {key.scopes.map((scope: string) => (
                            <span key={scope} className="px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 rounded">
                              {scope}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRevokeKey(key.id)}
                        className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4">API Documentation</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Access our comprehensive API documentation to integrate with your systems.
              </p>
              <a
                href="/api/platform/gateway?action=docs"
                target="_blank"
                className="inline-flex items-center gap-2 px-6 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200"
              >
                View API Documentation →
              </a>
            </div>
          </div>
        )}

        {/* Audit Logs Tab */}
        {activeTab === 'audit' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Audit Logs</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Comprehensive audit trail for compliance and security monitoring
            </p>

            <div className="flex gap-4 mb-6">
              <a
                href="/api/platform/audit?action=query&tenantId=demo-tenant&limit=100"
                target="_blank"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                View Recent Logs
              </a>
              <a
                href="/api/platform/audit?action=export&format=csv&tenantId=demo-tenant"
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Export CSV
              </a>
              <a
                href="/api/platform/audit?action=stats&tenantId=demo-tenant"
                target="_blank"
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                View Statistics
              </a>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="font-medium mb-2">What's Logged</h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600 dark:text-gray-400">
                <li>✓ Authentication events (login, logout, password changes)</li>
                <li>✓ User management (create, update, delete, role changes)</li>
                <li>✓ Data access and modifications</li>
                <li>✓ Billing and subscription changes</li>
                <li>✓ Admin actions (tenant management)</li>
                <li>✓ Security events (rate limits, permission denied)</li>
                <li>✓ Integration events (webhooks, syncs)</li>
                <li>✓ System events (errors, maintenance)</li>
              </ul>
            </div>

            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Compliance Information</h3>
              <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                <li>• Audit logs are retained for up to 7 years for critical security events</li>
                <li>• GDPR-relevant actions are flagged and can be exported for data subject requests</li>
                <li>• All logs are encrypted at rest and in transit</li>
                <li>• Logs can be forwarded to external SIEM systems via API</li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
