'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Integration {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  website: string;
  authType: string;
  capabilities: string[];
  webhookSupport: boolean;
  bidirectionalSync: boolean;
  status: 'available' | 'connected' | 'error' | 'coming_soon';
  connected?: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  job_board: 'Job Boards',
  calendar: 'Calendar',
  communication: 'Communication',
  background_check: 'Background Checks',
  assessment: 'Assessments',
  payroll: 'Payroll',
  accounting: 'Accounting',
  storage: 'Storage',
  analytics: 'Analytics & Automation',
};

const CATEGORY_ICONS: Record<string, string> = {
  job_board: '💼',
  calendar: '📅',
  communication: '💬',
  background_check: '🔍',
  assessment: '📝',
  payroll: '💰',
  accounting: '📊',
  storage: '📁',
  analytics: '📈',
};

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    try {
      // Get tenant ID from session (simplified for demo)
      const tenantId = 'demo-tenant';
      const response = await fetch(`/api/platform/integrations?tenantId=${tenantId}`);
      const data = await response.json();
      setIntegrations(data.integrations || []);
    } catch (error) {
      console.error('Failed to fetch integrations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (integration: Integration) => {
    setConnecting(integration.id);
    
    try {
      if (integration.authType === 'oauth2') {
        // Start OAuth flow
        const response = await fetch('/api/platform/integrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'connect-oauth',
            tenantId: 'demo-tenant',
            integrationId: integration.id,
          }),
        });
        const data = await response.json();
        
        if (data.redirectUrl) {
          window.location.href = data.redirectUrl;
        }
      } else if (integration.authType === 'api_key') {
        // Show API key input modal (simplified - show prompt)
        const apiKey = prompt(`Enter your ${integration.name} API Key:`);
        if (apiKey) {
          const response = await fetch('/api/platform/integrations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'connect-api-key',
              tenantId: 'demo-tenant',
              integrationId: integration.id,
              apiKey,
            }),
          });
          const data = await response.json();
          
          if (data.success) {
            alert(`${integration.name} connected successfully!`);
            fetchIntegrations();
          } else {
            alert(`Failed to connect: ${data.error}`);
          }
        }
      }
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to connect. Please try again.');
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnect = async (integration: Integration) => {
    if (!confirm(`Disconnect ${integration.name}? This will stop syncing data.`)) {
      return;
    }

    try {
      const response = await fetch('/api/platform/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'disconnect',
          tenantId: 'demo-tenant',
          integrationId: integration.id,
        }),
      });
      const data = await response.json();
      
      if (data.success) {
        fetchIntegrations();
      }
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  // Filter integrations
  const filteredIntegrations = integrations.filter(i => {
    if (selectedCategory && i.category !== selectedCategory) return false;
    if (searchQuery && !i.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Group by category
  const groupedIntegrations = filteredIntegrations.reduce((acc, integration) => {
    const category = integration.category;
    if (!acc[category]) acc[category] = [];
    acc[category].push(integration);
    return acc;
  }, {} as Record<string, Integration[]>);

  const categories = Object.keys(CATEGORY_LABELS);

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
                Integrations Marketplace
              </h1>
              <p className="mt-1 text-gray-600 dark:text-gray-400">
                Connect your favorite tools in just a few clicks
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                {integrations.filter(i => i.connected).length} connected
              </span>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="mt-6 flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search integrations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors
                  ${!selectedCategory 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                  }`}
              >
                All
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors
                    ${selectedCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                    }`}
                >
                  {CATEGORY_ICONS[cat]} {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {Object.entries(groupedIntegrations).map(([category, categoryIntegrations]) => (
          <div key={category} className="mb-12">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <span>{CATEGORY_ICONS[category]}</span>
              {CATEGORY_LABELS[category]}
              <span className="text-sm font-normal text-gray-500">
                ({categoryIntegrations.length})
              </span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryIntegrations.map(integration => (
                <div
                  key={integration.id}
                  className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border 
                    ${integration.connected 
                      ? 'border-green-500 dark:border-green-400' 
                      : 'border-gray-200 dark:border-gray-700'
                    }
                    hover:shadow-md transition-shadow`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-2xl">
                          {integration.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {integration.name}
                          </h3>
                          {integration.connected && (
                            <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-green-500"></span>
                              Connected
                            </span>
                          )}
                          {integration.status === 'coming_soon' && (
                            <span className="text-xs text-amber-600 dark:text-amber-400">
                              Coming Soon
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                      {integration.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {integration.capabilities.slice(0, 3).map(cap => (
                        <span
                          key={cap}
                          className="px-2 py-1 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
                        >
                          {cap.replace(/_/g, ' ')}
                        </span>
                      ))}
                      {integration.capabilities.length > 3 && (
                        <span className="px-2 py-1 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                          +{integration.capabilities.length - 3} more
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        {integration.webhookSupport && (
                          <span title="Webhook support">🔗 Webhooks</span>
                        )}
                        {integration.bidirectionalSync && (
                          <span title="Two-way sync">↔️ 2-way sync</span>
                        )}
                      </div>
                      
                      {integration.status !== 'coming_soon' && (
                        integration.connected ? (
                          <button
                            onClick={() => handleDisconnect(integration)}
                            className="px-4 py-2 text-sm rounded-lg border border-red-300 text-red-600 
                                     hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          >
                            Disconnect
                          </button>
                        ) : (
                          <button
                            onClick={() => handleConnect(integration)}
                            disabled={connecting === integration.id}
                            className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white 
                                     hover:bg-blue-700 transition-colors disabled:opacity-50"
                          >
                            {connecting === integration.id ? 'Connecting...' : 'Connect'}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {filteredIntegrations.length === 0 && (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">🔌</div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              No integrations found
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Try adjusting your search or filter
            </p>
          </div>
        )}

        {/* Custom Integration Request */}
        <div className="mt-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-8 text-white">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-bold">Need a custom integration?</h3>
              <p className="mt-2 text-blue-100">
                We can build custom integrations for enterprise customers. Connect any tool via our API or Zapier.
              </p>
            </div>
            <div className="flex gap-4">
              <a
                href="/api/platform/gateway?action=docs"
                target="_blank"
                className="px-6 py-3 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors"
              >
                View API Docs
              </a>
              <a
                href="mailto:integrations@devlumiq.com"
                className="px-6 py-3 border-2 border-white rounded-lg font-medium hover:bg-white/10 transition-colors"
              >
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
