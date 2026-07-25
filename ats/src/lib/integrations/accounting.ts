/**
 * Accounting sync — QuickBooks, Xero, Zoho Books, Tally (export).
 * Uses ensureFreshAccessToken for OAuth providers.
 */
import { prisma } from '@/lib/prisma';
import { ensureFreshAccessToken } from '@/lib/integrations/token-refresh';
import { revealSecret } from '@/lib/org-credentials';

export type AccountingProvider = 'quickbooks' | 'xero' | 'zoho_books' | 'tally';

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
}

async function load(organizationId: string, provider: string) {
  return prisma.integrationConfig.findUnique({
    where: { organizationId_provider: { organizationId, provider } },
  });
}

/** Push a payroll journal to QuickBooks Online. */
export async function syncQuickBooksJournal(
  organizationId: string,
  lines: JournalLine[],
  memo: string,
): Promise<SyncResult> {
  const fresh = await ensureFreshAccessToken(organizationId, 'quickbooks');
  if ('error' in fresh) {
    return { ok: false, provider: 'quickbooks', stub: true, error: fresh.error };
  }
  const meta = (fresh.config.metadata || {}) as { realmId?: string };
  if (!meta.realmId) {
    return { ok: false, provider: 'quickbooks', error: 'Missing QuickBooks realmId — reconnect QuickBooks' };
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

/** Push journal to Xero. */
export async function syncXeroJournal(
  organizationId: string,
  lines: JournalLine[],
  memo: string,
): Promise<SyncResult> {
  const fresh = await ensureFreshAccessToken(organizationId, 'xero');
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

/** Zoho Books journal (India). */
export async function syncZohoBooksJournal(
  organizationId: string,
  lines: JournalLine[],
  memo: string,
): Promise<SyncResult> {
  const config = await load(organizationId, 'zoho_books');
  const token = revealSecret(config?.accessToken);
  if (!config?.enabled || !token) {
    return { ok: false, provider: 'zoho_books', stub: true, error: 'Zoho Books not connected' };
  }
  const meta = (config.metadata || {}) as { organizationId?: string };
  const res = await fetch(
    `https://www.zohoapis.com/books/v3/journals?organization_id=${meta.organizationId || ''}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Zoho-oauthtoken ${token}`,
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
    },
  );
  if (!res.ok) {
    return { ok: false, provider: 'zoho_books', error: await res.text().catch(() => `HTTP ${res.status}`) };
  }
  return { ok: true, provider: 'zoho_books' };
}

/** Tally-compatible XML voucher export (file download, not live API). */
export function exportTallyXml(
  lines: JournalLine[],
  voucherType = 'Journal',
): string {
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
