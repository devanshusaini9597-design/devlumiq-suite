/**
 * Script to fill missing translation keys in src/lib/landing-section-translations.ts
 * For a given locale, it copies missing keys from English (en) as fallback.
 * 
 * Usage: node scripts/fill-landing-section-translations.mjs <locale>
 * Example: node scripts/fill-landing-section-translations.mjs mk
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filePath = path.resolve(__dirname, '../src/lib/landing-section-translations.ts');

// Read the file
let content = fs.readFileSync(filePath, 'utf-8');

// Get the target locale from command line args
const targetLocale = process.argv[2];
if (!targetLocale || targetLocale === 'en') {
  console.error('Usage: node scripts/fill-landing-section-translations.mjs <locale>');
  console.error('Example: node scripts/fill-landing-section-translations.mjs mk');
  process.exit(1);
}

const constName = `landingSection${targetLocale.charAt(0).toUpperCase()}${targetLocale.slice(1)}`;
const enName = 'landingSectionEn';

// Extract English keys
function extractKeys(content, name) {
  const regex = new RegExp(`export const ${name}[\\s\\S]*?(?=export const landingSection|$)`);
  const match = content.match(regex);
  if (!match) return null;
  const keys = {};
  const lineRegex = /'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = lineRegex.exec(match[0])) !== null) {
    keys[m[1]] = m[2];
  }
  return keys;
}

const enKeys = extractKeys(content, enName);
const targetKeys = extractKeys(content, constName);

if (!enKeys) { console.error('Could not parse English keys'); process.exit(1); }
if (!targetKeys) { console.error(`Could not parse ${constName} keys`); process.exit(1); }

const targetKeySet = new Set(Object.keys(targetKeys));
const missingKeys = Object.keys(enKeys).filter(key => !targetKeySet.has(key));

console.log(`\n=== Landing Section Translations: ${targetLocale.toUpperCase()} ===`);
console.log(`English keys: ${Object.keys(enKeys).length}`);
console.log(`${targetLocale} keys: ${Object.keys(targetKeys).length}`);
console.log(`Missing keys to fill: ${missingKeys.length}`);

if (missingKeys.length === 0) {
  console.log('✓ No missing keys! All translations are complete.');
  process.exit(0);
}

// Show sample of missing keys
console.log('\nSample of missing keys (first 20):');
missingKeys.slice(0, 20).forEach(key => {
  console.log(`  '${key}': '${enKeys[key]}'`);
});

if (missingKeys.length > 20) {
  console.log(`  ... and ${missingKeys.length - 20} more`);
}

// Build the replacement string - find the target const block and append missing keys
// We'll add them right before the closing of the object
const searchStr = `export const ${constName}: Record<string, string> = {`;
const startIdx = content.indexOf(searchStr);
if (startIdx === -1) { console.error('Could not find target const'); process.exit(1); }

// Find the end of the object
let braceDepth = 0;
let objStart = content.indexOf('{', startIdx);
let objEnd = objStart;
for (let i = objStart; i < content.length; i++) {
  if (content[i] === '{') braceDepth++;
  else if (content[i] === '}') {
    braceDepth--;
    if (braceDepth === 0) { objEnd = i; break; }
  }
}

const beforeObj = content.substring(0, objEnd);
const afterObj = content.substring(objEnd);

// Insert missing keys before the closing brace
const missingBlock = '\n' + missingKeys.map(key => `  '${key}': '${enKeys[key]}'`).join(',\n') + '\n';

content = beforeObj + missingBlock + afterObj;

// Write back
fs.writeFileSync(filePath, content, 'utf-8');

console.log(`\n✓ Successfully filled ${missingKeys.length} missing keys for "${targetLocale}"`);
console.log(`  File updated: ${filePath}`);
