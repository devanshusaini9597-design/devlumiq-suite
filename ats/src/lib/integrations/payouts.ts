/**
 * Payroll disbursement / payout rails (India SME + US/EU scaffolds).
 *
 * Configure per-tenant via IntegrationConfig provider:
 *   razorpayx | cashfree | nacha | sepa
 *
 * Live calls require provider credentials in IntegrationConfig.accessToken
 * (and metadata.accountNumber / metadata.keySecret as needed).
 */

import { prisma } from '@/lib/prisma';
import { revealSecret } from '@/lib/org-credentials';

export type PayoutProvider = 'razorpayx' | 'cashfree' | 'nacha' | 'sepa';

export interface PayoutRequest {
  organizationId: string;
  amount: number;
  currency: string;
  beneficiaryName: string;
  accountNumber: string;
  ifscOrRouting: string;
  reference: string;
  purpose?: string;
}

export interface PayoutResult {
  ok: boolean;
  provider: PayoutProvider | string;
  externalId?: string;
  stub?: boolean;
  error?: string;
  fileContent?: string;
}

async function load(organizationId: string, provider: string) {
  return prisma.integrationConfig.findUnique({
    where: { organizationId_provider: { organizationId, provider } },
  });
}

/** RazorpayX payout (India). */
export async function sendRazorpayXPayout(req: PayoutRequest): Promise<PayoutResult> {
  const config = await load(req.organizationId, 'razorpayx');
  const accessToken = revealSecret(config?.accessToken);
  if (!config?.enabled || !accessToken) {
    return { ok: false, provider: 'razorpayx', stub: true, error: 'RazorpayX not configured' };
  }
  const meta = (config.metadata || {}) as { accountNumber?: string; keySecret?: string };
  const auth = Buffer.from(`${accessToken}:${meta.keySecret || ''}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/payouts', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      account_number: meta.accountNumber,
      amount: Math.round(req.amount * 100),
      currency: req.currency || 'INR',
      mode: 'NEFT',
      purpose: req.purpose || 'salary',
      fund_account: {
        account_type: 'bank_account',
        bank_account: {
          name: req.beneficiaryName,
          ifsc: req.ifscOrRouting,
          account_number: req.accountNumber,
        },
      },
      queue_if_low_balance: true,
      reference_id: req.reference,
    }),
  });
  if (!res.ok) {
    return { ok: false, provider: 'razorpayx', error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  const data = (await res.json()) as { id?: string };
  return { ok: true, provider: 'razorpayx', externalId: data.id };
}

/** Cashfree Payouts (India). */
export async function sendCashfreePayout(req: PayoutRequest): Promise<PayoutResult> {
  const config = await load(req.organizationId, 'cashfree');
  const clientSecret = revealSecret(config?.accessToken);
  if (!config?.enabled || !clientSecret) {
    return { ok: false, provider: 'cashfree', stub: true, error: 'Cashfree not configured' };
  }
  const meta = (config.metadata || {}) as { clientId?: string; env?: string; apiVersion?: string };
  const base =
    meta.env === 'prod'
      ? 'https://api.cashfree.com/payout'
      : 'https://sandbox.cashfree.com/payout';
  const res = await fetch(`${base}/v1.2/directTransfer`, {
    method: 'POST',
    headers: {
      'x-client-id': meta.clientId || '',
      'x-client-secret': clientSecret,
      'x-api-version': meta.apiVersion || '2024-01-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      transferId: req.reference,
      transferAmount: req.amount,
      transferCurrency: req.currency || 'INR',
      transferMode: 'banktransfer',
      beneficiaryDetails: {
        beneficiaryName: req.beneficiaryName,
        bankAccountNumber: req.accountNumber,
        bankIfsc: req.ifscOrRouting,
      },
    }),
  });
  if (!res.ok) {
    return { ok: false, provider: 'cashfree', error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  const data = (await res.json()) as { referenceId?: string };
  return { ok: true, provider: 'cashfree', externalId: data.referenceId || req.reference };
}

/** Generate NACHA ACH credit file content (US) — downloadable, not auto-submitted. */
export function generateNachaFile(
  entries: Array<{
    routing: string;
    account: string;
    amountCents: number;
    name: string;
    individualId: string;
  }>,
  companyName: string,
  companyId: string,
): string {
  const lines: string[] = [];
  lines.push(`101 ${companyId.padEnd(10).slice(0, 10)}${companyName.padEnd(23).slice(0, 23)}NACHA`);
  for (const e of entries) {
    const amt = String(e.amountCents).padStart(10, '0');
    lines.push(
      `6${e.routing.slice(0, 9)}${e.account.padEnd(17).slice(0, 17)}${amt}${e.individualId.padEnd(15).slice(0, 15)}${e.name.padEnd(22).slice(0, 22)}`,
    );
  }
  lines.push(`9${String(entries.length).padStart(6, '0')}`);
  return lines.join('\n');
}

/** Generate SEPA XML credit transfer (pain.001) — simplified scaffold. */
export function generateSepaXml(
  entries: Array<{ iban: string; name: string; amount: number; currency: string; remittance: string }>,
  debtorName: string,
  debtorIban: string,
): string {
  const tx = entries
    .map(
      (e, i) => `
    <CdtTrfTxInf>
      <PmtId><EndToEndId>E2E-${i + 1}</EndToEndId></PmtId>
      <Amt><InstdAmt Ccy="${e.currency}">${e.amount.toFixed(2)}</InstdAmt></Amt>
      <Cdtr><Nm>${escapeXml(e.name)}</Nm></Cdtr>
      <CdtrAcct><Id><IBAN>${e.iban}</IBAN></Id></CdtrAcct>
      <RmtInf><Ustrd>${escapeXml(e.remittance)}</Ustrd></RmtInf>
    </CdtTrfTxInf>`,
    )
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pain.001.001.03">
  <CstmrCdtTrfInitn>
    <GrpHdr><MsgId>SEPA-${Date.now()}</MsgId><CreDtTm>${new Date().toISOString()}</CreDtTm>
      <NbOfTxs>${entries.length}</NbOfTxs><InitgPty><Nm>${escapeXml(debtorName)}</Nm></InitgPty>
    </GrpHdr>
    <PmtInf>
      <PmtInfId>PMT-${Date.now()}</PmtInfId><PmtMtd>TRF</PmtMtd>
      <Dbtr><Nm>${escapeXml(debtorName)}</Nm></Dbtr>
      <DbtrAcct><Id><IBAN>${debtorIban}</IBAN></Id></DbtrAcct>
      ${tx}
    </PmtInf>
  </CstmrCdtTrfInitn>
</Document>`;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
