/**
 * payroll-engine.ts
 * ─────────────────
 * Turns a SalaryStructure + a country's PayrollCountryProfile into an actual
 * payslip: gross pay, statutory employee deductions, employer contributions,
 * and income tax — instead of leaving payroll-compliance.ts's data as
 * display-only reference info.
 *
 * This is intentionally a pure function with no Prisma/DB access, so it can
 * be unit-tested without a database connection.
 */

import {
  computeStatutoryDeductions,
  computeTax,
  type PayrollCountryProfile,
} from './payroll-compliance';

export interface PaySlipItem {
  name: string;
  code: string;
  amount: number;
}

export interface ComputedPayslip {
  employeeId: string;
  basicPay: number;
  earnings: PaySlipItem[];
  totalEarnings: number;
  deductions: PaySlipItem[];
  totalDeductions: number;
  grossPay: number;
  netPay: number;
  employerContributions: PaySlipItem[];
  totalEmployerContributions: number;
  /** Non-fatal notices — surfaced in the Run Payroll validation step, never silently swallowed. */
  warnings: string[];
}

interface RawStructureComponent {
  name?: string;
  code?: string;
  type?: string; // 'EARNING' | 'DEDUCTION'
  calculationType?: string; // 'PERCENTAGE' | 'FIXED' | 'FIXED_AMOUNT' | 'FORMULA'
  calculationValue?: number | string;
}

