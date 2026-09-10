/**
 * Enterprise payroll disbursement — country-aware rails.
 *
 * Live APIs (BYOK via IntegrationConfig):
 *   IN  → RazorpayX / Cashfree
 * File exports (bank upload):
 *   IN  → NEFT CSV
 *   US  → NACHA ACH
 *   DE / eurozone → SEPA pain.001 XML
 *   GB  → BACS CSV
 *   AE  → WPS SIF
 *   SG / AU / CA / PH / NG / ZA / MK → regional bank CSV
 */
import { prisma } from '@/lib/prisma';
import { revealSecret } from '@/lib/company-credentials';
import type { CountryCode } from '@/lib/payroll-compliance';

export type PayoutProvider =
  | 'razorpayx'
  | 'cashfree'
  | 'nacha'
  | 'sepa'
  | 'neft_csv'
  | 'bacs'
  | 'wps'
  | 'giro'
  | 'aba'
  | 'eft'
  | 'pesonet'
  | 'nip'
  | 'bank_csv'
  | 'manual';

export interface PayoutRequest {
  companyId: string;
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

export interface BankDetails {
  accountNumber?: string;
  ifscCode?: string;
  routing?: string;
  iban?: string;
  bankName?: string;
  sortCode?: string;
  bsb?: string;
  accountName?: string;
}

/** Preferred live → file rails per country (enterprise matrix). */
export const COUNTRY_DISBURSEMENT_RAILS: Record<
  CountryCode,
  { live: PayoutProvider[]; file: PayoutProvider; label: string; currency: string }
> = {
  IN: {
    live: ['razorpayx', 'cashfree'],
    file: 'neft_csv',
    label: 'NEFT / RTGS file',
    currency: 'INR',
  },
  US: { live: [], file: 'nacha', label: 'ACH / Direct Deposit (NACHA)', currency: 'USD' },
  DE: { live: [], file: 'sepa', label: 'SEPA Credit Transfer (XML)', currency: 'EUR' },
  GB: { live: [], file: 'bacs', label: 'BACS Direct Credit', currency: 'GBP' },
  AE: { live: [], file: 'wps', label: 'WPS (Wage Protection System) SIF', currency: 'AED' },
  SG: { live: [], file: 'giro', label: 'GIRO / PayNow batch', currency: 'SGD' },
  AU: { live: [], file: 'aba', label: 'ABA direct entry', currency: 'AUD' },
  CA: { live: [], file: 'eft', label: 'EFT / PAD batch', currency: 'CAD' },
  PH: { live: [], file: 'pesonet', label: 'PESONet / InstaPay batch', currency: 'PHP' },
  NG: { live: [], file: 'nip', label: 'NIBSS / NIP batch', currency: 'NGN' },
  ZA: { live: [], file: 'eft', label: 'EFT batch (PASA)', currency: 'ZAR' },
  MK: { live: [], file: 'bank_csv', label: 'Bank transfer file', currency: 'MKD' },
};

async function load(companyId: string, provider: string) {
  return prisma.integrationConfig.findUnique({
    where: { companyId_provider: { companyId, provider } },
  });
}

function parseBank(raw: string): BankDetails {
  try {
    return JSON.parse(raw || '{}') as BankDetails;
  } catch {
    return {};
  }
}

function csvEscape(v: string | number): string {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function sendRazorpayXPayout(req: PayoutRequest): Promise<PayoutResult> {
  const config = await load(req.companyId, 'razorpayx');
  const accessToken = revealSecret(config?.accessToken);
  if (!config?.enabled || !accessToken) {
    return { ok: false, provider: 'razorpayx', stub: true, error: 'RazorpayX not configured' };
  }
  const meta = (config.metadata || {}) as { accountNumber?: string; keySecret?: string };
  const keySecret = revealSecret(meta.keySecret) || meta.keySecret || '';
  const auth = Buffer.from(`${accessToken}:${keySecret}`).toString('base64');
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

export async function sendCashfreePayout(req: PayoutRequest): Promise<PayoutResult> {
  const config = await load(req.companyId, 'cashfree');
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
  const today = new Date();
  const yy = String(today.getFullYear()).slice(-2);
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  lines.push(
    `1${'01'}${' '}${companyId.replace(/\W/g, '').padEnd(10).slice(0, 10)}${yy}${mm}${dd}${companyName.padEnd(23).slice(0, 23)}NACHA`,
  );
  for (const e of entries) {
    const amt = String(Math.max(0, e.amountCents)).padStart(10, '0');
    const routing = (e.routing || '000000000').replace(/\D/g, '').padStart(9, '0').slice(0, 9);
    lines.push(
      `6${routing}${e.account.padEnd(17).slice(0, 17)}${amt}${e.individualId.padEnd(15).slice(0, 15)}${e.name.padEnd(22).slice(0, 22)}`,
    );
  }
  lines.push(`9${String(entries.length).padStart(6, '0')}`);
  return lines.join('\n');
}

export function generateSepaXml(
  entries: Array<{ iban: string; name: string; amount: number; currency: string; remittance: string }>,
  debtorName: string,
  debtorIban: string,
): string {
  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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

function generateNeftCsv(
  slips: Array<{ name: string; employeeCode: string; netPay: number; bank: BankDetails }>,
  currency: string,
): string {
  const header = [
    'Beneficiary Name',
    'Account Number',
    'IFSC',
    'Amount',
    'Currency',
    'Payment Mode',
    'Narration',
    'Employee Code',
  ].join(',');
  const rows = slips.map((s) =>
    [
      csvEscape(s.name),
      csvEscape(s.bank.accountNumber || ''),
      csvEscape(s.bank.ifscCode || ''),
      csvEscape(s.netPay.toFixed(2)),
      csvEscape(currency),
      'NEFT',
      csvEscape(`Salary ${s.employeeCode}`),
      csvEscape(s.employeeCode),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

function generateBacsCsv(
  slips: Array<{ name: string; employeeCode: string; netPay: number; bank: BankDetails }>,
): string {
  const header = 'Sort Code,Account Number,Amount,Beneficiary Name,Reference,Employee Code';
  const rows = slips.map((s) =>
    [
      csvEscape((s.bank.sortCode || s.bank.routing || '').replace(/\D/g, '')),
      csvEscape(s.bank.accountNumber || ''),
      csvEscape(s.netPay.toFixed(2)),
      csvEscape(s.name),
      csvEscape(`SAL${s.employeeCode}`),
      csvEscape(s.employeeCode),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

/** UAE WPS SIF — simplified employer salary information file. */
function generateWpsSif(
  slips: Array<{ name: string; employeeCode: string; netPay: number; bank: BankDetails }>,
  companyName: string,
  currency: string,
): string {
  const header = 'Employee ID,Employee Name,IBAN / Account,Amount,Currency,Routing / Bank,Company';
  const rows = slips.map((s) =>
    [
      csvEscape(s.employeeCode),
      csvEscape(s.name),
      csvEscape(s.bank.iban || s.bank.accountNumber || ''),
      csvEscape(s.netPay.toFixed(2)),
      csvEscape(currency),
      csvEscape(s.bank.routing || s.bank.bankName || ''),
      csvEscape(companyName),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

function generateGenericBankCsv(
  slips: Array<{ name: string; employeeCode: string; netPay: number; bank: BankDetails }>,
  currency: string,
  modeLabel: string,
): string {
  const header =
    'Employee Code,Beneficiary Name,Account Number,Routing/IFSC/IBAN,Bank Name,Amount,Currency,Payment Type,Narration';
  const rows = slips.map((s) => {
    const route = s.bank.iban || s.bank.ifscCode || s.bank.routing || s.bank.bsb || s.bank.sortCode || '';
    return [
      csvEscape(s.employeeCode),
      csvEscape(s.name),
      csvEscape(s.bank.accountNumber || s.bank.iban || ''),
      csvEscape(route),
      csvEscape(s.bank.bankName || ''),
      csvEscape(s.netPay.toFixed(2)),
      csvEscape(currency),
      csvEscape(modeLabel),
      csvEscape(`Salary ${s.employeeCode}`),
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

function fileExtension(provider: PayoutProvider): string {
  if (provider === 'sepa') return 'xml';
  if (provider === 'nacha') return 'ach';
  if (provider === 'wps') return 'sif';
  return 'csv';
}

export interface DisbursementResult {
  mode: string;
  countryCode: CountryCode;
  currency: string;
  label: string;
  fileName?: string;
  fileContent?: string;
  results: PayoutResult[];
  disbursedCount: number;
  live: boolean;
}

/**
 * Disburse payroll using country-appropriate rails only.
 * Never uses India APIs for a US company (etc.).
 */
export async function disbursePayrollRun(opts: {
  companyId: string;
  companyName: string;
  countryCode: CountryCode;
  currency?: string;
  slips: Array<{
    employeeId: string;
    employeeCode: string;
    name: string;
    netPay: number;
    bankDetails: string;
  }>;
}): Promise<DisbursementResult> {
  const matrix = COUNTRY_DISBURSEMENT_RAILS[opts.countryCode] || COUNTRY_DISBURSEMENT_RAILS.IN;
  const currency = opts.currency || matrix.currency;
  const results: PayoutResult[] = [];
  let disbursedCount = 0;

  const normalized = opts.slips.map((s) => ({
    ...s,
    bank: parseBank(s.bankDetails),
  }));

  // ── 1. Country-allowed live rails (BYOK) ─────────────────────────────────
  for (const rail of matrix.live) {
    if (rail === 'razorpayx') {
      const cfg = await load(opts.companyId, 'razorpayx');
      if (!(cfg?.enabled && revealSecret(cfg.accessToken))) continue;
      for (const s of normalized) {
        if (!s.bank.accountNumber || !s.bank.ifscCode) {
          results.push({ ok: false, provider: 'razorpayx', error: 'Missing IFSC / account' });
          continue;
        }
        const r = await sendRazorpayXPayout({
          companyId: opts.companyId,
          amount: s.netPay,
          currency,
          beneficiaryName: s.name,
          accountNumber: s.bank.accountNumber,
          ifscOrRouting: s.bank.ifscCode,
          reference: `PAY-${s.employeeCode}-${Date.now()}`.slice(0, 40),
        });
        results.push(r);
        if (r.ok) disbursedCount++;
      }
      return {
        mode: 'razorpayx',
        countryCode: opts.countryCode,
        currency,
        label: 'RazorpayX NEFT (live)',
        results,
        disbursedCount,
        live: true,
      };
    }

    if (rail === 'cashfree') {
      const cfg = await load(opts.companyId, 'cashfree');
      if (!(cfg?.enabled && revealSecret(cfg.accessToken))) continue;
      for (const s of normalized) {
        if (!s.bank.accountNumber || !s.bank.ifscCode) {
          results.push({ ok: false, provider: 'cashfree', error: 'Missing IFSC / account' });
          continue;
        }
        const r = await sendCashfreePayout({
          companyId: opts.companyId,
          amount: s.netPay,
          currency,
          beneficiaryName: s.name,
          accountNumber: s.bank.accountNumber,
          ifscOrRouting: s.bank.ifscCode,
          reference: `CF-${s.employeeCode}-${Date.now()}`.slice(0, 40),
        });
        results.push(r);
        if (r.ok) disbursedCount++;
      }
      return {
        mode: 'cashfree',
        countryCode: opts.countryCode,
        currency,
        label: 'Cashfree Payouts (live)',
        results,
        disbursedCount,
        live: true,
      };
    }
  }

  // ── 2. Country bank file (always available for enterprise upload) ────────
  const fileProvider = matrix.file;
  let fileContent = '';
  const stamp = new Date().toISOString().slice(0, 10);

  switch (fileProvider) {
    case 'nacha': {
      const nachaCfg = await load(opts.companyId, 'nacha');
      if (!nachaCfg?.enabled) {
        return {
          mode: 'nacha',
          countryCode: opts.countryCode,
          currency,
          label: 'ACH / Direct Deposit (NACHA)',
          results: [
            {
              ok: false,
              provider: 'nacha',
              error:
                'NACHA export is not enabled. Activate it under Settings → Integrations → NACHA.',
            },
          ],
          disbursedCount: 0,
          live: false,
          fileContent: '',
          fileName: '',
        };
      }
      const entries = normalized
        .map((s) => ({
          routing: (s.bank.routing || '').replace(/\D/g, ''),
          account: s.bank.accountNumber || '',
          amountCents: Math.round(s.netPay * 100),
          name: s.name,
          individualId: s.employeeCode,
        }))
        .filter((e) => e.account && e.routing.length === 9 && e.routing !== '000000000');
      if (entries.length === 0) {
        return {
          mode: 'nacha',
          countryCode: opts.countryCode,
          currency,
          label: 'ACH / Direct Deposit (NACHA)',
          results: [
            {
              ok: false,
              provider: 'nacha',
              error:
                'No employees have a valid 9-digit routing number. Add bank routing on employee records before generating NACHA.',
            },
          ],
          disbursedCount: 0,
          live: false,
          fileContent: '',
          fileName: '',
        };
      }
      fileContent = generateNachaFile(entries, opts.companyName, opts.companyId);
      disbursedCount = entries.length;
      break;
    }
    case 'sepa': {
      const sepaCfg = await load(opts.companyId, 'sepa');
      const meta = (sepaCfg?.metadata || {}) as { debtorIban?: string };
      const debtorIban = (meta.debtorIban || '').replace(/\s/g, '');
      if (!sepaCfg?.enabled) {
        return {
          mode: 'sepa',
          countryCode: opts.countryCode,
          currency,
          label: 'SEPA Credit Transfer (XML)',
          results: [
            {
              ok: false,
              provider: 'sepa',
              error:
                'SEPA is not enabled. Configure debtor IBAN under Settings → Integrations → SEPA and save.',
            },
          ],
          disbursedCount: 0,
          live: false,
          fileContent: '',
          fileName: '',
        };
      }
      if (!debtorIban || debtorIban.includes('00000000000000')) {
        return {
          mode: 'sepa',
          countryCode: opts.countryCode,
          currency,
          label: 'SEPA Credit Transfer (XML)',
          results: [
            {
              ok: false,
              provider: 'sepa',
              error:
                'SEPA debtor IBAN required. Save it under Settings → Integrations → SEPA before generating the file.',
            },
          ],
          disbursedCount: 0,
          live: false,
          fileContent: '',
          fileName: '',
        };
      }
      const entries = normalized
        .map((s) => ({
          iban: s.bank.iban || s.bank.accountNumber || '',
          name: s.name,
          amount: s.netPay,
          currency,
          remittance: `Salary ${s.employeeCode}`,
        }))
        .filter((e) => e.iban);
      fileContent = generateSepaXml(entries, opts.companyName, debtorIban);
      disbursedCount = entries.length;
      break;
    }
    case 'neft_csv':
      fileContent = generateNeftCsv(normalized, currency);
      disbursedCount = normalized.filter((s) => s.bank.accountNumber && s.bank.ifscCode).length;
      break;
    case 'bacs':
      fileContent = generateBacsCsv(normalized);
      disbursedCount = normalized.filter((s) => s.bank.accountNumber).length;
      break;
    case 'wps':
      fileContent = generateWpsSif(normalized, opts.companyName, currency);
      disbursedCount = normalized.filter((s) => s.bank.iban || s.bank.accountNumber).length;
      break;
    default:
      fileContent = generateGenericBankCsv(normalized, currency, matrix.label);
      disbursedCount = normalized.filter((s) => s.bank.accountNumber || s.bank.iban).length;
      break;
  }

  const fileName = `payroll-disbursement-${opts.countryCode}-${stamp}.${fileExtension(fileProvider)}`;

  return {
    mode: fileProvider,
    countryCode: opts.countryCode,
    currency,
    label: matrix.label,
    fileName,
    fileContent,
    results: [{ ok: true, provider: fileProvider, fileContent }],
    disbursedCount,
    live: false,
  };
}

/** Rails shown in Settings UI for a country. */
export function integrationProvidersForCountry(countryCode: CountryCode): string[] {
  const matrix = COUNTRY_DISBURSEMENT_RAILS[countryCode] || COUNTRY_DISBURSEMENT_RAILS.IN;
  const providers = [...matrix.live.map(String)];
  if (matrix.file === 'nacha') providers.push('nacha');
  if (matrix.file === 'sepa') providers.push('sepa');
  if (countryCode === 'IN') providers.push('razorpayx', 'cashfree');
  return Array.from(new Set(providers));
}
