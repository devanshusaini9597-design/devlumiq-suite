/**
 * Deeper audit: detect which keys in non-EN locale blocks still have English values.
 * Also translate them properly.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fp = path.resolve(__dirname, '../ats/src/lib/translations.ts');
const content = fs.readFileSync(fp, 'utf-8');

const locales = ['mk', 'ar', 'es', 'fr', 'de', 'pt', 'hi', 'zh', 'ja', 'ru'];

function extractPairs(content, localeName) {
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
  const pairs = {};
  const lineRegex = /'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = lineRegex.exec(body)) !== null) {
    pairs[m[1]] = m[2];
  }
  return { start, end: end - 1, pairs, body };
}

const enPairs = extractPairs(content, 'en');
if (!enPairs) { console.error('Could not find en'); process.exit(1); }
const enMap = enPairs.pairs;

console.log(`English has ${Object.keys(enMap).length} keys\n`);

for (const loc of locales) {
  const target = extractPairs(content, loc);
  if (!target) { console.log(`${loc}: could not parse`); continue; }
  
  // Count keys where the value is identical to the English value (suggesting untranslated fallback)
  const sameAsEnglish = [];
  for (const [k, v] of Object.entries(target.pairs)) {
    if (enMap[k] === v) {
      sameAsEnglish.push(k);
    }
  }
  
  // Also find "Keys added v9" section entries which are likely English fallbacks
  const v9SectionStarts = target.body.match(/\/\/ ── Keys added v9.*──/);
  
  console.log(`${loc}: ${Object.keys(target.pairs).length} total, ${sameAsEnglish.length} values identical to English`);
  if (sameAsEnglish.length > 0 && sameAsEnglish.length <= 25) {
    sameAsEnglish.forEach(k => console.log(`   SAME: ${k}`));
  }
  if (sameAsEnglish.length > 25) {
    sameAsEnglish.slice(0, 25).forEach(k => console.log(`   SAME: ${k}`));
    console.log(`   ... and ${sameAsEnglish.length - 25} more`);
  }
}
