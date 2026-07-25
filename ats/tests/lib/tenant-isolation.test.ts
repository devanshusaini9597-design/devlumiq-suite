import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/prisma';
import {
  requireOrgId,
  assertJobInOrg,
  assertCandidateInOrg,
} from '@/lib/tenant-guards';

describe('tenant-guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('requireOrgId', () => {
    it('rejects missing organization id', () => {
      const result = requireOrgId(null);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(403);
      }
    });

    it('accepts a valid organization id', () => {
      const result = requireOrgId('org-1');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.orgId).toBe('org-1');
      }
    });
  });

  describe('assertJobInOrg', () => {
    it('rejects cross-org job access', async () => {
      vi.mocked(prisma.job.findUnique).mockResolvedValue({
        id: 'job-1',
        companyId: 'org-other',
      } as any);

      const result = await assertJobInOrg('job-1', 'org-mine');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(404);
      }
    });

    it('allows same-org job access', async () => {
      vi.mocked(prisma.job.findUnique).mockResolvedValue({
        id: 'job-1',
        companyId: 'org-mine',
      } as any);

      const result = await assertJobInOrg('job-1', 'org-mine');
      expect(result.ok).toBe(true);
    });

    it('rejects when org id is missing', async () => {
      const result = await assertJobInOrg('job-1', null);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(403);
      }
    });
  });

  describe('assertCandidateInOrg', () => {
    it('rejects cross-org candidate access', async () => {
      vi.mocked(prisma.candidate.findUnique).mockResolvedValue({
        id: 'cand-1',
        organizationId: 'org-other',
      } as any);

      const result = await assertCandidateInOrg('cand-1', 'org-mine');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(404);
      }
    });

    it('allows same-org candidate access', async () => {
      vi.mocked(prisma.candidate.findUnique).mockResolvedValue({
        id: 'cand-1',
        organizationId: 'org-mine',
      } as any);

      const result = await assertCandidateInOrg('cand-1', 'org-mine');
      expect(result.ok).toBe(true);
    });
  });
});
