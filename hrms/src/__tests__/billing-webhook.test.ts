import { describe, it, expect, vi, beforeEach } from 'vitest';

const companyUpdate = vi.fn().mockResolvedValue({});
const subUpsert = vi.fn().mockResolvedValue({});
const subFindUnique = vi.fn().mockResolvedValue(null);
const subUpdate = vi.fn().mockResolvedValue({});
const clearPastDue = vi.fn().mockResolvedValue(undefined);
const markPastDueWithGrace = vi.fn().mockResolvedValue(undefined);
const syncCompanyPlanLimits = vi.fn().mockResolvedValue(undefined);

vi.mock('@/lib/prisma', () => ({
  prisma: {
    company: { update: (...args: unknown[]) => companyUpdate(...args) },
    hRMSSubscription: {
      upsert: (...args: unknown[]) => subUpsert(...args),
      findUnique: (...args: unknown[]) => subFindUnique(...args),
      update: (...args: unknown[]) => subUpdate(...args),
    },
  },
}));

vi.mock('@/lib/stripe', () => ({
  constructWebhookEvent: vi.fn(),
}));

vi.mock('@/lib/plan-gate', () => ({
  clearPastDue: (...args: unknown[]) => clearPastDue(...args),
  markPastDueWithGrace: (...args: unknown[]) => markPastDueWithGrace(...args),
  syncCompanyPlanLimits: (...args: unknown[]) => syncCompanyPlanLimits(...args),
}));

vi.mock('@/lib/plans', async () => {
  const actual = await vi.importActual<typeof import('@/lib/plans')>('@/lib/plans');
  return actual;
});

import { POST } from '@/app/api/billing/webhook/route';
import { constructWebhookEvent } from '@/lib/stripe';

function makeReq(body = '{}') {
  return new Request('http://localhost/api/billing/webhook', {
    method: 'POST',
    headers: { 'stripe-signature': 't=1,v1=abc' },
    body,
  }) as any;
}

describe('Stripe HRMS billing webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_HRMS_WEBHOOK_SECRET = 'whsec_test';
    process.env.STRIPE_HRMS_PRICE_PRO = 'price_pro_test';
  });

  it('returns 503 when webhook secret is missing', async () => {
    delete process.env.STRIPE_HRMS_WEBHOOK_SECRET;
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const req = new Request('http://localhost/api/billing/webhook', {
      method: 'POST',
      body: '{}',
    }) as any;
    const res = await POST(req);
    expect(res.status).toBe(503);
  });

  it('returns 400 for invalid signature', async () => {
    vi.mocked(constructWebhookEvent).mockResolvedValue(null as any);
    const res = await POST(makeReq());
    expect(res.status).toBe(400);
  });

  it('handles checkout.session.completed and upserts subscription', async () => {
    vi.mocked(constructWebhookEvent).mockResolvedValue({
      type: 'checkout.session.completed',
      data: {
        object: {
          metadata: { orgId: 'co-1' },
          subscription: 'sub_123',
          customer: 'cus_123',
        },
      },
    } as any);

    const res = await POST(makeReq());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.received).toBe(true);

    expect(companyUpdate).toHaveBeenCalledWith({
      where: { id: 'co-1' },
      data: { billingMode: 'SAAS', subscriptionStatus: 'ACTIVE', gracePeriodEndsAt: null },
    });
    expect(subUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { companyId: 'co-1' },
        create: expect.objectContaining({
          companyId: 'co-1',
          stripeSubId: 'sub_123',
          stripeCustomerId: 'cus_123',
          status: 'ACTIVE',
        }),
      }),
    );
    expect(clearPastDue).toHaveBeenCalledWith('co-1');
  });

  it('handles customer.subscription.updated and syncs plan limits', async () => {
    subFindUnique.mockResolvedValue({
      id: 'hs-1',
      companyId: 'co-1',
      plan: 'STARTER',
      seats: 25,
    });

    vi.mocked(constructWebhookEvent).mockResolvedValue({
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_123',
          status: 'active',
          cancel_at_period_end: false,
          current_period_end: 1_700_000_000,
          items: { data: [{ price: { id: 'price_pro_test' } }] },
        },
      },
    } as any);

    const res = await POST(makeReq());
    expect(res.status).toBe(200);
    expect(subUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'hs-1' },
        data: expect.objectContaining({ plan: 'PRO', status: 'ACTIVE' }),
      }),
    );
    expect(syncCompanyPlanLimits).toHaveBeenCalledWith('co-1', 'PRO');
    expect(clearPastDue).toHaveBeenCalledWith('co-1', 'PRO');
  });

  it('handles customer.subscription.deleted and downgrades to FREE', async () => {
    subFindUnique.mockResolvedValue({
      id: 'hs-1',
      companyId: 'co-1',
      plan: 'PRO',
    });

    vi.mocked(constructWebhookEvent).mockResolvedValue({
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_123' } },
    } as any);

    const res = await POST(makeReq());
    expect(res.status).toBe(200);
    expect(subUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'hs-1' },
        data: expect.objectContaining({ plan: 'FREE', status: 'CANCELED', stripeSubId: null }),
      }),
    );
    expect(syncCompanyPlanLimits).toHaveBeenCalledWith('co-1', 'FREE');
    expect(companyUpdate).toHaveBeenCalledWith({
      where: { id: 'co-1' },
      data: { subscriptionStatus: 'CANCELED', gracePeriodEndsAt: null },
    });
  });

  it('handles invoice.payment_failed with past-due grace', async () => {
    subFindUnique.mockResolvedValue({ id: 'hs-1', companyId: 'co-1', plan: 'PRO' });

    vi.mocked(constructWebhookEvent).mockResolvedValue({
      type: 'invoice.payment_failed',
      data: { object: { customer: 'cus_123' } },
    } as any);

    const res = await POST(makeReq());
    expect(res.status).toBe(200);
    expect(subFindUnique).toHaveBeenCalledWith({ where: { stripeCustomerId: 'cus_123' } });
    expect(markPastDueWithGrace).toHaveBeenCalledWith('co-1');
  });

  it('handles invoice.paid and clears past due', async () => {
    subFindUnique.mockResolvedValue({ id: 'hs-1', companyId: 'co-1', plan: 'PRO' });

    vi.mocked(constructWebhookEvent).mockResolvedValue({
      type: 'invoice.paid',
      data: { object: { customer: 'cus_123' } },
    } as any);

    const res = await POST(makeReq());
    expect(res.status).toBe(200);
    expect(clearPastDue).toHaveBeenCalledWith('co-1', 'PRO');
  });

  it('is idempotent for unknown event types (ack 200)', async () => {
    vi.mocked(constructWebhookEvent).mockResolvedValue({
      type: 'ping',
      data: { object: {} },
    } as any);

    const res = await POST(makeReq());
    expect(res.status).toBe(200);
    expect(subUpsert).not.toHaveBeenCalled();
    expect(subUpdate).not.toHaveBeenCalled();
  });
});
