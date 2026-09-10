import fs from 'fs';

const content = fs.readFileSync('ats/src/lib/translations.ts', 'utf-8');

function extractPairs(content, locale) {
  const re = new RegExp(`const\\s+${locale}\\s*:\\s*Record<string,\\s*string>\\s*=\\s*\\{`);
  const match = content.match(re);
  if (!match) return null;
  const start = match.index + match[0].length;
  let depth = 1, end = start;
  while (depth > 0 && end < content.length) {
    if (content[end] === '{') depth++;
    else if (content[end] === '}') depth--;
    end++;
  }
  const body = content.substring(start, end - 1);
  const pairs = {};
  const pairRe = /'([^']+)'\s*:\s*'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = pairRe.exec(body)) !== null) pairs[m[1]] = m[2];
  return pairs;
}

const en = extractPairs(content, 'en');
const ja = extractPairs(content, 'ja');

const remaining = [];
for (const [k, v] of Object.entries(ja)) {
  if (en[k] === v) remaining.push(k);
}
console.log('Remaining English in ja:', remaining.length);
remaining.forEach(k => console.log(k));

