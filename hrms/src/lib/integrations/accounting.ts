/**
 * Accounting sync — QuickBooks, Xero, Zoho Books, Tally (companyId-scoped).
 */
import { prisma } from '@/lib/prisma';
import { ensureFreshAccessToken } from '@/lib/integrations/token-refresh';

export interface JournalLine {
  accountCode: string;
  description: string;
  debit?: number;
  credit?: number;
}

export interface SyncResult {
  ok: boolean;
  provider: string;
  externalId?: string;
  stub?: boolean;
  error?: string;
  fileContent?: string;
}

async function load(companyId: string, provider: string) {
  return prisma.integrationConfig.findUnique({
    where: { companyId_provider: { companyId, provider } },
  });
}

export async function syncQuickBooksJournal(
  companyId: string,
  lines: JournalLine[],
  memo: string,
): Promise<SyncResult> {
  const fresh = await ensureFreshAccessToken(companyId, 'quickbooks');
  if ('error' in fresh) {
    return { ok: false, provider: 'quickbooks', stub: true, error: fresh.error };
  }
  const meta = (fresh.config.metadata || {}) as { realmId?: string };
  if (!meta.realmId) {
    return { ok: false, provider: 'quickbooks', error: 'Missing QuickBooks realmId — reconnect' };
  }
  const res = await fetch(
    `https://quickbooks.api.intuit.com/v3/company/${meta.realmId}/journalentry`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${fresh.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        Line: lines.map((l, i) => ({
          Id: String(i + 1),
          Description: l.description,
          Amount: l.debit || l.credit || 0,
          DetailType: 'JournalEntryLineDetail',
          JournalEntryLineDetail: {
            PostingType: l.debit ? 'Debit' : 'Credit',
            AccountRef: { value: l.accountCode },
          },
        })),
        PrivateNote: memo,
      }),
    },
  );
  if (!res.ok) {
    return { ok: false, provider: 'quickbooks', error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  const data = (await res.json()) as { JournalEntry?: { Id?: string } };
  return { ok: true, provider: 'quickbooks', externalId: data.JournalEntry?.Id };
}

export async function syncXeroJournal(
  companyId: string,
  lines: JournalLine[],
  memo: string,
): Promise<SyncResult> {
  const fresh = await ensureFreshAccessToken(companyId, 'xero');
  if ('error' in fresh) {
    return { ok: false, provider: 'xero', stub: true, error: fresh.error };
  }
  const meta = (fresh.config.metadata || {}) as { tenantId?: string };
  const res = await fetch('https://api.xero.com/api.xro/2.0/ManualJournals', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${fresh.token}`,
      'Xero-Tenant-Id': meta.tenantId || '',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      Narration: memo,
      JournalLines: lines.map((l) => ({
        LineAmount: (l.debit || 0) - (l.credit || 0),
        AccountCode: l.accountCode,
        Description: l.description,
      })),
    }),
  });
  if (!res.ok) {
    return { ok: false, provider: 'xero', error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  return { ok: true, provider: 'xero' };
}

/** Renew a Zoho access token using the optional refresh credentials saved in metadata. */
async function refreshZohoAccessToken(config: {
  id: string;
  metadata: unknown;
}): Promise<string | null> {
  const { revealSecret, encryptSecret } = await import('@/lib/company-credentials');
  const meta = (config.metadata || {}) as Record<string, string | undefined>;
  const refreshToken = revealSecret(meta.refreshToken);
  const clientSecret = revealSecret(meta.clientSecret);
  const clientId = meta.clientId;
  if (!refreshToken || !clientId || !clientSecret) return null;

  try {
    const params = new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    });
    const res = await fetch(`https://accounts.zoho.com/oauth/v2/token?${params.toString()}`, {
      method: 'POST',
    });
    const data = (await res.json().catch(() => ({}))) as { access_token?: string };
    if (!res.ok || !data.access_token) return null;
    await prisma.integrationConfig.update({
      where: { id: config.id },
      data: { accessToken: encryptSecret(data.access_token) },
    });
    return data.access_token;
  } catch {
    return null;
  }
}

