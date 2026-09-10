/**
 * Script to fill missing translation keys in src/lib/landing-translations.ts
 * For non-EN base locale objects, it copies missing keys from baseEn as fallback.
 * 
 * Usage: node scripts/fill-landing-base-translations.mjs <locale>
 * Example: node scripts/fill-landing-base-translations.mjs ar
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filePath = path.resolve(__dirname, '../src/lib/landing-translations.ts');

// Read the file
let content = fs.readFileSync(filePath, 'utf-8');

// Get the target locale from command line args
const targetLocale = process.argv[2];
if (!targetLocale || targetLocale === 'en') {
  console.error('Usage: node scripts/fill-landing-base-translations.mjs <locale>');
  console.error('Example: node scripts/fill-landing-base-translations.mjs ar');
  process.exit(1);
}

const constName = `base${targetLocale.charAt(0).toUpperCase()}${targetLocale.slice(1)}`;
const enName = 'baseEn';

// Extract keys from a const block
function extractKeys(content, name) {
  const regex = new RegExp(`const\\s+${name}\\s*:\\s*TranslationMap\\s*=\\s*\\{`);
  const match = content.match(regex);
  if (!match) return null;
  
  let braceDepth = 0;
  let objStart = content.indexOf('{', match.index + match[0].length - 1);
  let objEnd = objStart;
  for (let i = objStart; i < content.length; i++) {
    if (content[i] === '{') braceDepth++;
    else if (content[i] === '}') {
      braceDepth--;
      if (braceDepth === 0) { objEnd = i; break; }
    }
  }
  
  const objStr = content.substring(objStart + 1, objEnd);
  const keys = {};
  const lineRegex = /'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = lineRegex.exec(objStr)) !== null) {
    keys[m[1]] = m[2];
  }
  return { objStart, objEnd, keys, objStr };
}

const enResult = extractKeys(content, enName);
const targetResult = extractKeys(content, constName);

if (!enResult) { console.error('Could not parse baseEn'); process.exit(1); }
if (!targetResult) { console.error(`Could not parse ${constName}`); process.exit(1); }

const targetKeySet = new Set(Object.keys(targetResult.keys));
const missingKeys = Object.keys(enResult.keys).filter(key => !targetKeySet.has(key));

console.log(`\n=== Landing Base Translations: ${targetLocale.toUpperCase()} ===`);
console.log(`baseEn keys: ${Object.keys(enResult.keys).length}`);
console.log(`${constName} keys: ${Object.keys(targetResult.keys).length}`);
console.log(`Missing keys to fill: ${missingKeys.length}`);

if (missingKeys.length === 0) {
  console.log('✓ No missing keys! All translations are complete.');
  process.exit(0);
}

// Show sample of missing keys
console.log('\nMissing keys (first 20):');
missingKeys.slice(0, 20).forEach(key => {
  console.log(`  '${key}': '${enResult.keys[key]}'`);
});

if (missingKeys.length > 20) {
  console.log(`  ... and ${missingKeys.length - 20} more`);
}

// Build the new object string with missing keys appended
const newObjectStr = targetResult.objStr.trimEnd() + 
  (targetResult.objStr.trimEnd().endsWith(',') || targetResult.objStr.trimEnd().endsWith('\n') ? '' : ',') + '\n' +
  missingKeys.map(key => `  '${key}': '${enResult.keys[key]}'`).join(',\n') + '\n';

// Replace in content
const before = content.substring(0, targetResult.objStart + 1);
const after = content.substring(targetResult.objEnd);
content = before + newObjectStr + after;

// Write back
fs.writeFileSync(filePath, content, 'utf-8');

console.log(`\n✓ Successfully filled ${missingKeys.length} missing keys for "${constName}"`);
console.log(`  File updated: ${filePath}`);
