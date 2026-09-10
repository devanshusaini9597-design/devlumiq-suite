import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { getProfile } from '@/lib/payroll-compliance';
import { computeEmployeePayslip } from '@/lib/payroll-engine';
import { sendEmail } from '@/lib/email';
import { enforcePlanFeature } from '@/lib/plan-gate';
import { recordUsage } from '@/lib/usage-meter';
import { writeServerAudit } from '@/lib/server-audit';
import { disbursePayrollRun } from '@/lib/integrations/payouts';
import { syncPayrollToAccounting } from '@/lib/integrations/accounting';

/**
 * POST /api/hrms/payroll/[id]/step
 * Body: { action: string, stepId?: string }
 *
 * Drives the Run Payroll wizard's 7-step state machine. This route did not
 * exist before — the wizard called it for every step, including
 * "generate_payslips", and always got a 404. No PaySlip has ever been
 * created by anything other than the demo seed script. This route is the fix.
 */

type StepId =
  | 'lock_attendance'
  | 'validate_inputs'
  | 'compute_earnings'
  | 'apply_deductions'
  | 'generate_payslips'
  | 'bank_disbursement'
  | 'notify_employees';

const STEP_ORDER: StepId[] = [
  'lock_attendance',
  'validate_inputs',
  'compute_earnings',
  'apply_deductions',
  'generate_payslips',
  'bank_disbursement',
  'notify_employees',
];

// Maps the frontend's `apiAction` values (process/page.tsx STEP_DEFS) to step ids.
const ACTION_TO_STEP: Record<string, StepId> = {
  lock_attendance: 'lock_attendance',
  validate: 'validate_inputs',
  compute_earnings: 'compute_earnings',
  apply_deductions: 'apply_deductions',
  generate_payslips: 'generate_payslips',
  disburse: 'bank_disbursement',
  notify: 'notify_employees',
};

const TAX_CODES = ['PIT', 'TDS', 'FIT', 'SIT'];

interface ValidationFlag {
  id: string;
  tone: string;
  icon: string;
  title: string;
  detail: string;
}

interface ProcessingState {
  stepStatuses?: Record<string, string>;
  validationFlags?: ValidationFlag[];
  attendanceSummary?: { presentDays: number | null; leaveDays: number | null; lopDays: number | null };
  earningsSummary?: { basic: number | null; hra: number | null; allowances: number | null; bonusOt: number | null };
  deductionsSummary?: { items: { label: string; value: number | null }[] };
  signOffs?: unknown[];
  disbursement?: {
    mode: string;
    disbursedCount: number;
    hasFile: boolean;
    fileName?: string;
    /** Base64 so JSON state stays compact/safe */
    fileContentBase64?: string;
    countryCode?: string;
    currency?: string;
    label?: string;
    live?: boolean;
    accountingProvider: string;
    accountingOk: boolean;
    accountingError?: string;
    accountingFileName?: string;
    accountingFileContentBase64?: string;
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function defaultStepStatuses(): Record<string, string> {
  return Object.fromEntries(STEP_ORDER.map((s, i) => [s, i === 0 ? 'current' : 'pending']));
}

/** Marks the first not-done step as "current" and leaves the rest "pending". */
function advanceCurrent(stepStatuses: Record<string, string>) {
  const firstPendingIdx = STEP_ORDER.findIndex((s) => stepStatuses[s] !== 'done');
  STEP_ORDER.forEach((s, i) => {
    if (stepStatuses[s] === 'done') return;
    stepStatuses[s] = i === firstPendingIdx ? 'current' : 'pending';
  });
}

function flag(id: string, tone: string, icon: string, title: string, detail: string): ValidationFlag {
  return { id, tone, icon, title, detail };
}

function workingDaysInRange(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  const days = Math.floor(ms / (24 * 60 * 60 * 1000)) + 1;
  return Math.max(1, Math.min(31, days));
}

async function loadLopByEmployee(
  companyId: string,
  employeeIds: string[],
  start: Date,
  end: Date,
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!employeeIds.length) return map;
  const rows = await prisma.attendance.findMany({
    where: {
      companyId,
      employeeId: { in: employeeIds },
      date: { gte: start, lte: end },
      status: 'ABSENT',
    },
    select: { employeeId: true },
  });
  for (const r of rows) {
    map.set(r.employeeId, (map.get(r.employeeId) ?? 0) + 1);
  }
  return map;
}

/** India-style FY key "2024-25" from a date in the cycle. */
function financialYearKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth(); // 0-based
  if (m >= 3) return `${y}-${String(y + 1).slice(-2)}`;
  return `${y - 1}-${String(y).slice(-2)}`;
}

