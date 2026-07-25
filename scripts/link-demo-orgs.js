#!/usr/bin/env node
/**
 * Links ATS demo org (slug: devlumiq-demo) ↔ HRMS demo org (slug: devlumiq-demo)
 */
const { execSync } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');

function main() {
  console.log('\n➤ Linking demo ATS ↔ HRMS organizations...');
  try {
    const atsOrgId = execSync('node scripts/get-demo-org-id.js', {
      cwd: path.join(root, 'ats'),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();

    const linked = execSync(`node scripts/link-demo-org.js ${atsOrgId}`, {
      cwd: path.join(root, 'hrms'),
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();

    const org = JSON.parse(linked);
    console.log(`  ✓ HRMS "${org.name}" linked to ATS org ${atsOrgId}`);
  } catch (e) {
    const msg = (e.stderr || e.stdout || e.message || '').toString();
    if (msg.includes('exit code 2') || msg.includes('Record to update not found')) {
      console.log('  ⏭  Demo orgs not found — skip linking (run seeds first)');
      return;
    }
    console.warn('  ⚠  Could not link demo orgs:', msg.slice(0, 300));
  }
}

main();
