/**
 * ONE-TIME seed endpoint for historical payroll runs.
 * POST /api/hrms/seed-payroll?secret=<SEED_SECRET>
 * Requires: valid SUPER_ADMIN session + SEED_SECRET env var.
 * Set SEED_SECRET in .env to enable. Leave unset in production to disable.
 * SECURITY: see seed-demo/route.ts — same disable/guard pattern applies.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

const RUNS = [
  { name: 'January 2025 Payroll',   month: 1,  year: 2025, start: new Date(2025,0,1),  end: new Date(2025,0,31),  pay: new Date(2025,1,1),  status: 'DISBURSED',  emp: 148, gross: 13750000, ded: 1650000, net: 12100000, ctb: 825000  },
  { name: 'February 2025 Payroll',  month: 2,  year: 2025, start: new Date(2025,1,1),  end: new Date(2025,1,28),  pay: new Date(2025,2,1),  status: 'DISBURSED',  emp: 149, gross: 13820000, ded: 1658400, net: 12161600, ctb: 829200  },
  { name: 'March 2025 Payroll',     month: 3,  year: 2025, start: new Date(2025,2,1),  end: new Date(2025,2,31),  pay: new Date(2025,3,1),  status: 'DISBURSED',  emp: 150, gross: 13900000, ded: 1668000, net: 12232000, ctb: 834000  },
  { name: 'April 2025 Payroll',     month: 4,  year: 2025, start: new Date(2025,3,1),  end: new Date(2025,3,30),  pay: new Date(2025,4,1),  status: 'DISBURSED',  emp: 151, gross: 14100000, ded: 1692000, net: 12408000, ctb: 846000  },
  { name: 'May 2025 Payroll',       month: 5,  year: 2025, start: new Date(2025,4,1),  end: new Date(2025,4,31),  pay: new Date(2025,5,1),  status: 'DISBURSED',  emp: 151, gross: 14150000, ded: 1698000, net: 12452000, ctb: 849000  },
  { name: 'June 2025 Payroll',      month: 6,  year: 2025, start: new Date(2025,5,1),  end: new Date(2025,5,30),  pay: new Date(2025,6,1),  status: 'DISBURSED',  emp: 152, gross: 14250000, ded: 1710000, net: 12540000, ctb: 855000  },
  { name: 'July 2025 Payroll',      month: 7,  year: 2025, start: new Date(2025,6,1),  end: new Date(2025,6,31),  pay: new Date(2025,7,1),  status: 'DISBURSED',  emp: 152, gross: 14280000, ded: 1713600, net: 12566400, ctb: 856800  },
  { name: 'August 2025 Payroll',    month: 8,  year: 2025, start: new Date(2025,7,1),  end: new Date(2025,7,31),  pay: new Date(2025,8,1),  status: 'DISBURSED',  emp: 153, gross: 14350000, ded: 1722000, net: 12628000, ctb: 861000  },
  { name: 'September 2025 Payroll', month: 9,  year: 2025, start: new Date(2025,8,1),  end: new Date(2025,8,30),  pay: new Date(2025,9,1),  status: 'DISBURSED',  emp: 153, gross: 14400000, ded: 1728000, net: 12672000, ctb: 864000  },
  { name: 'October 2025 Payroll',   month: 10, year: 2025, start: new Date(2025,9,1),  end: new Date(2025,9,31),  pay: new Date(2025,10,1), status: 'DISBURSED',  emp: 154, gross: 14500000, ded: 1740000, net: 12760000, ctb: 870000  },
  { name: 'November 2025 Payroll',  month: 11, year: 2025, start: new Date(2025,10,1), end: new Date(2025,10,30), pay: new Date(2025,11,1), status: 'DISBURSED',  emp: 155, gross: 14550000, ded: 1746000, net: 12804000, ctb: 873000  },
  { name: 'December 2025 Payroll',  month: 12, year: 2025, start: new Date(2025,11,1), end: new Date(2025,11,31), pay: new Date(2026,0,1),  status: 'DISBURSED',  emp: 155, gross: 14620000, ded: 1754400, net: 12865600, ctb: 877200  },
  { name: 'January 2026 Payroll',   month: 1,  year: 2026, start: new Date(2026,0,1),  end: new Date(2026,0,31),  pay: new Date(2026,1,1),  status: 'DISBURSED',  emp: 156, gross: 14700000, ded: 1764000, net: 12936000, ctb: 882000  },
  { name: 'February 2026 Payroll',  month: 2,  year: 2026, start: new Date(2026,1,1),  end: new Date(2026,1,28),  pay: new Date(2026,2,1),  status: 'DISBURSED',  emp: 156, gross: 14750000, ded: 1770000, net: 12980000, ctb: 885000  },
  { name: 'March 2026 Payroll',     month: 3,  year: 2026, start: new Date(2026,2,1),  end: new Date(2026,2,31),  pay: new Date(2026,3,1),  status: 'DISBURSED',  emp: 156, gross: 14800000, ded: 1776000, net: 13024000, ctb: 888000  },
  { name: 'April 2026 Payroll',     month: 4,  year: 2026, start: new Date(2026,3,1),  end: new Date(2026,3,30),  pay: new Date(2026,4,1),  status: 'PROCESSING', emp: 156, gross: 14830000, ded: 1779600, net: 13050400, ctb: 889800  },
];

export async function POST(request: Request) {
  try {
    const seedSecret = process.env.SEED_SECRET;
    if (!seedSecret) return NextResponse.json({ error: 'Seed endpoint disabled' }, { status: 404 });
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
      return NextResponse.json({ error: 'Seed endpoint disabled' }, { status: 404 });
    }
    const { searchParams } = new URL(request.url);
    if (searchParams.get('secret') !== seedSecret) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const auth = await requireAuth(request);
    if (!auth || auth.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'SUPER_ADMIN only' }, { status: 403 });
    }

    let inserted = 0;
    let skipped = 0;

    for (const r of RUNS) {
      const existing = await prisma.payrollRun.findFirst({ where: { month: r.month, year: r.year } });
      if (existing) { skipped++; continue; }

      const firstEmp = await prisma.employee.findFirst({ orderBy: { createdAt: 'asc' } });

      await prisma.payrollRun.create({
        data: {
          name: r.name, month: r.month, year: r.year,
          startDate: r.start, endDate: r.end, payDate: r.pay,
          status: r.status,
          company: { connect: { id: firstEmp!.companyId } },
          totalEmployees: r.emp,
          totalGrossPay: r.gross,
          totalDeductions: r.ded,
          totalNetPay: r.net,
          totalEmployerContributions: r.ctb,
          processedBy: firstEmp?.id ?? null,
          processedAt: r.status === 'DISBURSED' ? r.pay : null,
          disbursedBy: r.status === 'DISBURSED' ? (firstEmp?.id ?? null) : null,
          disbursedAt: r.status === 'DISBURSED' ? r.pay : null,
        },
      });
      inserted++;
    }

    return NextResponse.json({ message: `Inserted ${inserted}, skipped ${skipped} (already existed).` });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
