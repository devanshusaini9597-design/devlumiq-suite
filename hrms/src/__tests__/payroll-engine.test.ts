import { describe, it, expect } from 'vitest';
import {
  round2,
  parseStructureComponents,
  computeEmployeePayslip,
} from '../lib/payroll-engine';
import {
  getProfile,
  computeStatutoryDeductions,
} from '../lib/payroll-compliance';

describe('payroll-engine', () => {
  it('round2 rounds to two decimal places', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(10)).toBe(10);
  });

  it('parseStructureComponents handles empty and invalid JSON', () => {
    expect(parseStructureComponents(null)).toEqual([]);
    expect(parseStructureComponents('not-json')).toEqual([]);
    expect(parseStructureComponents('[]')).toEqual([]);
  });

  it('computeEmployeePayslip produces gross and net for India profile', () => {
    const profile = getProfile('India');
    const slip = computeEmployeePayslip(
      { id: 'emp-1', annualCTC: 1200000 },
      null,
      profile,
    );

    expect(slip.employeeId).toBe('emp-1');
    expect(slip.grossPay).toBe(100000);
    expect(slip.netPay).toBeLessThanOrEqual(slip.grossPay);
    expect(slip.totalDeductions).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(slip.warnings)).toBe(true);
  });

  it('applies India PF/ESI ceilings as golden vectors', () => {
    const profile = getProfile('India');
    // PF wage ceiling ₹15,000 → employee PF = round(15000 * 0.12) = 1800
    // ESI wage ceiling ₹21,000 → employee ESI = round(21000 * 0.0075) = 158
    const statutory = computeStatutoryDeductions(100000, profile);
    expect(statutory.PF.employee).toBe(1800);
    expect(statutory.PF.employer).toBe(1800);
    expect(statutory.ESI.employee).toBe(158);
    expect(statutory.ESI.employer).toBe(683);

    const slip = computeEmployeePayslip(
      { id: 'emp-pf', annualCTC: 1200000 },
      null,
      profile,
    );
    const pf = slip.deductions.find((d) => d.code === 'PF');
    const esi = slip.deductions.find((d) => d.code === 'ESI');
    expect(pf?.amount).toBe(1800);
    expect(esi?.amount).toBe(158);
    expect(slip.netPay).toBe(round2(slip.grossPay - slip.totalDeductions));
  });

  it('computeEmployeePayslip uses structure earning components when provided', () => {
    const profile = getProfile('India');
    const components = JSON.stringify([
      {
        name: 'Basic',
        code: 'BASIC',
        type: 'EARNING',
        calculationType: 'PERCENTAGE',
        calculationValue: 50,
      },
      {
        name: 'HRA',
        code: 'HRA',
        type: 'EARNING',
        calculationType: 'PERCENTAGE',
        calculationValue: 20,
      },
    ]);

    const slip = computeEmployeePayslip(
      { id: 'emp-2', annualCTC: 600000 },
      components,
      profile,
    );

    // monthly CTC 50_000 → Basic 25_000 + HRA 10_000
    expect(slip.basicPay).toBe(25000);
    expect(slip.grossPay).toBe(35000);
    expect(slip.earnings.length).toBeGreaterThanOrEqual(2);
    expect(slip.grossPay).toBe(slip.totalEarnings);
  });

  it('applies LOP proration to earnings', () => {
    const profile = getProfile('India');
    const full = computeEmployeePayslip(
      { id: 'emp-lop', annualCTC: 1200000 },
      null,
      profile,
      { workingDays: 30, lopDays: 0 },
    );
    const half = computeEmployeePayslip(
      { id: 'emp-lop', annualCTC: 1200000 },
      null,
      profile,
      { workingDays: 30, lopDays: 15 },
    );

    expect(half.grossPay).toBeCloseTo(full.grossPay / 2, 0);
    expect(half.warnings.some((w) => w.includes('LOP proration'))).toBe(true);
  });

  it('honours explicit tax regimeKey', () => {
    const profile = getProfile('India');
    const oldRegime = computeEmployeePayslip(
      { id: 'emp-tax', annualCTC: 2400000 },
      null,
      profile,
      { regimeKey: 'old' },
    );
    const newRegime = computeEmployeePayslip(
      { id: 'emp-tax', annualCTC: 2400000 },
      null,
      profile,
      { regimeKey: 'new' },
    );
    expect(oldRegime.grossPay).toBe(newRegime.grossPay);
    const oldTds = oldRegime.deductions.find((d) => d.code === 'TDS')?.amount ?? 0;
    const newTds = newRegime.deductions.find((d) => d.code === 'TDS')?.amount ?? 0;
    expect(oldTds).toBeGreaterThan(0);
    expect(newTds).toBeGreaterThan(0);
    // Different standard deductions / slabs → monthly TDS should differ
    expect(oldTds).not.toBe(newTds);
  });
});
