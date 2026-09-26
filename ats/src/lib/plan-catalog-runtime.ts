/**
 * Runtime plan-catalog overrides pushed from Platform Plan CMS.
 * Survives in-process; also persisted to disk so restarts keep limits.
 */
import fs from 'fs';
import path from 'path';

export type CatalogPlanId = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export interface CatalogPlanLimits {
  maxUsers?: number;
  maxJobs?: number;
  maxCandidates?: number;
  maxEmployees?: number;
  storageGb?: number;
  monthlyPrice?: number;
  yearlyPrice?: number;
  name?: string;
}

type CatalogMap = Partial<Record<CatalogPlanId, CatalogPlanLimits>>;

const STORE_PATH = path.join(process.cwd(), '.data', 'plan-catalog.json');

let cache: CatalogMap = {};
let loaded = false;

function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as CatalogMap;
      if (raw && typeof raw === 'object') cache = raw;
    }
  } catch {
    cache = {};
  }
}

export function getCatalogOverrides(): CatalogMap {
  ensureLoaded();
  return cache;
}

export function getCatalogPlan(plan: CatalogPlanId): CatalogPlanLimits | undefined {
  ensureLoaded();
  return cache[plan];
}

export function setCatalogOverrides(plans: CatalogMap): CatalogMap {
  cache = plans || {};
  loaded = true;
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(cache, null, 2) + '\n', 'utf8');
  } catch (err) {
    console.warn('[plan-catalog] persist failed:', err);
  }
  return cache;
}
