import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { isStripeConfigured, listInvoices } from '@/lib/stripe';

/**
 * GET /api/billing/invoices
 * Returns Stripe invoices/receipts for the current tenant (admin view).
 */
export async function GET(req: Request) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER']);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!isStripeConfigured()) {
    return NextResponse.json({ invoices: [], stripeConfigured: false });
  }

  const sub = await prisma.hRMSSubscription.findUnique({
    where: { companyId: auth.companyId },
    select: { stripeCustomerId: true },
  });

  if (!sub?.stripeCustomerId) {
    return NextResponse.json({ invoices: [], stripeConfigured: true });
  }

  const raw = await listInvoices(sub.stripeCustomerId);
  const invoices = raw.map((inv: any) => ({
    id: inv.id,
    number: inv.number,
    status: inv.status,
    amountDue: inv.amount_due,
    amountPaid: inv.amount_paid,
    currency: (inv.currency ?? 'mkd').toUpperCase(),
    created: inv.created ? new Date(inv.created * 1000).toISOString() : null,
    periodStart: inv.period_start ? new Date(inv.period_start * 1000).toISOString() : null,
    periodEnd: inv.period_end ? new Date(inv.period_end * 1000).toISOString() : null,
    hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
    invoicePdf: inv.invoice_pdf ?? null,
    receiptUrl: inv.charge?.receipt_url ?? null,
  }));

  return NextResponse.json({ invoices, stripeConfigured: true });
}
