/**
 * payroll-compliance.ts
 * ─────────────────────
 * Country-aware payroll compliance engine for Workflow.mk HRMS.
 *
 * Each country profile defines:
 *   - statutory deductions (employee + employer sides)
 *   - standard salary components (what shows up in the structure builder)
 *   - tax brackets
 *   - investment/deduction sections (for the Tax Declarations module)
 *   - fiscal year convention
 *   - compliance registration fields (what appears in Company Settings)
 *   - disbursement file format label
 *
 * To add a new country: add a new entry to COUNTRY_PROFILES.
 */

// ─── Core types ────────────────────────────────────────────────────────────

export type CountryCode =
  | 'IN'   // India
  | 'MK'   // North Macedonia
  | 'US'   // United States
  | 'GB'   // United Kingdom
  | 'DE'   // Germany
  | 'AE'   // United Arab Emirates
  | 'SG'   // Singapore
  | 'AU'   // Australia
  | 'CA'   // Canada
  | 'PH'   // Philippines
  | 'NG'   // Nigeria
  | 'ZA';  // South Africa

export interface StatutoryDeduction {
  /** Short display code shown in payslip rows */
  code: string;
  /** Full display label */
  label: string;
  /** Employee contribution — percentage of gross (0–1) */
  employeeRate: number;
  /** Employer contribution — percentage of gross (0–1) */
  employerRate: number;
  /** Monthly salary ceiling above which this deduction stops (null = uncapped) */
  ceilingSalary: number | null;
  /** Whether the deduction has a fixed monthly cap in currency units */
  ceilingAmount: number | null;
  /** Tooltip / hover description */
  description: string;
}

export interface TaxBracket {
  /** Lower bound (inclusive) */
  from: number;
  /** Upper bound (null = unlimited) */
  to: number | null;
  /** Marginal rate 0–1 */
  rate: number;
  /** Flat deduction within this bracket (tax = (income - from) * rate + flatAbove) */
  flatAbove?: number;
  label?: string;
}

export interface TaxRegimeOption {
  key: string;
  label: string;
  description: string;
  brackets: TaxBracket[];
  standardDeduction?: number;
}

export interface InvestmentSection {
  /** Unique section key used for DB storage */
  key: string;
  /** Display label */
  label: string;
  /** Short code for badges */
  code: string;
  /** Annual limit in local currency (null = uncapped) */
  annualLimit: number | null;
  /** One-line description */
  description: string;
  /** Gradient class for badge */
  tone: string;
}

export interface SalaryComponentTemplate {
  name: string;
  code: string;
  type: 'EARNING' | 'DEDUCTION';
  calculationType: 'PERCENTAGE' | 'FIXED';
  calculationValue: number;
  taxable: boolean;
  /** Maps to statutory deduction code, e.g. 'PF' */
  statutoryCode?: string;
  showOnPayslip: boolean;
  sequence: number;
  description?: string;
}

export interface ComplianceRegistrationField {
  key: string;
  label: string;
  placeholder: string;
  hint?: string;
  required?: boolean;
}

export interface PayrollCountryProfile {
  countryCode: CountryCode;
  countryName: string;
  /** ISO 4217 */
  defaultCurrency: string;
  currencySymbol: string;
  /** Compact suffix: lakh / million / etc */
  compactSuffix?: string;
  /** Fiscal year start month (1 = January) */
  fiscalYearStartMonth: number;
  /** "YYYY-YY" style for display ("2025-26") or "YYYY" ("2025") */
  fiscalYearFormat: 'straddled' | 'calendar';
  /** Payroll disbursement file label */
  disbursementLabel: string;
  /** Statutory deductions applied automatically */
  statutoryDeductions: StatutoryDeduction[];
  /** Tax regime options shown on Tax Declarations page */
  taxRegimes: TaxRegimeOption[];
  /** Investment / deduction sections for declarations */
  investmentSections: InvestmentSection[];
  /** Default salary structure template */
  defaultSalaryComponents: SalaryComponentTemplate[];
  /** Extra fields in Company Settings → Statutory Registration section */
  complianceRegistrationFields: ComplianceRegistrationField[];
  /** Labels for the "deductions" step in Run Payroll stepper */
  deductionStepLabel: string;
  /** Whether an employer-side PF/pension contribution exists */
  hasEmployerContribution: boolean;
}

// ─── Country profiles ─────────────────────────────────────────────────────────