function currencyForProfile(countryName: string): string {
  const map: Record<string, string> = {
    India: 'INR',
    'North Macedonia': 'MKD',
    'United States': 'USD',
    'United Kingdom': 'GBP',
    Germany: 'EUR',
    UAE: 'AED',
    Singapore: 'SGD',
    Australia: 'AUD',
    Canada: 'CAD',
    Philippines: 'PHP',
    Nigeria: 'NGN',
    'South Africa': 'ZAR',
  };
  return map[countryName] || 'USD';
}

function serializeRun(run: Record<string, any>, state: ProcessingState) {
  return {
    id: run.id,
    name: run.name,
    month: run.month,
    year: run.year,
    payDate: run.payDate,
    status: run.status,
    totalEmployees: run.totalEmployees,
    totalGrossPay: run.totalGrossPay,
    totalDeductions: run.totalDeductions,
    totalNetPay: run.totalNetPay,
    totalEmployerContributions: run.totalEmployerContributions,
    stepStatuses: state.stepStatuses,
    validationFlags: state.validationFlags,
    attendanceSummary: state.attendanceSummary,
    earningsSummary: state.earningsSummary,
    deductionsSummary: state.deductionsSummary,
    signOffs: state.signOffs ?? [],
    disbursement: state.disbursement
      ? {
          mode: state.disbursement.mode,
          disbursedCount: state.disbursement.disbursedCount,
          hasFile: state.disbursement.hasFile,
          fileName: state.disbursement.fileName,
          fileContentBase64: state.disbursement.fileContentBase64,
          countryCode: state.disbursement.countryCode,
          currency: state.disbursement.currency,
          label: state.disbursement.label,
          live: state.disbursement.live,
          accountingProvider: state.disbursement.accountingProvider,
          accountingOk: state.disbursement.accountingOk,
          accountingError: state.disbursement.accountingError,
          accountingFileName: state.disbursement.accountingFileName,
          accountingFileContentBase64: state.disbursement.accountingFileContentBase64,
        }
      : undefined,
  };
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuth(request, ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN']);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized or insufficient permissions' }, { status: 403 });
    }
    const { companyId, authUser } = auth;
    const { id } = await params;

    const blocked = await enforcePlanFeature(companyId, 'payroll');
    if (blocked) return blocked;
    void recordUsage(companyId, 'api_calls');

    const body = await request.json().catch(() => ({} as Record<string, unknown>));
    const action = String(body.action ?? '');
    const stepId = ((body.stepId as StepId | undefined) ?? ACTION_TO_STEP[action]) as StepId | undefined;

    if (!stepId || !STEP_ORDER.includes(stepId)) {
      return NextResponse.json({ error: `Unknown step/action: "${action}"` }, { status: 400 });
    }

    const run = await prisma.payrollRun.findFirst({ where: { id, companyId } });
    if (!run) return NextResponse.json({ error: 'Payroll run not found' }, { status: 404 });

    const settings = await prisma.companySettings.findFirst({ where: { companyId } });
    const address = safeParse<{ country?: string }>(settings?.address, {});
    const profile = getProfile(address?.country ?? null);

    const state = safeParse<ProcessingState>((run as any).processingState, {});
    const stepStatuses = state.stepStatuses ?? defaultStepStatuses();

    // ── "skip" — only allowed for non-mutating preview/validation steps ──────
    if (action === 'skip') {
      if (stepId === 'generate_payslips' || stepId === 'bank_disbursement') {
        return NextResponse.json(
          { error: `"${stepId}" cannot be skipped — it performs the actual payroll computation/disbursement.` },
          { status: 400 },
        );
      }
      stepStatuses[stepId] = 'done';
      advanceCurrent(stepStatuses);
      const newState = { ...state, stepStatuses };
      await prisma.payrollRun.update({ where: { id: run.id }, data: { processingState: JSON.stringify(newState) } as any });

      void writeServerAudit({
        companyId,
        authUserId: authUser.id,
        action: 'UPDATE',
        module: 'payroll',
        entityType: 'PayrollRun',
        entityId: run.id,
        description: `Payroll step "${stepId}" skipped for run "${run.name}"`,
        oldValues: { stepId, previousStatus: run.status },
        newValues: { stepId, action: 'skip', stepStatuses: newState.stepStatuses },
      });

      return NextResponse.json({ data: { stepStatuses, run: serializeRun(run, newState) } });
    }

    let resultPatch: Partial<ProcessingState> = {};
    let runUpdate: Record<string, unknown> = {};

    switch (stepId) {
      // ── 1. Lock attendance ──────────────────────────────────────────────
      case 'lock_attendance': {
        const employees = await prisma.employee.findMany({
          where: { companyId, employmentStatus: 'ACTIVE' },
          select: { id: true },
        });
        const empIds = employees.map((e) => e.id);
        const attendance = empIds.length
          ? await prisma.attendance.findMany({
              where: { companyId, employeeId: { in: empIds }, date: { gte: run.startDate, lte: run.endDate } },
              select: { status: true },
            })
          : [];
        resultPatch = {
          attendanceSummary: {
            presentDays: attendance.filter((a) => a.status === 'PRESENT' || a.status === 'WORK_FROM_HOME').length,
            leaveDays: attendance.filter((a) => a.status === 'ON_LEAVE').length,
            lopDays: attendance.filter((a) => a.status === 'ABSENT').length,
          },
        };
        if (run.status === 'DRAFT') runUpdate = { status: 'PROCESSING' };
        break;
      }

      // ── 2. Validate inputs ──────────────────────────────────────────────
      case 'validate_inputs': {
        const employees = await prisma.employee.findMany({
          where: { companyId, employmentStatus: 'ACTIVE' },
          include: { salaryStructure: true },
        });
        const flags: ValidationFlag[] = [];

        if (employees.length === 0) {
          flags.push(flag('no-employees', 'rose', 'AlertTriangle', 'No active employees', 'There are no ACTIVE employees in this company — payroll cannot be generated.'));
        }
        const missingCTC = employees.filter((e) => !e.annualCTC || e.annualCTC <= 0);
        if (missingCTC.length) {
          flags.push(flag('missing-ctc', 'amber', 'AlertTriangle', `${missingCTC.length} employee(s) have no CTC set`, 'Set annualCTC in their employee profile, or this run will pay them ₀.'));
        }
        const missingStructure = employees.filter((e) => !e.salaryStructure);
        if (missingStructure.length) {
          flags.push(flag('missing-structure', 'amber', 'AlertTriangle', `${missingStructure.length} employee(s) have no salary structure`, 'Their payslip will fall back to a single "Gross Salary" line instead of an itemised breakdown.'));
        }
        const requiredCompliance = profile.complianceRegistrationFields.filter((f) => f.required);
        if (requiredCompliance.length && !settings?.taxId) {
          flags.push(flag('missing-compliance', 'amber', 'ShieldCheck', 'Statutory registration incomplete', `Add ${requiredCompliance.map((f) => f.label).join(', ')} in Company Settings before disbursing in ${profile.countryName}.`));
        }
        resultPatch = { validationFlags: flags };
        break;
      }

      // ── 3. Compute earnings (preview — no DB writes to PaySlip yet) ─────
      case 'compute_earnings': {
        const employees = await prisma.employee.findMany({
          where: { companyId, employmentStatus: 'ACTIVE' },
          include: { salaryStructure: true },
        });
        const lopByEmp = await loadLopByEmployee(companyId, employees.map((e) => e.id), run.startDate, run.endDate);
        const workingDays = workingDaysInRange(run.startDate, run.endDate);
        let basic = 0, hra = 0, allowances = 0;
        for (const e of employees) {
          const slip = computeEmployeePayslip(
            { id: e.id, annualCTC: e.annualCTC },
            e.salaryStructure?.components,
            profile,
            { lopDays: lopByEmp.get(e.id) ?? 0, workingDays },
          );
          basic += slip.basicPay;
          for (const line of slip.earnings) {
            if (line.code === 'HRA') hra += line.amount;
            else if (line.code !== 'BASIC') allowances += line.amount;
          }
        }
        resultPatch = { earningsSummary: { basic: round2(basic), hra: round2(hra), allowances: round2(allowances), bonusOt: 0 } };
        break;
      }

      // ── 4. Apply deductions (preview) ────────────────────────────────────
      case 'apply_deductions': {
        const employees = await prisma.employee.findMany({
          where: { companyId, employmentStatus: 'ACTIVE' },
          include: { salaryStructure: true },
        });
        const lopByEmp = await loadLopByEmployee(companyId, employees.map((e) => e.id), run.startDate, run.endDate);
        const workingDays = workingDaysInRange(run.startDate, run.endDate);
        const totals = new Map<string, number>();
        for (const e of employees) {
          const slip = computeEmployeePayslip(
            { id: e.id, annualCTC: e.annualCTC },
            e.salaryStructure?.components,
            profile,
            { lopDays: lopByEmp.get(e.id) ?? 0, workingDays },
          );
          for (const d of slip.deductions) totals.set(d.name, (totals.get(d.name) ?? 0) + d.amount);
        }
        resultPatch = {
          deductionsSummary: { items: Array.from(totals.entries()).map(([label, value]) => ({ label, value: round2(value) })) },
        };
        break;
      }

      // ── 5. Generate payslips — the real mutation ────────────────────────
      case 'generate_payslips': {
        const employees = await prisma.employee.findMany({
          where: { companyId, employmentStatus: 'ACTIVE' },
          include: { salaryStructure: true },
        });
        if (employees.length === 0) {
          return NextResponse.json({ error: 'No active employees to generate payslips for.' }, { status: 422 });
        }

        const lopByEmp = await loadLopByEmployee(companyId, employees.map((e) => e.id), run.startDate, run.endDate);
        const workingDays = workingDaysInRange(run.startDate, run.endDate);
        const fyKey = financialYearKey(run.startDate);
        const taxRecords = await prisma.hrmsTaxFyRecord.findMany({
          where: { companyId, financialYear: fyKey, employeeId: { in: employees.map((e) => e.id) } },
          select: { employeeId: true, regime: true },
        });
        const regimeByEmp = new Map(taxRecords.map((t) => [t.employeeId, t.regime === 'NEW' ? 'new' : 'old']));

        let totalGross = 0, totalDed = 0, totalNet = 0, totalEmployerContrib = 0;

        for (const e of employees) {
          const slip = computeEmployeePayslip(
            { id: e.id, annualCTC: e.annualCTC },
            e.salaryStructure?.components,
            profile,
            {
              lopDays: lopByEmp.get(e.id) ?? 0,
              workingDays,
              regimeKey: regimeByEmp.get(e.id),
            },
          );

          const priorSlips = await prisma.paySlip.findMany({
            where: { employeeId: e.id, companyId, payrollRun: { year: run.year, id: { not: run.id } } },
            select: { grossPay: true, totalDeductions: true, deductions: true },
          });
          const priorTax = priorSlips.reduce((sum, p) => {
            const items = safeParse<{ code?: string; amount?: number }[]>(p.deductions, []);
            return sum + (items.find((d) => d.code && TAX_CODES.includes(d.code))?.amount ?? 0);
          }, 0);
          const thisTax = slip.deductions.find((d) => TAX_CODES.includes(d.code))?.amount ?? 0;

          const ytdEarnings = round2(priorSlips.reduce((s, p) => s + p.grossPay, 0) + slip.grossPay);
          const ytdDeductions = round2(priorSlips.reduce((s, p) => s + p.totalDeductions, 0) + slip.totalDeductions);
          const ytdTax = round2(priorTax + thisTax);

          const payload = {
            basicPay: slip.basicPay,
            earnings: JSON.stringify(slip.earnings),
            totalEarnings: slip.totalEarnings,
            deductions: JSON.stringify(slip.deductions),
            totalDeductions: slip.totalDeductions,
            grossPay: slip.grossPay,
            netPay: slip.netPay,
            employerContributions: JSON.stringify(slip.employerContributions),
            ytdEarnings,
            ytdDeductions,
            ytdTax,
            generatedAt: new Date(),
          };

          await prisma.paySlip.upsert({
            where: { payrollRunId_employeeId: { payrollRunId: run.id, employeeId: e.id } },
            create: { payrollRunId: run.id, employeeId: e.id, companyId, ...payload },
            update: payload,
          });

          totalGross += slip.grossPay;
          totalDed += slip.totalDeductions;
          totalNet += slip.netPay;
          totalEmployerContrib += slip.totalEmployerContributions;
        }

        runUpdate = {
          status: 'COMPLETED',
          totalEmployees: employees.length,
          totalGrossPay: round2(totalGross),
          totalDeductions: round2(totalDed),
          totalNetPay: round2(totalNet),
          totalEmployerContributions: round2(totalEmployerContrib),
          processedBy: auth.authUser.id,
          processedAt: new Date(),
        };
        break;
      }

      // ── 6. Bank disbursement ─────────────────────────────────────────────
      case 'bank_disbursement': {
        if (run.status !== 'COMPLETED') {
          return NextResponse.json({ error: 'Generate payslips before disbursing.' }, { status: 409 });
        }
        const slips = await prisma.paySlip.findMany({
          where: { payrollRunId: run.id, companyId },
          include: {
            employee: {
              select: {
                id: true,
                employeeCode: true,
                firstName: true,
                lastName: true,
                bankDetails: true,
              },
            },
          },
        });
        const companyRow = await prisma.company.findUnique({
          where: { id: companyId },
          select: { name: true },
        });
        const disbursement = await disbursePayrollRun({
          companyId,
          companyName: companyRow?.name || 'Company',
          countryCode: profile.countryCode,
          currency: profile.defaultCurrency || currencyForProfile(profile.countryName),
          slips: slips.map((s) => ({
            employeeId: s.employee.id,
            employeeCode: s.employee.employeeCode,
            name: `${s.employee.firstName} ${s.employee.lastName}`.trim(),
            netPay: s.netPay,
            bankDetails: s.employee.bankDetails || '',
          })),
        });

        const accounting = await syncPayrollToAccounting({
          companyId,
          runName: run.name,
          totalGross: run.totalGrossPay ?? 0,
          totalNet: run.totalNetPay ?? 0,
          totalDeductions: run.totalDeductions ?? 0,
        });

        void import('@/lib/integrations/notify').then(({ notifyHrmsEvent }) =>
          notifyHrmsEvent(
            companyId,
            'Payroll disbursement',
            `${run.name}: ${disbursement.disbursedCount} employee(s) via ${disbursement.label}${disbursement.live ? ' (live)' : ''}`,
          ),
        );

        resultPatch = {
          disbursement: {
            mode: disbursement.mode,
            disbursedCount: disbursement.disbursedCount,
            hasFile: !!disbursement.fileContent,
            fileName: disbursement.fileName,
            fileContentBase64: disbursement.fileContent
              ? Buffer.from(disbursement.fileContent, 'utf8').toString('base64')
              : undefined,
            countryCode: disbursement.countryCode,
            currency: disbursement.currency,
            label: disbursement.label,
            live: disbursement.live,
            accountingProvider: accounting.provider,
            accountingOk: accounting.ok,
            accountingError: accounting.error,
            accountingFileName: accounting.fileContent
              ? `payroll-journal-${accounting.provider}-${new Date().toISOString().slice(0, 10)}.xml`
              : undefined,
            accountingFileContentBase64: accounting.fileContent
              ? Buffer.from(accounting.fileContent, 'utf8').toString('base64')
              : undefined,
          },
        };

        runUpdate = { status: 'DISBURSED', disbursedBy: auth.authUser.id, disbursedAt: new Date() };
        break;
      }

      // ── 7. Notify employees ───────────────────────────────────────────────
      case 'notify_employees': {
        if (run.status !== 'DISBURSED') {
          return NextResponse.json({ error: 'Disburse payroll before notifying employees.' }, { status: 409 });
        }
        const slips = await prisma.paySlip.findMany({
          where: { payrollRunId: run.id, companyId },
          include: { employee: { select: { id: true, firstName: true, email: true } } },
        });
        for (const slip of slips) {
          // sendEmail() no-ops gracefully (logs only) when SMTP isn't configured —
          // see lib/email.ts — so this never throws in environments without SMTP set up.
          await sendEmail({
            to: slip.employee.email,
            subject: `Your payslip for ${run.name}`,
            html: `<p>Hi ${slip.employee.firstName},</p><p>Your payslip for <strong>${run.name}</strong> is ready. Net pay: <strong>${profile.currencySymbol}${slip.netPay.toLocaleString()}</strong>.</p><p>Log in to the HRMS portal to view the full breakdown.</p>`,
          });
          await prisma.paySlip.update({ where: { id: slip.id }, data: { emailedAt: new Date() } });
        }
        break;
      }
    }

    stepStatuses[stepId] = 'done';
    advanceCurrent(stepStatuses);

    const newState: ProcessingState = { ...state, ...resultPatch, stepStatuses };

    let updatedRun: Record<string, any> = run;
    if (Object.keys(runUpdate).length) {
      updatedRun = await prisma.payrollRun.update({ where: { id: run.id }, data: runUpdate });
    }
    await prisma.payrollRun.update({
      where: { id: updatedRun.id },
      data: { processingState: JSON.stringify(newState) } as any,
    });

    void writeServerAudit({
      companyId,
      authUserId: authUser.id,
      action: 'UPDATE',
      module: 'payroll',
      entityType: 'PayrollRun',
      entityId: run.id,
      description: `Payroll step "${stepId}" completed${action === 'skip' ? ' (skipped)' : ''} for run "${run.name}"`,
      oldValues: { stepId, previousStatus: run.status },
      newValues: {
        stepId,
        action,
        status: updatedRun.status,
        stepStatuses: newState.stepStatuses,
      },
    });

    return NextResponse.json({
      data: {
        stepStatuses,
        run: serializeRun(updatedRun, newState),
        disbursement: newState.disbursement,
      },
    });
  } catch (err) {
    console.error('[payroll step]', err);
    return NextResponse.json({ error: String((err as Error)?.message ?? err) }, { status: 500 });
  }
}
