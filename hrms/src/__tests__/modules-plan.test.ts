import { describe, it, expect } from 'vitest';
import {
  API_FEATURE_MAP,
  MODULE_FEATURE_MAP,
  PLANS,
  TOGGLEABLE_MODULES,
  featureForPath,
  minimumPlanForFeature,
  normalizePlan,
  parseDisabledModules,
  planHasFeature,
} from '../lib/plans';
import { decidePlanFeatureAccess } from '../lib/plan-gate';

describe('HRMS plan modules', () => {
  it('normalizes unknown plans to FREE', () => {
    expect(normalizePlan('nope')).toBe('FREE');
    expect(normalizePlan('pro')).toBe('PRO');
  });

  it('FREE has core only; ENTERPRISE includes sso', () => {
    expect(planHasFeature('FREE', 'core')).toBe(true);
    expect(planHasFeature('FREE', 'payroll')).toBe(false);
    expect(planHasFeature('STARTER', 'training')).toBe(true);
    expect(planHasFeature('STARTER', 'payroll')).toBe(false);
    expect(planHasFeature('PRO', 'payroll')).toBe(true);
    expect(planHasFeature('PRO', 'sso')).toBe(false);
    expect(planHasFeature('ENTERPRISE', 'sso')).toBe(true);
  });

  it('maps page and API prefixes to the same features', () => {
    expect(featureForPath('/hrms/payroll/runs', MODULE_FEATURE_MAP)).toBe('payroll');
    expect(featureForPath('/api/hrms/payroll', API_FEATURE_MAP)).toBe('payroll');
    expect(featureForPath('/api/hrms/tax/investments', API_FEATURE_MAP)).toBe('payroll');
    expect(featureForPath('/api/hrms/jobs/abc', API_FEATURE_MAP)).toBe('recruitment');
    expect(featureForPath('/hrms/employees', MODULE_FEATURE_MAP)).toBeNull();
    expect(featureForPath('/api/hrms/employees', API_FEATURE_MAP)).toBeNull();
  });

  it('every toggleable module is on some plan and has an API prefix (except sso)', () => {
    const apiFeatures = new Set(Object.values(API_FEATURE_MAP));
    for (const feature of TOGGLEABLE_MODULES) {
      expect(minimumPlanForFeature(feature)).not.toBeUndefined();
      expect(PLANS[minimumPlanForFeature(feature)].features).toContain(feature);
      if (feature !== 'sso') {
        expect(apiFeatures.has(feature)).toBe(true);
      }
    }
  });

  it('parses operator kill-switch JSON and ignores junk', () => {
    expect(parseDisabledModules(null)).toEqual([]);
    expect(parseDisabledModules('not-json')).toEqual([]);
    expect(parseDisabledModules('{"payroll":true}')).toEqual([]);
    expect(parseDisabledModules('["payroll","not_a_module"]')).toEqual(['payroll']);
  });
});

describe('decidePlanFeatureAccess', () => {
  const saasPro = {
    plan: 'PRO' as const,
    billingMode: 'SAAS' as const,
    entitlementsUnlocked: false,
    accessLocked: false,
    disabledModules: [] as import('../lib/plans').PlanFeature[],
  };

  it('operator kill-switch wins over SELF_HOSTED', () => {
    expect(
      decidePlanFeatureAccess('payroll', {
        plan: 'ENTERPRISE',
        entitlementsUnlocked: true,
        accessLocked: false,
        disabledModules: ['payroll'],
      }),
    ).toBe('MODULE_DISABLED');
  });

  it('never kill-switches core HR', () => {
    expect(
      decidePlanFeatureAccess('core', {
        plan: 'FREE',
        entitlementsUnlocked: false,
        accessLocked: false,
        disabledModules: ['core' as never],
      }),
    ).toBe('ok');
  });

  it('SELF_HOSTED skips plan and dunning gates', () => {
    expect(
      decidePlanFeatureAccess('payroll', {
        plan: 'FREE',
        entitlementsUnlocked: true,
        accessLocked: true,
        disabledModules: [],
      }),
    ).toBe('ok');
  });

  it('every toggleable module is blocked by kill-switch even on SELF_HOSTED', () => {
    for (const feature of TOGGLEABLE_MODULES) {
      expect(
        decidePlanFeatureAccess(feature, {
          plan: 'ENTERPRISE',
          entitlementsUnlocked: true,
          accessLocked: false,
          disabledModules: [feature],
        }),
      ).toBe('MODULE_DISABLED');
      expect(
        decidePlanFeatureAccess(feature, {
          plan: 'FREE',
          billingMode: 'SAAS',
          entitlementsUnlocked: false,
          accessLocked: false,
          disabledModules: [],
        }),
      ).toBe(feature === 'core' ? 'ok' : 'PLAN_UPGRADE_REQUIRED');
    }
  });

  it('SAAS PRO can use payroll when not disabled', () => {
    expect(decidePlanFeatureAccess('payroll', saasPro)).toBe('ok');
  });

  it('locks SAAS after PAST_DUE grace', () => {
    expect(
      decidePlanFeatureAccess('payroll', {
        ...saasPro,
        accessLocked: true,
      }),
    ).toBe('SUBSCRIPTION_LOCKED');
  });
});
