import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ALL_MODULES } from '@/lib/modules';
import { prisma } from '@/lib/prisma';
import { isModuleEnabled, assertModuleEnabled } from '@/lib/tenant-modules';

describe('ATS modules', () => {
  beforeEach(() => {
    vi.mocked(prisma.tenantModule.findUnique).mockReset();
  });

  it('lists a unique set of operator-toggleable modules', () => {
    expect(ALL_MODULES.length).toBeGreaterThanOrEqual(8);
    expect(new Set(ALL_MODULES).size).toBe(ALL_MODULES.length);
  });

  it.each([...ALL_MODULES])('blocks %s when the operator disabled it', async (mod) => {
    vi.mocked(prisma.tenantModule.findUnique).mockResolvedValue({ enabled: false } as never);
    await expect(isModuleEnabled('org-1', mod)).resolves.toBe(false);
    const gate = await assertModuleEnabled('org-1', mod);
    expect(gate).not.toBeNull();
    expect(gate!.status).toBe(403);
    const body = await gate!.json();
    expect(body.code).toBe('MODULE_DISABLED');
    expect(body.module).toBe(mod);
  });

  it('treats a missing TenantModule row as enabled (opt-out)', async () => {
    vi.mocked(prisma.tenantModule.findUnique).mockResolvedValue(null);
    await expect(isModuleEnabled('org-1', 'PREMIUM_AI')).resolves.toBe(true);
    const gate = await assertModuleEnabled('org-1', 'PREMIUM_AI');
    expect(gate).toBeNull();
  });

  it('blocks a module the operator disabled', async () => {
    vi.mocked(prisma.tenantModule.findUnique).mockResolvedValue({ enabled: false } as never);
    await expect(isModuleEnabled('org-1', 'WHATSAPP')).resolves.toBe(false);
    const gate = await assertModuleEnabled('org-1', 'WHATSAPP');
    expect(gate).not.toBeNull();
    expect(gate!.status).toBe(403);
    const body = await gate!.json();
    expect(body.code).toBe('MODULE_DISABLED');
    expect(body.module).toBe('WHATSAPP');
  });

  it('allows a module explicitly enabled', async () => {
    vi.mocked(prisma.tenantModule.findUnique).mockResolvedValue({ enabled: true } as never);
    await expect(isModuleEnabled('org-1', 'ASSESSMENTS')).resolves.toBe(true);
    await expect(assertModuleEnabled('org-1', 'ASSESSMENTS')).resolves.toBeNull();
  });
});
