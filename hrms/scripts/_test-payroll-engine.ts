import { computeEmployeePayslip } from '../src/lib/payroll-engine';
import { getProfile } from '../src/lib/payroll-compliance';

function bar(t: string) { console.log('\n=== ' + t + ' ==='); }

// ── Case 1: North Macedonia, employee on a simple "100% Basic" structure ───
bar('North Macedonia — 600,000 MKD/yr, 100% Basic');
const mkProfile = getProfile('North Macedonia');
const mkComponents = JSON.stringify([
  { id: '1', name: 'Basic Salary', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 100 },
]);
const mkSlip = computeEmployeePayslip({ id: 'emp-mk-1', annualCTC: 600000 }, mkComponents, mkProfile);
console.log(JSON.stringify(mkSlip, null, 2));
console.log('Expected ~ gross 50000, social ~14000, tax ~2573, net ~33427');

// ── Case 2: India, standard 50/30/20 structure ──────────────────────────────
bar('India — 1,200,000 INR/yr, 50/30/20 structure');
const inProfile = getProfile('India');
const inComponents = JSON.stringify([
  { id: '1', name: 'Basic', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 50 },
  { id: '2', name: 'HRA', code: 'HRA', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 30 },
  { id: '3', name: 'Allowance', code: 'ALLOW', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 20 },
]);
const inSlip = computeEmployeePayslip({ id: 'emp-in-1', annualCTC: 1200000 }, inComponents, inProfile);
console.log(JSON.stringify(inSlip, null, 2));

// ── Case 3: No structure at all (edge case / fallback path) ────────────────
bar('Edge case — employee with no structure components');
const noStructSlip = computeEmployeePayslip({ id: 'emp-none', annualCTC: 360000 }, null, mkProfile);
console.log(JSON.stringify(noStructSlip, null, 2));

// ── Case 4: Zero CTC (should not throw, should not produce negative/NaN) ───
bar('Edge case — zero CTC');
const zeroSlip = computeEmployeePayslip({ id: 'emp-zero', annualCTC: 0 }, mkComponents, mkProfile);
console.log(JSON.stringify(zeroSlip, null, 2));

bar('Sanity checks');
console.log('MK net is finite & positive:', Number.isFinite(mkSlip.netPay) && mkSlip.netPay > 0);
console.log('IN net is finite & positive:', Number.isFinite(inSlip.netPay) && inSlip.netPay > 0);
console.log('Zero-CTC slip has no NaN:', !JSON.stringify(zeroSlip).includes('NaN'));
console.log('Zero-CTC slip net === 0:', zeroSlip.netPay === 0);