const TAX_CODES = new Set(['PIT', 'TDS', 'FIT', 'SIT']);

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function parseStructureComponents(raw: string | null | undefined): RawStructureComponent[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function numericValue(v: number | string | undefined): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

/**
 * Compute a single employee's payslip for one payroll cycle.
 *
 * @param employee          { id, annualCTC } — annualCTC drives the monthly base.
 * @param structureComponentsRaw  The employee's SalaryStructure.components JSON string (may be empty/null).
 * @param profile            The company's country compliance profile (from getProfile()).
 * @param opts.regimeKey     Optional explicit tax regime key (e.g. 'old' for India).
 *                           Defaults to the regime named 'new' if present, else the first regime.
 * @param opts.lopDays       Loss-of-pay days in the cycle (ABSENT attendance).
 * @param opts.workingDays   Working days in the cycle (default 30). Used with lopDays to prorate earnings.
 */
export function computeEmployeePayslip(
  employee: { id: string; annualCTC: number },
  structureComponentsRaw: string | null | undefined,
  profile: PayrollCountryProfile,
  opts?: { regimeKey?: string; lopDays?: number; workingDays?: number },
): ComputedPayslip {
  const warnings: string[] = [];
  const monthlyBase = round2((employee.annualCTC || 0) / 12);
  const components = parseStructureComponents(structureComponentsRaw);
  const earningComponents = components.filter((c) => c.type === 'EARNING');

  const workingDays = Math.max(1, opts?.workingDays ?? 30);
  const lopDays = Math.max(0, Math.min(workingDays, opts?.lopDays ?? 0));
  const paidRatio = (workingDays - lopDays) / workingDays;
  if (lopDays > 0) {
    warnings.push(
      `LOP proration applied: ${lopDays}/${workingDays} days unpaid (${round2(paidRatio * 100)}% of monthly earnings).`,
    );
  }

  // ── 1. Earnings ────────────────────────────────────────────────────────────
  const earnings: PaySlipItem[] = [];
  let basicPay = 0;

  if (earningComponents.length > 0) {
    for (const c of earningComponents) {
      const value = numericValue(c.calculationValue);
      const fullAmount =
        c.calculationType === 'FIXED' || c.calculationType === 'FIXED_AMOUNT'
          ? round2(value)
          : round2(monthlyBase * (value / 100));
      const amount = round2(fullAmount * paidRatio);
      earnings.push({ name: c.name ?? c.code ?? 'Earning', code: c.code ?? 'EARN', amount });
      if ((c.code ?? '').toUpperCase() === 'BASIC') basicPay = amount;
    }
    if (!basicPay) basicPay = round2(earnings[0]?.amount ?? monthlyBase * paidRatio);
  } else {
    const amount = round2(monthlyBase * paidRatio);
    earnings.push({ name: 'Gross Salary', code: 'GROSS', amount });
    basicPay = amount;
    warnings.push('No salary structure earning components found — used the full monthly CTC as a single gross-salary line. Assign a salary structure for an itemised payslip.');
  }

  const grossPay = round2(earnings.reduce((sum, e) => sum + e.amount, 0));

  // ── 2. Statutory social-insurance deductions (employee + employer sides) ──
  const statutory = computeStatutoryDeductions(grossPay, profile);
  const deductions: PaySlipItem[] = [];
  const employerContributions: PaySlipItem[] = [];
  let employeeSocialTotal = 0;

  for (const d of profile.statutoryDeductions) {
    if (TAX_CODES.has(d.code)) continue; // income tax handled separately below — needs brackets, not a flat rate
    const amt = statutory[d.code];
    if (!amt) continue;
    if (amt.employee > 0) {
      deductions.push({ name: d.label, code: d.code, amount: amt.employee });
      employeeSocialTotal += amt.employee;
    }
    if (amt.employer > 0) {
      employerContributions.push({ name: d.label, code: d.code, amount: amt.employer });
    }
  }

  // ── 3. Income tax — bracket-based, annualised, never silently left at 0 ───
  const taxLine = profile.statutoryDeductions.find((d) => TAX_CODES.has(d.code));
  if (taxLine) {
    const regimeKey =
      opts?.regimeKey ??
      profile.taxRegimes.find((r) => r.key === 'new')?.key ??
      profile.taxRegimes[0]?.key;
    const regime = profile.taxRegimes.find((r) => r.key === regimeKey) ?? profile.taxRegimes[0];

    if (regime && regime.brackets.length > 0) {
      const annualGross = grossPay * 12;
      const annualSocial = employeeSocialTotal * 12;
      const standardDeduction = regime.standardDeduction ?? 0;
      const annualTaxable = Math.max(0, annualGross - annualSocial - standardDeduction);
      const annualTax = computeTax(annualTaxable, profile, regime.key);
      const monthlyTax = round2(annualTax / 12);
      deductions.push({ name: taxLine.label, code: taxLine.code, amount: monthlyTax });
    } else {
      // This should never trigger for a shipped profile — every PROFILES entry has
      // at least one bracket. If it does, flag it loudly rather than ship a
      // payslip that silently shows zero tax.
      warnings.push(
        `${profile.countryName} has no tax brackets configured for ${taxLine.label} — this payslip shows ₀ income tax, which is almost certainly wrong. Add brackets to payroll-compliance.ts before disbursing.`,
      );
      deductions.push({ name: taxLine.label, code: taxLine.code, amount: 0 });
    }
  }

  // ── 4. Non-statutory deduction components on the structure (loans, etc.) ──
  const statutoryCodes = new Set(profile.statutoryDeductions.map((d) => d.code));
  for (const c of components.filter((c) => c.type === 'DEDUCTION')) {
    if (statutoryCodes.has(c.code ?? '')) continue; // avoid double-counting a statutory line
    const value = numericValue(c.calculationValue);
    const amount =
      c.calculationType === 'FIXED' || c.calculationType === 'FIXED_AMOUNT'
        ? round2(value)
        : round2(grossPay * (value / 100));
    deductions.push({ name: c.name ?? c.code ?? 'Deduction', code: c.code ?? 'DEDUCT', amount });
  }

  const totalDeductions = round2(deductions.reduce((sum, d) => sum + d.amount, 0));
  const totalEmployerContributions = round2(employerContributions.reduce((sum, c) => sum + c.amount, 0));
  const netPay = round2(grossPay - totalDeductions);

  return {
    employeeId: employee.id,
    basicPay,
    earnings,
    totalEarnings: grossPay,
    deductions,
    totalDeductions,
    grossPay,
    netPay,
    employerContributions,
    totalEmployerContributions,
    warnings,
  };
}