const PROFILES: Record<CountryCode, PayrollCountryProfile> = {

  // ── INDIA ──────────────────────────────────────────────────────────────────
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    defaultCurrency: 'INR',
    currencySymbol: '₹',
    compactSuffix: 'L',
    fiscalYearStartMonth: 4,
    fiscalYearFormat: 'straddled',
    disbursementLabel: 'NEFT / RTGS file',
    statutoryDeductions: [
      {
        code: 'PF',
        label: 'Provident Fund (PF)',
        employeeRate: 0.12,
        employerRate: 0.12,
        ceilingSalary: 15000,
        ceilingAmount: null,
        description: 'Employee & employer each contribute 12% of basic salary up to ₹15,000.',
      },
      {
        code: 'ESI',
        label: 'Employees State Insurance (ESI)',
        employeeRate: 0.0075,
        employerRate: 0.0325,
        ceilingSalary: 21000,
        ceilingAmount: null,
        description: 'Applicable when gross salary ≤ ₹21,000/mo. Employee 0.75%, employer 3.25%.',
      },
      {
        code: 'PT',
        label: 'Professional Tax (PT)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: 200,
        description: 'State-level professional tax — fixed up to ₹200/mo depending on state.',
      },
      {
        code: 'TDS',
        label: 'Tax Deducted at Source (TDS)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Calculated per income tax slabs (old or new regime). Auto-computed monthly.',
      },
    ],
    taxRegimes: [
      {
        key: 'old',
        label: 'Old Regime',
        description: 'Chapter VI-A deductions & HRA exemption applicable',
        standardDeduction: 50000,
        brackets: [
          { from: 0, to: 250000, rate: 0, label: 'Nil' },
          { from: 250000, to: 500000, rate: 0.05, label: '5%' },
          { from: 500000, to: 1000000, rate: 0.20, label: '20%' },
          { from: 1000000, to: null, rate: 0.30, label: '30%' },
        ],
      },
      {
        key: 'new',
        label: 'New Regime (Default FY 2024-25)',
        description: 'Lower slabs, standard deduction ₹75K, no Chapter VI-A',
        standardDeduction: 75000,
        brackets: [
          { from: 0, to: 300000, rate: 0, label: 'Nil' },
          { from: 300000, to: 700000, rate: 0.05, label: '5%' },
          { from: 700000, to: 1000000, rate: 0.10, label: '10%' },
          { from: 1000000, to: 1200000, rate: 0.15, label: '15%' },
          { from: 1200000, to: 1500000, rate: 0.20, label: '20%' },
          { from: 1500000, to: null, rate: 0.30, label: '30%' },
        ],
      },
    ],
    investmentSections: [
      { key: '80C', label: 'Section 80C', code: '80C', annualLimit: 150000, description: 'ELSS, PPF, LIC, NSC, ULIP', tone: 'from-emerald-500 to-green-600' },
      { key: '80D', label: 'Section 80D', code: '80D', annualLimit: 75000, description: 'Health insurance premiums', tone: 'from-sky-500 to-indigo-600' },
      { key: '80CCD1B', label: 'Section 80CCD(1B)', code: 'NPS+', annualLimit: 50000, description: 'Additional NPS contribution', tone: 'from-teal-500 to-cyan-600' },
      { key: 'NPS', label: 'NPS Tier-1', code: 'NPS', annualLimit: 50000, description: 'Employer-routed NPS', tone: 'from-pink-500 to-rose-600' },
      { key: '80E', label: 'Section 80E', code: '80E', annualLimit: null, description: 'Education loan interest (uncapped)', tone: 'from-amber-500 to-orange-600' },
      { key: 'HRA', label: 'HRA Exemption', code: 'HRA', annualLimit: null, description: 'House Rent Allowance', tone: 'from-violet-500 to-fuchsia-600' },
      { key: '80G', label: 'Section 80G', code: '80G', annualLimit: 100000, description: 'Charitable donations', tone: 'from-stone-500 to-stone-700' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 50, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'HRA', code: 'HRA', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 20, taxable: true, showOnPayslip: true, sequence: 2 },
      { name: 'Special Allowance', code: 'SPEC_ALLOW', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 20, taxable: true, showOnPayslip: true, sequence: 3 },
      { name: 'LTA', code: 'LTA', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 5, taxable: false, showOnPayslip: true, sequence: 4 },
      { name: 'Medical Allowance', code: 'MED_ALLOW', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 5, taxable: false, showOnPayslip: true, sequence: 5 },
      { name: 'PF (Employee)', code: 'PF_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 12, taxable: false, statutoryCode: 'PF', showOnPayslip: true, sequence: 6 },
      { name: 'ESI (Employee)', code: 'ESI_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 0.75, taxable: false, statutoryCode: 'ESI', showOnPayslip: true, sequence: 7 },
      { name: 'TDS', code: 'TDS', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'TDS', showOnPayslip: true, sequence: 8 },
    ],
    complianceRegistrationFields: [
      { key: 'pfRegistration', label: 'PF Registration Number', placeholder: 'MH/BAN/12345/ENF/EMP/1234567', hint: 'Provident Fund Organisation employer code' },
      { key: 'esiRegistration', label: 'ESI Registration Number', placeholder: '31-00-123456-000-0001', hint: 'ESIC employer registration number' },
      { key: 'ptRegistration', label: 'PT Registration Number', placeholder: 'PT123456', hint: 'State Professional Tax enrolment certificate number' },
      { key: 'lwfRegistration', label: 'LWF Registration Number', placeholder: 'LWF/MH/12345', hint: 'Labour Welfare Fund registration (state-specific)' },
    ],
    deductionStepLabel: 'PF, ESI, TDS, PT and loan repayments',
    hasEmployerContribution: true,
  },

  // ── NORTH MACEDONIA ────────────────────────────────────────────────────────
  MK: {
    countryCode: 'MK',
    countryName: 'North Macedonia',
    defaultCurrency: 'MKD',
    currencySymbol: 'ден',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'Bank transfer file (NLB / Komercijalna)',
    statutoryDeductions: [
      {
        code: 'PIO',
        label: 'Pension & Disability Insurance (ПИО)',
        employeeRate: 0.188,
        employerRate: 0.00,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee pension & disability fund: 18.8% of gross salary (PwC MK 2025/26).',
      },
      {
        code: 'ZO',
        label: 'Health Insurance (ЗО)',
        employeeRate: 0.075,
        employerRate: 0.00,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Compulsory health insurance: 7.5% of gross salary.',
      },
      {
        code: 'ZO_ADD',
        label: 'Additional Health Insurance (ЗО+)',
        employeeRate: 0.005,
        employerRate: 0.00,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Additional health insurance contribution: 0.5% of gross salary (PwC MK 2025/26).',
      },
      {
        code: 'EMP_INS',
        label: 'Employment Insurance (ОВП)',
        employeeRate: 0.012,
        employerRate: 0.00,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Unemployment fund contribution: 1.2% of gross.',
      },
      {
        code: 'PIT',
        label: 'Personal Income Tax (Персонален данок)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Flat 10% on net taxable income after social contributions.',
      },
    ],
    taxRegimes: [
      {
        key: 'flat',
        label: 'Flat Rate (Standard)',
        description: 'Personal income tax: flat 10% after social deductions and personal allowance',
        // Annual non-taxable personal allowance — MKD 123,240 for 2025
        // (Rivermate/PwC MK 2025 guidance). This is statutory and changes
        // most years — update annually from the Public Revenue Office figures.
        standardDeduction: 123240,
        brackets: [
          { from: 0, to: null, rate: 0.10, label: '10% flat' },
        ],
      },
    ],
    investmentSections: [
      { key: 'PENSION_VOL', label: 'Voluntary Pension Fund (3rd Pillar)', code: 'ПФ3', annualLimit: null, description: 'Voluntary pension contributions — tax deductible up to 7.07% of gross', tone: 'from-emerald-500 to-green-600' },
      { key: 'LIFE_INS', label: 'Life Insurance Premium', code: 'ЖО', annualLimit: null, description: 'Qualifying life insurance — partially deductible', tone: 'from-sky-500 to-indigo-600' },
      { key: 'HOUSING_LOAN', label: 'Housing Loan Interest', code: 'КР', annualLimit: null, description: 'Interest on mortgage loans may be deductible', tone: 'from-violet-500 to-fuchsia-600' },
      { key: 'DONATION', label: 'Charitable Donations', code: 'ДОН', annualLimit: null, description: 'Donations to registered charities', tone: 'from-amber-500 to-orange-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Salary (Основна плата)', code: 'OSNOVNA', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'Meal Allowance (Топол оброк)', code: 'OBROK', type: 'EARNING', calculationType: 'FIXED', calculationValue: 0, taxable: false, showOnPayslip: true, sequence: 2, description: 'Non-taxable meal allowance per MK law' },
      { name: 'Transport Allowance (Превоз)', code: 'PREVOZ', type: 'EARNING', calculationType: 'FIXED', calculationValue: 0, taxable: false, showOnPayslip: true, sequence: 3, description: 'Non-taxable transport allowance' },
      { name: 'Pension Fund — ПИО (18.8%)', code: 'PIO_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 18.8, taxable: false, statutoryCode: 'PIO', showOnPayslip: true, sequence: 4 },
      { name: 'Health Insurance — ЗО (7.5%)', code: 'ZO_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 7.5, taxable: false, statutoryCode: 'ZO', showOnPayslip: true, sequence: 5 },
      { name: 'Additional Health — ЗО+ (0.5%)', code: 'ZO_ADD_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 0.5, taxable: false, statutoryCode: 'ZO_ADD', showOnPayslip: true, sequence: 6 },
      { name: 'Employment Insurance — ОВП (1.2%)', code: 'OVP_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 1.2, taxable: false, statutoryCode: 'EMP_INS', showOnPayslip: true, sequence: 7 },
      { name: 'Personal Income Tax (10%)', code: 'PIT_MK', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 10, taxable: false, statutoryCode: 'PIT', showOnPayslip: true, sequence: 8 },
    ],
    complianceRegistrationFields: [
      { key: 'pensionReg', label: 'PIOM Employer Code (ПИОМ)', placeholder: '1234567890123', hint: 'Pension & Disability Insurance Fund employer registration' },
      { key: 'healthReg', label: 'HIF Employer Code (ФЗОМ)', placeholder: '1234567890', hint: 'Health Insurance Fund employer registration' },
      { key: 'taxNumber', label: 'Tax Number (ЕДБ)', placeholder: 'MK1234567890123', required: true, hint: 'Единствен даночен број (Unique Tax Number)' },
      { key: 'embg', label: 'Company EMBG', placeholder: '1234567890123', hint: 'Матичен број на субјект' },
    ],
    deductionStepLabel: 'ПИО (18.8%), ЗО (7.5%), ЗО+ (0.5%), ОВП (1.2%) и данок на доход',
    hasEmployerContribution: false,
  },

  // ── UNITED STATES ──────────────────────────────────────────────────────────
  US: {
    countryCode: 'US',
    countryName: 'United States',
    defaultCurrency: 'USD',
    currencySymbol: '$',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'ACH / Direct Deposit file',
    statutoryDeductions: [
      {
        code: 'SS_EMP',
        label: 'Social Security (Employee)',
        employeeRate: 0.062,
        employerRate: 0.062,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee 6.2% of wages up to the SSA wage base.',
      },
      {
        code: 'MEDICARE',
        label: 'Medicare',
        employeeRate: 0.0145,
        employerRate: 0.0145,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee 1.45% + employer 1.45%; additional 0.9% above $200K (W-2).',
      },
      {
        code: 'FIT',
        label: 'Federal Income Tax (FIT)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Withheld per W-4 elections and IRS tax tables.',
      },
      {
        code: 'SIT',
        label: 'State Income Tax (SIT)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'State-specific withholding — varies by employee work state.',
      },
    ],
    taxRegimes: [
      {
        key: 'single',
        label: 'Single Filer (2024)',
        description: 'Standard deduction $14,600',
        standardDeduction: 14600,
        brackets: [
          { from: 0, to: 11600, rate: 0.10 },
          { from: 11600, to: 47150, rate: 0.12 },
          { from: 47150, to: 100525, rate: 0.22 },
          { from: 100525, to: 191950, rate: 0.24 },
          { from: 191950, to: 243725, rate: 0.32 },
          { from: 243725, to: 609350, rate: 0.35 },
          { from: 609350, to: null, rate: 0.37 },
        ],
      },
      {
        key: 'mfj',
        label: 'Married Filing Jointly (2024)',
        description: 'Standard deduction $29,200',
        standardDeduction: 29200,
        brackets: [
          { from: 0, to: 23200, rate: 0.10 },
          { from: 23200, to: 94300, rate: 0.12 },
          { from: 94300, to: 201050, rate: 0.22 },
          { from: 201050, to: 383900, rate: 0.24 },
          { from: 383900, to: 487450, rate: 0.32 },
          { from: 487450, to: 731200, rate: 0.35 },
          { from: 731200, to: null, rate: 0.37 },
        ],
      },
    ],
    investmentSections: [
      { key: '401K', label: '401(k) Contribution', code: '401K', annualLimit: 23000, description: 'Pre-tax retirement savings (2024 limit)', tone: 'from-emerald-500 to-green-600' },
      { key: 'HSA', label: 'Health Savings Account (HSA)', code: 'HSA', annualLimit: 4150, description: 'Tax-free health spending account', tone: 'from-sky-500 to-indigo-600' },
      { key: 'FSA', label: 'Flexible Spending Account (FSA)', code: 'FSA', annualLimit: 3200, description: 'Pre-tax flexible spending', tone: 'from-violet-500 to-fuchsia-600' },
      { key: 'IRA', label: 'IRA Contribution', code: 'IRA', annualLimit: 7000, description: 'Traditional / Roth IRA (2024 limit)', tone: 'from-amber-500 to-orange-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Base Salary', code: 'BASE', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'Social Security', code: 'SS_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 6.2, taxable: false, statutoryCode: 'SS_EMP', showOnPayslip: true, sequence: 2 },
      { name: 'Medicare', code: 'MEDICARE', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 1.45, taxable: false, statutoryCode: 'MEDICARE', showOnPayslip: true, sequence: 3 },
      { name: 'Federal Income Tax', code: 'FIT', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'FIT', showOnPayslip: true, sequence: 4 },
      { name: '401(k)', code: '401K', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 3, taxable: false, showOnPayslip: true, sequence: 5 },
    ],
    complianceRegistrationFields: [
      { key: 'ein', label: 'Employer Identification Number (EIN)', placeholder: '12-3456789', required: true },
      { key: 'stateUi', label: 'State UI Account Number', placeholder: 'State-specific' },
      { key: 'sui', label: 'State Unemployment Insurance (SUI) Rate', placeholder: '2.7%' },
    ],
    deductionStepLabel: 'Social Security, Medicare, Federal & State taxes',
    hasEmployerContribution: true,
  },

  // ── UNITED KINGDOM ──────────────────────────────────────────────────────────
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    defaultCurrency: 'GBP',
    currencySymbol: '£',
    fiscalYearStartMonth: 4,
    fiscalYearFormat: 'straddled',
    disbursementLabel: 'BACS Direct Credit file',
    statutoryDeductions: [
      {
        code: 'NI_EMP',
        label: 'National Insurance (Employee)',
        employeeRate: 0.08,
        employerRate: 0.138,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'NI contributions. Employee 8% on earnings £12,570–£50,270; employer 13.8% on earnings above secondary threshold.',
      },
      {
        code: 'PAYE',
        label: 'PAYE Income Tax',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Pay As You Earn — calculated from employee tax code and HMRC tables.',
      },
      {
        code: 'PENSION',
        label: 'Workplace Pension (Auto-enrolment)',
        employeeRate: 0.05,
        employerRate: 0.03,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Minimum under auto-enrolment: employee 5%, employer 3% of qualifying earnings.',
      },
    ],
    taxRegimes: [
      {
        key: 'standard',
        label: 'Standard (2024-25)',
        description: 'Personal allowance £12,570',
        standardDeduction: 12570,
        brackets: [
          { from: 0, to: 12570, rate: 0, label: 'Personal allowance' },
          { from: 12570, to: 50270, rate: 0.20, label: 'Basic rate 20%' },
          { from: 50270, to: 125140, rate: 0.40, label: 'Higher rate 40%' },
          { from: 125140, to: null, rate: 0.45, label: 'Additional rate 45%' },
        ],
      },
    ],
    investmentSections: [
      { key: 'ISA', label: 'ISA Contribution', code: 'ISA', annualLimit: 20000, description: 'Individual Savings Account (tax-free)', tone: 'from-emerald-500 to-green-600' },
      { key: 'PENSION_GB', label: 'Additional Pension', code: 'PENS', annualLimit: 60000, description: 'Annual pension allowance (2024-25)', tone: 'from-sky-500 to-indigo-600' },
      { key: 'GIFT_AID', label: 'Gift Aid (Charitable)', code: 'GA', annualLimit: null, description: 'Charitable donations eligible for Gift Aid', tone: 'from-amber-500 to-orange-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Salary', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'NI (Employee)', code: 'NI_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 8, taxable: false, statutoryCode: 'NI_EMP', showOnPayslip: true, sequence: 2 },
      { name: 'PAYE Tax', code: 'PAYE', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'PAYE', showOnPayslip: true, sequence: 3 },
      { name: 'Pension', code: 'PENSION', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 5, taxable: false, statutoryCode: 'PENSION', showOnPayslip: true, sequence: 4 },
    ],
    complianceRegistrationFields: [
      { key: 'payeRef', label: 'PAYE Employer Reference', placeholder: '123/AB12345', required: true },
      { key: 'accountsOfficeRef', label: 'Accounts Office Reference', placeholder: '123PA12345678' },
      { key: 'pensionSchemeName', label: 'Pension Scheme Name', placeholder: 'NEST / Peoples Pension…' },
    ],
    deductionStepLabel: 'PAYE, National Insurance and pension deductions',
    hasEmployerContribution: true,
  },

  // ── GERMANY ─────────────────────────────────────────────────────────────────
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    defaultCurrency: 'EUR',
    currencySymbol: '€',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'SEPA Credit Transfer (XML)',
    statutoryDeductions: [
      {
        code: 'RV',
        label: 'Rentenversicherung (Pension)',
        employeeRate: 0.093,
        employerRate: 0.093,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Statutory pension insurance: 18.6% total, split equally.',
      },
      {
        code: 'KV',
        label: 'Krankenversicherung (Health)',
        employeeRate: 0.0815,
        employerRate: 0.0765,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Health insurance: ~14.6% total (GKV general rate 2024).',
      },
      {
        code: 'PV',
        label: 'Pflegeversicherung (Care)',
        employeeRate: 0.017,
        employerRate: 0.017,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Long-term care insurance: 3.4% total.',
      },
      {
        code: 'AV',
        label: 'Arbeitslosenversicherung (Unemployment)',
        employeeRate: 0.013,
        employerRate: 0.013,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Unemployment insurance: 2.6% total.',
      },
      {
        code: 'LST',
        label: 'Lohnsteuer (Income Tax)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Progressive income tax withheld at source (Lohnsteuer).',
      },
    ],
    taxRegimes: [
      {
        key: 'standard',
        label: 'Standard (2024)',
        description: 'Basic allowance €11,604; solidarity surcharge 5.5% of income tax',
        standardDeduction: 11604,
        brackets: [
          { from: 0, to: 11604, rate: 0, label: 'Grundfreibetrag' },
          { from: 11604, to: 17005, rate: 0.14, label: '14% – rising' },
          { from: 17005, to: 66760, rate: 0.24, label: 'Progressionzone' },
          { from: 66760, to: 277826, rate: 0.42, label: 'Spitzensteuersatz 42%' },
          { from: 277826, to: null, rate: 0.45, label: 'Reichensteuersatz 45%' },
        ],
      },
    ],
    investmentSections: [
      { key: 'BAV', label: 'Betriebliche Altersvorsorge (bAV)', code: 'bAV', annualLimit: 3648, description: 'Company pension (employer-funded, tax-free up to limit)', tone: 'from-emerald-500 to-green-600' },
      { key: 'RUERUP', label: 'Rürup-Rente', code: 'RÜR', annualLimit: 27566, description: 'Self-employed pension — deductible', tone: 'from-sky-500 to-indigo-600' },
      { key: 'RIESTER', label: 'Riester-Rente', code: 'RIE', annualLimit: 2100, description: 'State-subsidised private pension', tone: 'from-violet-500 to-fuchsia-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Bruttogehalt', code: 'BRUTTO', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'Rentenversicherung', code: 'RV_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 9.3, taxable: false, statutoryCode: 'RV', showOnPayslip: true, sequence: 2 },
      { name: 'Krankenversicherung', code: 'KV_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 8.15, taxable: false, statutoryCode: 'KV', showOnPayslip: true, sequence: 3 },
      { name: 'Pflegeversicherung', code: 'PV_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 1.7, taxable: false, statutoryCode: 'PV', showOnPayslip: true, sequence: 4 },
      { name: 'Arbeitslosenversicherung', code: 'AV_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 1.3, taxable: false, statutoryCode: 'AV', showOnPayslip: true, sequence: 5 },
      { name: 'Lohnsteuer', code: 'LST', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'LST', showOnPayslip: true, sequence: 6 },
    ],
    complianceRegistrationFields: [
      { key: 'steuernummer', label: 'Steuernummer', placeholder: '12/345/67890', required: true },
      { key: 'betriebsstaettennummer', label: 'Betriebsstättennummer (BSNR)', placeholder: '123456789' },
      { key: 'krankenkasse', label: 'Krankenkasse', placeholder: 'TK / AOK / BARMER…' },
    ],
    deductionStepLabel: 'RV, KV, PV, AV und Lohnsteuer',
    hasEmployerContribution: true,
  },

  // ── UAE ─────────────────────────────────────────────────────────────────────
  AE: {
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    defaultCurrency: 'AED',
    currencySymbol: 'د.إ',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'WPS (Wage Protection System) SIF file',
    statutoryDeductions: [
      {
        code: 'GPSSA',
        label: 'GPSSA Pension (UAE nationals only)',
        employeeRate: 0.05,
        employerRate: 0.125,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'General Pension & Social Security Authority. Applies to UAE/GCC nationals only.',
      },
    ],
    taxRegimes: [
      {
        key: 'zero',
        label: 'No Personal Income Tax',
        description: 'UAE has no personal income tax on employment income',
        standardDeduction: 0,
        brackets: [{ from: 0, to: null, rate: 0 }],
      },
    ],
    investmentSections: [
      { key: 'GRATUITY', label: 'End of Service Gratuity Provision', code: 'GRAT', annualLimit: null, description: 'Statutory gratuity — 21 days per year for first 5 yrs', tone: 'from-emerald-500 to-green-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Salary', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 60, taxable: false, showOnPayslip: true, sequence: 1 },
      { name: 'Housing Allowance', code: 'HOUSING', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 25, taxable: false, showOnPayslip: true, sequence: 2 },
      { name: 'Transport Allowance', code: 'TRANSPORT', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 10, taxable: false, showOnPayslip: true, sequence: 3 },
      { name: 'Other Allowance', code: 'OTHER_ALLOW', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 5, taxable: false, showOnPayslip: true, sequence: 4 },
    ],
    complianceRegistrationFields: [
      { key: 'wpsAgentId', label: 'WPS Agent ID', placeholder: 'WPS-AE-XXXXXXX', required: true, hint: 'Central Bank registered WPS agent ID' },
      { key: 'moLaborCard', label: 'MoHRE Establishment Card', placeholder: '1234567', hint: 'Ministry of Human Resources establishment card number' },
      { key: 'gpssaCode', label: 'GPSSA Employer Code', placeholder: '12345678', hint: 'Only required if you employ UAE / GCC nationals' },
    ],
    deductionStepLabel: 'Gratuity provision and GPSSA (nationals)',
    hasEmployerContribution: true,
  },

  // ── SINGAPORE ───────────────────────────────────────────────────────────────
  SG: {
    countryCode: 'SG',
    countryName: 'Singapore',
    defaultCurrency: 'SGD',
    currencySymbol: 'S$',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'GIRO / PayNow batch file',
    statutoryDeductions: [
      {
        code: 'CPF_EMP',
        label: 'CPF (Employee)',
        employeeRate: 0.20,
        employerRate: 0.17,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Central Provident Fund. Employee 20%, employer 17% (age-based rates apply for >55).',
      },
    ],
    taxRegimes: [
      {
        key: 'resident',
        label: 'Tax Resident (YA 2024)',
        description: 'Progressive rates; personal reliefs applicable',
        standardDeduction: 0,
        brackets: [
          { from: 0, to: 20000, rate: 0 },
          { from: 20000, to: 30000, rate: 0.02 },
          { from: 30000, to: 40000, rate: 0.035 },
          { from: 40000, to: 80000, rate: 0.07 },
          { from: 80000, to: 120000, rate: 0.115 },
          { from: 120000, to: 160000, rate: 0.15 },
          { from: 160000, to: 200000, rate: 0.18 },
          { from: 200000, to: 240000, rate: 0.19 },
          { from: 240000, to: 280000, rate: 0.195 },
          { from: 280000, to: 320000, rate: 0.20 },
          { from: 320000, to: null, rate: 0.22 },
        ],
      },
    ],
    investmentSections: [
      { key: 'SRS', label: 'Supplementary Retirement Scheme (SRS)', code: 'SRS', annualLimit: 15300, description: 'Voluntary retirement savings; contributions deductible', tone: 'from-emerald-500 to-green-600' },
      { key: 'CPF_RELIEF', label: 'CPF Cash Top-Up Relief', code: 'CPF+', annualLimit: 8000, description: 'Top-up to own or spouse/sibling CPF SA', tone: 'from-sky-500 to-indigo-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Salary', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'CPF (Employee 20%)', code: 'CPF_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 20, taxable: false, statutoryCode: 'CPF_EMP', showOnPayslip: true, sequence: 2 },
    ],
    complianceRegistrationFields: [
      { key: 'uen', label: 'UEN (Unique Entity Number)', placeholder: '202312345A', required: true },
      { key: 'cpfSubmissionNo', label: 'CPF Submission Number', placeholder: '12345A', required: true },
    ],
    deductionStepLabel: 'CPF and income tax withholding',
    hasEmployerContribution: true,
  },

  // ── AUSTRALIA ───────────────────────────────────────────────────────────────
  AU: {
    countryCode: 'AU',
    countryName: 'Australia',
    defaultCurrency: 'AUD',
    currencySymbol: 'A$',
    fiscalYearStartMonth: 7,
    fiscalYearFormat: 'straddled',
    disbursementLabel: 'ABA direct entry file',
    statutoryDeductions: [
      {
        code: 'SUPER',
        label: 'Superannuation (Employer)',
        employeeRate: 0,
        employerRate: 0.115,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Super guarantee: 11.5% of ordinary time earnings (FY 2024-25).',
      },
      {
        code: 'PAYG',
        label: 'PAYG Withholding',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Pay As You Go — withheld per ATO tax tables and TFN declaration.',
      },
    ],
    taxRegimes: [
      {
        key: 'resident',
        label: 'Australian Resident (2024-25)',
        description: 'Tax-free threshold $18,200; Medicare levy 2%',
        standardDeduction: 18200,
        brackets: [
          { from: 0, to: 18200, rate: 0 },
          { from: 18200, to: 45000, rate: 0.19 },
          { from: 45000, to: 120000, rate: 0.325 },
          { from: 120000, to: 180000, rate: 0.37 },
          { from: 180000, to: null, rate: 0.45 },
        ],
      },
    ],
    investmentSections: [
      { key: 'CONC_SUPER', label: 'Concessional Super Contributions', code: 'SUPER+', annualLimit: 27500, description: 'Pre-tax super contributions (incl. SG)', tone: 'from-emerald-500 to-green-600' },
      { key: 'NON_CONC', label: 'Non-Concessional Super', code: 'NCС', annualLimit: 110000, description: 'After-tax super contributions', tone: 'from-sky-500 to-indigo-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Base Salary', code: 'BASE', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'PAYG Withholding', code: 'PAYG', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'PAYG', showOnPayslip: true, sequence: 2 },
    ],
    complianceRegistrationFields: [
      { key: 'abn', label: 'ABN (Australian Business Number)', placeholder: '12 345 678 901', required: true },
      { key: 'tfn', label: 'Employer TFN', placeholder: '123 456 789' },
      { key: 'superFund', label: 'Default Superannuation Fund', placeholder: 'AustralianSuper / HESTA…' },
    ],
    deductionStepLabel: 'PAYG withholding and superannuation',
    hasEmployerContribution: true,
  },

  // ── CANADA ──────────────────────────────────────────────────────────────────
  CA: {
    countryCode: 'CA',
    countryName: 'Canada',
    defaultCurrency: 'CAD',
    currencySymbol: 'CA$',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'EFT / PAD batch file',
    statutoryDeductions: [
      {
        code: 'CPP',
        label: 'Canada Pension Plan (CPP)',
        employeeRate: 0.0595,
        employerRate: 0.0595,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'CPP2 additional contribution also applies on earnings $68,500–$73,200.',
      },
      {
        code: 'EI',
        label: 'Employment Insurance (EI)',
        employeeRate: 0.0166,
        employerRate: 0.02324,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee 1.66%; employer 1.4× employee premium.',
      },
      {
        code: 'FIT_CA',
        label: 'Federal Income Tax',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Withheld per CRA TD1 form elections.',
      },
    ],
    taxRegimes: [
      {
        key: 'federal',
        label: 'Federal (2024)',
        description: 'Basic personal amount $15,705',
        standardDeduction: 15705,
        brackets: [
          { from: 0, to: 55867, rate: 0.15 },
          { from: 55867, to: 111733, rate: 0.205 },
          { from: 111733, to: 154906, rate: 0.26 },
          { from: 154906, to: 220000, rate: 0.29 },
          { from: 220000, to: null, rate: 0.33 },
        ],
      },
    ],
    investmentSections: [
      { key: 'RRSP', label: 'RRSP Contribution', code: 'RRSP', annualLimit: 31560, description: 'Registered Retirement Savings Plan (2024)', tone: 'from-emerald-500 to-green-600' },
      { key: 'TFSA', label: 'TFSA Contribution', code: 'TFSA', annualLimit: 7000, description: 'Tax-Free Savings Account (2024)', tone: 'from-sky-500 to-indigo-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Base Salary', code: 'BASE', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'CPP', code: 'CPP_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 5.95, taxable: false, statutoryCode: 'CPP', showOnPayslip: true, sequence: 2 },
      { name: 'EI', code: 'EI_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 1.66, taxable: false, statutoryCode: 'EI', showOnPayslip: true, sequence: 3 },
      { name: 'Federal Income Tax', code: 'FIT_CA', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'FIT_CA', showOnPayslip: true, sequence: 4 },
    ],
    complianceRegistrationFields: [
      { key: 'bn', label: 'Business Number (BN)', placeholder: '123456789 RP 0001', required: true },
      { key: 'provincialId', label: 'Provincial Tax Account', placeholder: 'Province-specific' },
    ],
    deductionStepLabel: 'CPP, EI and income tax withholding',
    hasEmployerContribution: true,
  },

  // ── PHILIPPINES ─────────────────────────────────────────────────────────────
  PH: {
    countryCode: 'PH',
    countryName: 'Philippines',
    defaultCurrency: 'PHP',
    currencySymbol: '₱',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'PESONet / InstaPay batch',
    statutoryDeductions: [
      {
        code: 'SSS',
        label: 'Social Security System (SSS)',
        employeeRate: 0.045,
        employerRate: 0.095,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee 4.5%, employer 9.5% of MSC. Table-based contributions.',
      },
      {
        code: 'PHILHEALTH',
        label: 'PhilHealth',
        employeeRate: 0.025,
        employerRate: 0.025,
        ceilingSalary: null,
        ceilingAmount: null,
        description: '5% total (2024) of monthly basic salary. Max contribution at ₱100,000 MSC.',
      },
      {
        code: 'PAGIBIG',
        label: 'Pag-IBIG Fund (HDMF)',
        employeeRate: 0.02,
        employerRate: 0.02,
        ceilingSalary: 5000,
        ceilingAmount: null,
        description: 'Employee and employer each 2% of monthly compensation up to ₱5,000 max.',
      },
      {
        code: 'WTX',
        label: 'Withholding Tax on Compensation',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Progressive income tax per TRAIN Law tables.',
      },
    ],
    taxRegimes: [
      {
        key: 'train',
        label: 'TRAIN Law (2024)',
        description: 'Annual exemption ₱250,000',
        standardDeduction: 250000,
        brackets: [
          { from: 0, to: 250000, rate: 0 },
          { from: 250000, to: 400000, rate: 0.15 },
          { from: 400000, to: 800000, rate: 0.20 },
          { from: 800000, to: 2000000, rate: 0.25 },
          { from: 2000000, to: 8000000, rate: 0.30 },
          { from: 8000000, to: null, rate: 0.35 },
        ],
      },
    ],
    investmentSections: [
      { key: 'PERA', label: 'Personal Equity & Retirement Account (PERA)', code: 'PERA', annualLimit: 100000, description: 'Tax-exempt voluntary retirement account', tone: 'from-emerald-500 to-green-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Pay', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'SSS', code: 'SSS_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 4.5, taxable: false, statutoryCode: 'SSS', showOnPayslip: true, sequence: 2 },
      { name: 'PhilHealth', code: 'PHILHEALTH_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 2.5, taxable: false, statutoryCode: 'PHILHEALTH', showOnPayslip: true, sequence: 3 },
      { name: 'Pag-IBIG', code: 'PAGIBIG_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 2, taxable: false, statutoryCode: 'PAGIBIG', showOnPayslip: true, sequence: 4 },
      { name: 'Withholding Tax', code: 'WTX', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'WTX', showOnPayslip: true, sequence: 5 },
    ],
    complianceRegistrationFields: [
      { key: 'tin', label: 'BIR TIN', placeholder: '123-456-789-000', required: true },
      { key: 'sssNo', label: 'SSS Employer Number', placeholder: '03-1234567-8' },
      { key: 'philhealthNo', label: 'PhilHealth Employer Number', placeholder: '01-234567890-0' },
      { key: 'pagibigNo', label: 'Pag-IBIG Employer Number', placeholder: '123456789012' },
    ],
    deductionStepLabel: 'SSS, PhilHealth, Pag-IBIG and withholding tax',
    hasEmployerContribution: true,
  },

  // ── NIGERIA ─────────────────────────────────────────────────────────────────
  NG: {
    countryCode: 'NG',
    countryName: 'Nigeria',
    defaultCurrency: 'NGN',
    currencySymbol: '₦',
    fiscalYearStartMonth: 1,
    fiscalYearFormat: 'calendar',
    disbursementLabel: 'NIBSS Instant Payment / NIP batch',
    statutoryDeductions: [
      {
        code: 'PENSION',
        label: 'Contributory Pension (PFA)',
        employeeRate: 0.08,
        employerRate: 0.10,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee 8%, employer 10% of monthly emolument.',
      },
      {
        code: 'NHIS',
        label: 'National Health Insurance Scheme (NHIS)',
        employeeRate: 0.05,
        employerRate: 0.10,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Employee 5%, employer 10%.',
      },
      {
        code: 'PAYE_NG',
        label: 'PAYE Tax (LIRS / FIRS)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Progressive personal income tax. State-collected for employees.',
      },
    ],
    taxRegimes: [
      {
        key: 'pita',
        label: 'PITA 2024',
        description: 'Consolidated relief allowance ₦200K + 20% of gross income',
        standardDeduction: 200000,
        brackets: [
          { from: 0, to: 300000, rate: 0.07 },
          { from: 300000, to: 600000, rate: 0.11 },
          { from: 600000, to: 1100000, rate: 0.15 },
          { from: 1100000, to: 1600000, rate: 0.19 },
          { from: 1600000, to: 3200000, rate: 0.21 },
          { from: 3200000, to: null, rate: 0.24 },
        ],
      },
    ],
    investmentSections: [
      { key: 'VOL_PENSION', label: 'Voluntary Pension Contribution', code: 'VPF', annualLimit: null, description: 'Additional pension contribution above mandatory 8%', tone: 'from-emerald-500 to-green-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Salary', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'Pension (Employee 8%)', code: 'PENSION_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 8, taxable: false, statutoryCode: 'PENSION', showOnPayslip: true, sequence: 2 },
      { name: 'NHIS (Employee 5%)', code: 'NHIS_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 5, taxable: false, statutoryCode: 'NHIS', showOnPayslip: true, sequence: 3 },
      { name: 'PAYE Tax', code: 'PAYE_NG', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'PAYE_NG', showOnPayslip: true, sequence: 4 },
    ],
    complianceRegistrationFields: [
      { key: 'tin', label: 'FIRS TIN', placeholder: '12345678-0001', required: true },
      { key: 'pensionCode', label: 'PFA Employer Code', placeholder: 'PFA-NG-XXXXX' },
      { key: 'rcNumber', label: 'RC Number (CAC)', placeholder: 'RC 1234567' },
    ],
    deductionStepLabel: 'Pension, NHIS and PAYE tax',
    hasEmployerContribution: true,
  },

  // ── SOUTH AFRICA ────────────────────────────────────────────────────────────
  ZA: {
    countryCode: 'ZA',
    countryName: 'South Africa',
    defaultCurrency: 'ZAR',
    currencySymbol: 'R',
    fiscalYearStartMonth: 3,
    fiscalYearFormat: 'straddled',
    disbursementLabel: 'EFT batch (PASA)',
    statutoryDeductions: [
      {
        code: 'UIF',
        label: 'Unemployment Insurance Fund (UIF)',
        employeeRate: 0.01,
        employerRate: 0.01,
        ceilingSalary: null,
        ceilingAmount: 177.12,
        description: 'Employee and employer each 1%; monthly cap R177.12.',
      },
      {
        code: 'PAYE_ZA',
        label: 'PAYE (Employees Tax)',
        employeeRate: 0,
        employerRate: 0,
        ceilingSalary: null,
        ceilingAmount: null,
        description: 'Progressive income tax. Withhold per SARS tax tables.',
      },
    ],
    taxRegimes: [
      {
        key: 'standard',
        label: 'Standard (2024-25)',
        description: 'Primary rebate R17,235; tax threshold R95,750',
        standardDeduction: 95750,
        brackets: [
          { from: 0, to: 237100, rate: 0.18 },
          { from: 237100, to: 370500, rate: 0.26 },
          { from: 370500, to: 512800, rate: 0.31 },
          { from: 512800, to: 673000, rate: 0.36 },
          { from: 673000, to: 857900, rate: 0.39 },
          { from: 857900, to: 1817000, rate: 0.41 },
          { from: 1817000, to: null, rate: 0.45 },
        ],
      },
    ],
    investmentSections: [
      { key: 'RA', label: 'Retirement Annuity (RA)', code: 'RA', annualLimit: null, description: 'Up to 27.5% of taxable income (max R350K) deductible', tone: 'from-emerald-500 to-green-600' },
      { key: 'TFSA_ZA', label: 'Tax-Free Savings Account', code: 'TFSA', annualLimit: 36000, description: 'Annual contribution limit R36,000', tone: 'from-sky-500 to-indigo-600' },
    ],
    defaultSalaryComponents: [
      { name: 'Basic Salary', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100, taxable: true, showOnPayslip: true, sequence: 1 },
      { name: 'UIF (Employee)', code: 'UIF_EMP', type: 'DEDUCTION', calculationType: 'PERCENTAGE', calculationValue: 1, taxable: false, statutoryCode: 'UIF', showOnPayslip: true, sequence: 2 },
      { name: 'PAYE Tax', code: 'PAYE_ZA', type: 'DEDUCTION', calculationType: 'FIXED', calculationValue: 0, taxable: false, statutoryCode: 'PAYE_ZA', showOnPayslip: true, sequence: 3 },
    ],
    complianceRegistrationFields: [
      { key: 'payeNumber', label: 'PAYE Number (SARS)', placeholder: '7001234567', required: true },
      { key: 'uifRef', label: 'UIF Reference Number', placeholder: 'UIF123456789' },
      { key: 'sdl', label: 'SDL Number (Skills Levy)', placeholder: 'L01234567890' },
    ],
    deductionStepLabel: 'UIF and PAYE employees\' tax',
    hasEmployerContribution: true,
  },
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Map a country name (as stored in CompanySettings.address.country) to a
 * CountryCode. Falls back to IN for unmapped countries so the app never breaks.
 */
const NAME_TO_CODE: Record<string, CountryCode> = {
  'India': 'IN',
  'North Macedonia': 'MK',
  'Macedonia': 'MK',
  'United States': 'US',
  'USA': 'US',
  'United Kingdom': 'GB',
  'UK': 'GB',
  'Germany': 'DE',
  'United Arab Emirates': 'AE',
  'UAE': 'AE',
  'Singapore': 'SG',
  'Australia': 'AU',
  'Canada': 'CA',
  'Philippines': 'PH',
  'Nigeria': 'NG',
  'South Africa': 'ZA',
};

export function resolveCountryCode(countryName: string | null | undefined): CountryCode {
  if (!countryName) return 'IN';
  return NAME_TO_CODE[countryName] ?? 'IN';
}

export function getProfile(countryName: string | null | undefined): PayrollCountryProfile {
  const code = resolveCountryCode(countryName);
  return PROFILES[code];
}

export function getAllProfiles(): PayrollCountryProfile[] {
  return Object.values(PROFILES);
}

/**
 * Compute tax for a given annual taxable income using the first regime in the
 * country profile (or a named regime). Returns rounded integer.
 */
export function computeTax(annualTaxable: number, profile: PayrollCountryProfile, regimeKey?: string): number {
  const regime = regimeKey
    ? (profile.taxRegimes.find((r) => r.key === regimeKey) ?? profile.taxRegimes[0])
    : profile.taxRegimes[0];
  if (!regime) return 0;

  let tax = 0;
  for (const bracket of regime.brackets) {
    const upper = bracket.to ?? Infinity;
    if (annualTaxable <= bracket.from) break;
    const taxable = Math.min(annualTaxable, upper) - bracket.from;
    tax += taxable * bracket.rate;
  }
  // India surcharge + cess
  if (profile.countryCode === 'IN') {
    tax += tax * 0.04; // 4% cess
  }
  return Math.max(0, Math.round(tax));
}

/**
 * Compute statutory deductions for a monthly gross salary.
 * Returns a map of { code → { employee, employer } }.
 */
export function computeStatutoryDeductions(
  monthlyGross: number,
  profile: PayrollCountryProfile
): Record<string, { employee: number; employer: number }> {
  const result: Record<string, { employee: number; employer: number }> = {};
  for (const deduction of profile.statutoryDeductions) {
    const base = deduction.ceilingSalary
      ? Math.min(monthlyGross, deduction.ceilingSalary)
      : monthlyGross;
    let empAmt = Math.round(base * deduction.employeeRate);
    let emplrAmt = Math.round(base * deduction.employerRate);
    if (deduction.ceilingAmount !== null) {
      empAmt = Math.min(empAmt, deduction.ceilingAmount);
      emplrAmt = Math.min(emplrAmt, deduction.ceilingAmount);
    }
    result[deduction.code] = { employee: empAmt, employer: emplrAmt };
  }
  return result;
}

/**
 * Generate the fiscal year label based on a profile and a calendar year.
 * India: "2024-25", MK/US/etc: "2024"
 */
export function getFiscalYearLabel(profile: PayrollCountryProfile, calendarYear?: number): string {
  const year = calendarYear ?? new Date().getFullYear();
  if (profile.fiscalYearFormat === 'straddled') {
    const startYear = profile.fiscalYearStartMonth <= new Date().getMonth() + 1 ? year : year - 1;
    return `${startYear}-${String(startYear + 1).slice(-2)}`;
  }
  return String(year);
}
