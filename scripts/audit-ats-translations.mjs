/**
 * Quick audit: check missing keys for all non-EN locales in ATS
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const content = fs.readFileSync(path.resolve(__dirname, '../ats/src/lib/translations.ts'), 'utf-8');

const locales = ['mk', 'ar', 'es', 'fr', 'de', 'pt', 'hi', 'zh', 'ja', 'ru'];

function extractKeys(content, localeName) {
  const regex = new RegExp(`const\\s+${localeName}\\s*:\\s*Record<string,\\s*string>\\s*=\\s*\\{`);
  const match = content.match(regex);
  if (!match) return null;
  const start = match.index + match[0].length;
  let depth = 1, end = start;
  while (depth > 0 && end < content.length) {
    const c = content[end];
    if (c === '{') depth++;
    else if (c === '}') depth--;
    end++;
  }
  const body = content.substring(start, end - 1);
  const keys = new Set();
  const keyRegex = /'([^']+)'\s*:/g;
  let m;
  while ((m = keyRegex.exec(body)) !== null) keys.add(m[1]);
  return keys;
}

const enKeys = extractKeys(content, 'en');
if (!enKeys) { console.error('Could not find en keys'); process.exit(1); }

console.log(`English keys: ${enKeys.size}\n`);

for (const loc of locales) {
  const targetKeys = extractKeys(content, loc);
  if (!targetKeys) { console.log(`${loc}: Could not find locale block`); continue; }
  const missing = [...enKeys].filter(k => !targetKeys.has(k));
  const hasEnglishFallback = [...targetKeys].filter(k => {
    return false; // We'll just report count
  });
  console.log(`${loc}: ${targetKeys.size} keys, ${missing.length} missing${missing.length > 0 ? ' — NEEDS FIX' : ' ✓'}`);
  if (missing.length > 0 && missing.length <= 10) {
    missing.forEach(k => console.log(`   MISSING: ${k}`));
  }
}

console.log('\nDone.');
