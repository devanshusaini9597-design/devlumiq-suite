/**
 * useTenantModules
 *
 * Fetches the module enable/disable state for the current tenant from the
 * Super Admin API and exposes a helper to check whether a module is enabled.
 *
 * Usage:
 *   const { isEnabled, loading } = useTenantModules(tenantId);
 *   if (!isEnabled('PREMIUM_AI')) return <UpgradePrompt />;
 *
 * Opt-out default: if the API hasn't returned yet (loading) or the module
 * doesn't have an explicit DB row, `isEnabled` returns true so the UI
 * doesn't flash-hide features on first load.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';

export type AtsModule =
  | 'PREMIUM_AI'
  | 'BACKGROUND_CHECKS'
  | 'ESIGNATURE'
  | 'ASSESSMENTS'
  | 'REFERRALS'
  | 'ANALYTICS'
  | 'JOB_BOARDS'
  | 'WHATSAPP';

interface ModuleState {
  module: string;
  enabled: boolean;
}

interface UseTenantModulesResult {
  modules: ModuleState[];
  loading: boolean;
  error: string | null;
  isEnabled: (module: AtsModule) => boolean;
  refetch: () => void;
}

export function useTenantModules(companyId: string | null | undefined): UseTenantModulesResult {
  const [modules, setModules] = useState<ModuleState[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchModules = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/super-admin/tenants/${companyId}/modules`);
      if (!res.ok) throw new Error('Failed to load modules');
      const data = await res.json();
      setModules(data.modules ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  const isEnabled = useCallback(
    (mod: AtsModule): boolean => {
      // Opt-out default: true if loading or no explicit row
      if (loading || modules.length === 0) return true;
      const row = modules.find((m) => m.module === mod);
      return row?.enabled ?? true;
    },
    [modules, loading],
  );

  return { modules, loading, error, isEnabled, refetch: fetchModules };
}
