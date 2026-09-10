/**
 * Script to fill missing translation keys in hrms/src/lib/translations.ts
 * For a given locale, it copies missing keys from English (en) as fallback.
 * 
 * Usage: node scripts/fill-hrms-translations.mjs <locale>
 * Example: node scripts/fill-hrms-translations.mjs ar
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const translationsPath = path.resolve(__dirname, '../hrms/src/lib/translations.ts');

// Read the file
let content = fs.readFileSync(translationsPath, 'utf-8');

// Get the target locale from command line args
const targetLocale = process.argv[2];
if (!targetLocale || targetLocale === 'en') {
  console.error('Usage: node scripts/fill-hrms-translations.mjs <locale>');
  console.error('Example: node scripts/fill-hrms-translations.mjs ar');
  process.exit(1);
}

// Parse the English translations object
function extractTranslationObject(content, localeName) {
  // Find the locale object definition
  const regex = new RegExp(`const\\s+${localeName}\\s*:\\s*Record<string,\\s*string>\\s*=\\s*\\{`);
  const match = content.match(regex);
  if (!match) {
    console.error(`Could not find locale object for "${localeName}"`);
    return null;
  }

  const startIndex = match.index + match[0].length;
  let depth = 1;
  let endIndex = startIndex;
  while (depth > 0 && endIndex < content.length) {
    const char = content[endIndex];
    if (char === '{') depth++;
    else if (char === '}') depth--;
    endIndex++;
  }

  const objectStr = content.substring(startIndex, endIndex - 1);
  
  // Parse key-value pairs
  const pairs = {};
  const lineRegex = /'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
  let lineMatch;
  while ((lineMatch = lineRegex.exec(objectStr)) !== null) {
    pairs[lineMatch[1]] = lineMatch[2];
  }

  return { startIndex, endIndex: endIndex - 1, pairs, objectStr };
}

// Extract English translations
const enResult = extractTranslationObject(content, 'en');
if (!enResult) {
  console.error('Could not parse English translations');
  process.exit(1);
}

// Extract target locale translations
const targetResult = extractTranslationObject(content, targetLocale);
if (!targetResult) {
  console.error(`Could not parse ${targetLocale} translations`);
  process.exit(1);
}

const enKeys = Object.keys(enResult.pairs);
const targetKeys = new Set(Object.keys(targetResult.pairs));

// Find missing keys
const missingKeys = enKeys.filter(key => !targetKeys.has(key));

console.log(`\n=== HRMS Translations: ${targetLocale.toUpperCase()} ===`);
console.log(`English keys: ${enKeys.length}`);
console.log(`${targetLocale} keys: ${targetKeys.size}`);
console.log(`Missing keys to fill: ${missingKeys.length}`);

if (missingKeys.length === 0) {
  console.log('✓ No missing keys! All translations are complete.');
  process.exit(0);
}

// Show sample of missing keys
console.log('\nSample of missing keys (first 20):');
missingKeys.slice(0, 20).forEach(key => {
  console.log(`  '${key}': '${enResult.pairs[key]}'`);
});

if (missingKeys.length > 20) {
  console.log(`  ... and ${missingKeys.length - 20} more`);
}

// Build the new object string with missing keys appended
const newObjectStr = targetResult.objectStr.trimEnd() + 
  (targetResult.objectStr.trimEnd().endsWith(',') ? '' : ',') + '\n' +
  missingKeys.map(key => `  '${key}': '${enResult.pairs[key]}'`).join(',\n') + '\n';

// Replace in content
const before = content.substring(0, targetResult.startIndex);
const after = content.substring(targetResult.endIndex);
content = before + newObjectStr + after;

// Write back
fs.writeFileSync(translationsPath, content, 'utf-8');

console.log(`\n✓ Successfully filled ${missingKeys.length} missing keys for "${targetLocale}"`);
console.log(`  File updated: ${translationsPath}`);
