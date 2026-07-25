import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    payrollRun: { findFirst: vi.fn() },
    compensationReview: { findFirst: vi.fn() },
    performanceReview: { findFirst: vi.fn() },
    employee: { findFirst: vi.fn() },
  },
}));

vi.mock('next/server', () => ({
  NextResponse: {
    json: (data: unknown, init?: ResponseInit) =>
      new Response(JSON.stringify(data), {
        ...init,
        headers: { 'Content-Type': 'application/json', ...init?.headers },
      }),
  },
}));

import { prisma } from '@/lib/prisma';
import {
  requireCompanyId,
  assertPayrollRunInCompany,
  assertCompensationReviewInCompany,
  assertPerformanceReviewInCompany,
  assertEmployeeInCompany,
} from '@/lib/tenant-guards';

describe('HRMS tenant-guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('requireCompanyId', () => {
    it('rejects missing company id', () => {
      const result = requireCompanyId(null);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(403);
      }
    });

    it('accepts a valid company id', () => {
      const result = requireCompanyId('co-1');
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.companyId).toBe('co-1');
      }
    });
  });

  describe('assertPayrollRunInCompany', () => {
    it('rejects cross-tenant payroll run access', async () => {
      vi.mocked(prisma.payrollRun.findFirst).mockResolvedValue(null);

      const result = await assertPayrollRunInCompany('run-1', 'co-mine');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(404);
      }
      expect(prisma.payrollRun.findFirst).toHaveBeenCalledWith({
        where: { id: 'run-1', companyId: 'co-mine' },
        select: { id: true },
      });
    });

    it('allows same-tenant payroll run access', async () => {
      vi.mocked(prisma.payrollRun.findFirst).mockResolvedValue({ id: 'run-1' } as any);

      const result = await assertPayrollRunInCompany('run-1', 'co-mine');
      expect(result.ok).toBe(true);
    });

    it('rejects when company id is missing', async () => {
      const result = await assertPayrollRunInCompany('run-1', null);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(403);
      }
      expect(prisma.payrollRun.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('assertCompensationReviewInCompany', () => {
    it('rejects cross-tenant compensation access', async () => {
      vi.mocked(prisma.compensationReview.findFirst).mockResolvedValue(null);

      const result = await assertCompensationReviewInCompany('rev-1', 'co-mine');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(404);
      }
    });

    it('allows same-tenant compensation access', async () => {
      vi.mocked(prisma.compensationReview.findFirst).mockResolvedValue({
        id: 'rev-1',
      } as any);

      const result = await assertCompensationReviewInCompany('rev-1', 'co-mine');
      expect(result.ok).toBe(true);
      expect(prisma.compensationReview.findFirst).toHaveBeenCalledWith({
        where: { id: 'rev-1', companyId: 'co-mine' },
        select: { id: true },
      });
    });
  });

  describe('assertPerformanceReviewInCompany', () => {
    it('rejects cross-tenant performance review access', async () => {
      vi.mocked(prisma.performanceReview.findFirst).mockResolvedValue(null);

      const result = await assertPerformanceReviewInCompany('perf-1', 'co-mine');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(404);
      }
    });

    it('allows same-tenant performance review access', async () => {
      vi.mocked(prisma.performanceReview.findFirst).mockResolvedValue({
        id: 'perf-1',
      } as any);

      const result = await assertPerformanceReviewInCompany('perf-1', 'co-mine');
      expect(result.ok).toBe(true);
    });
  });

  describe('assertEmployeeInCompany', () => {
    it('rejects cross-tenant employee access', async () => {
      vi.mocked(prisma.employee.findFirst).mockResolvedValue(null);

      const result = await assertEmployeeInCompany('emp-1', 'co-mine');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(404);
      }
    });

    it('allows same-tenant employee access', async () => {
      vi.mocked(prisma.employee.findFirst).mockResolvedValue({ id: 'emp-1' } as any);

      const result = await assertEmployeeInCompany('emp-1', 'co-mine');
      expect(result.ok).toBe(true);
    });
  });
});