export async function syncZohoBooksJournal(
  companyId: string,
  lines: JournalLine[],
  memo: string,
): Promise<SyncResult> {
  const { revealSecret } = await import('@/lib/company-credentials');
  const config = await load(companyId, 'zoho_books');
  const token = revealSecret(config?.accessToken);
  if (!config?.enabled || !token) {
    return { ok: false, provider: 'zoho_books', stub: true, error: 'Zoho Books not connected' };
  }
  const meta = (config.metadata || {}) as { organizationId?: string };

  const postJournal = (accessToken: string) =>
    fetch(`https://www.zohoapis.com/books/v3/journals?organization_id=${meta.organizationId || ''}`, {
      method: 'POST',
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        journal_date: new Date().toISOString().slice(0, 10),
        reference_number: memo.slice(0, 50),
        notes: memo,
        line_items: lines.map((l) => ({
          account_id: l.accountCode,
          description: l.description,
          debit_or_credit: l.debit ? 'debit' : 'credit',
          amount: l.debit || l.credit || 0,
        })),
      }),
    });

  let res = await postJournal(token);
  if (res.status === 401) {
    const renewed = await refreshZohoAccessToken(config);
    if (renewed) res = await postJournal(renewed);
  }
  if (!res.ok) {
    return { ok: false, provider: 'zoho_books', error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  return { ok: true, provider: 'zoho_books' };
}

export function exportTallyXml(lines: JournalLine[], voucherType = 'Journal'): string {
  const entries = lines
    .map(
      (l) => `
    <ALLLEDGERENTRIES.LIST>
      <LEDGERNAME>${l.accountCode}</LEDGERNAME>
      <ISDEEMEDPOSITIVE>${l.debit ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE>
      <AMOUNT>${l.debit || -(l.credit || 0)}</AMOUNT>
      <NARRATION>${l.description}</NARRATION>
    </ALLLEDGERENTRIES.LIST>`,
    )
    .join('');
  return `<ENVELOPE><BODY><IMPORTDATA><REQUESTDATA>
  <TALLYMESSAGE>
    <VOUCHER VCHTYPE="${voucherType}" ACTION="Create">
      ${entries}
    </VOUCHER>
  </TALLYMESSAGE>
</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
}

async function journalLinesForProvider(
  companyId: string,
  provider: string,
  opts: { runName: string; totalGross: number; totalNet: number; totalDeductions: number },
): Promise<JournalLine[] | { error: string }> {
  const cfg = await load(companyId, provider);
  const meta = (cfg?.metadata || {}) as {
    expenseAccountId?: string;
    liabilityAccountId?: string;
    bankAccountId?: string;
    /** Xero uses account codes rather than IDs */
    expenseAccountCode?: string;
    liabilityAccountCode?: string;
    bankAccountCode?: string;
  };

  const expense =
    meta.expenseAccountId || meta.expenseAccountCode || '';
  const liability =
    meta.liabilityAccountId || meta.liabilityAccountCode || '';
  const bank = meta.bankAccountId || meta.bankAccountCode || '';

  if (!expense || !liability || !bank) {
    return {
      error: `${provider} account mapping incomplete. Set expenseAccountId, liabilityAccountId, and bankAccountId in Settings → Integrations metadata.`,
    };
  }

  return [
    { accountCode: expense, description: opts.runName, debit: opts.totalGross },
    { accountCode: liability, description: 'Deductions', credit: opts.totalDeductions },
    { accountCode: bank, description: 'Net pay', credit: opts.totalNet },
  ];
}

/** Sync payroll totals to the first configured accounting provider. */
export async function syncPayrollToAccounting(opts: {
  companyId: string;
  runName: string;
  totalGross: number;
  totalNet: number;
  totalDeductions: number;
}): Promise<SyncResult> {
  const memo = `Payroll ${opts.runName}`;
  const amounts = {
    runName: opts.runName,
    totalGross: opts.totalGross,
    totalNet: opts.totalNet,
    totalDeductions: opts.totalDeductions,
  };

  let lastError: SyncResult | null = null;

  for (const provider of ['quickbooks', 'xero', 'zoho_books'] as const) {
    const cfg = await load(opts.companyId, provider);
    if (!cfg?.enabled) continue;

    const linesOrErr = await journalLinesForProvider(opts.companyId, provider, amounts);
    if ('error' in linesOrErr) {
      lastError = { ok: false, provider, error: linesOrErr.error };
      continue;
    }

    const result =
      provider === 'quickbooks'
        ? await syncQuickBooksJournal(opts.companyId, linesOrErr, memo)
        : provider === 'xero'
          ? await syncXeroJournal(opts.companyId, linesOrErr, memo)
          : await syncZohoBooksJournal(opts.companyId, linesOrErr, memo);

    if (result.ok) return result;
    lastError = result;
  }

  const tally = await load(opts.companyId, 'tally');
  if (tally?.enabled) {
    const meta = (tally.metadata || {}) as {
      expenseLedger?: string;
      liabilityLedger?: string;
      bankLedger?: string;
    };
    const lines: JournalLine[] = [
      {
        accountCode: meta.expenseLedger || 'Salary Expense',
        description: opts.runName,
        debit: opts.totalGross,
      },
      {
        accountCode: meta.liabilityLedger || 'Payroll Liabilities',
        description: 'Deductions',
        credit: opts.totalDeductions,
      },
      {
        accountCode: meta.bankLedger || 'Bank',
        description: 'Net pay',
        credit: opts.totalNet,
      },
    ];
    return {
      ok: true,
      provider: 'tally',
      fileContent: exportTallyXml(lines),
    };
  }

  if (lastError) return lastError;
  return { ok: false, provider: 'none', stub: true, error: 'No accounting integration configured' };
}
