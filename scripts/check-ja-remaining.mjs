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

const remaining = Object.entries(ja).filter(([k, v]) => en[k] === v).map(([k]) => k);
console.log('Total remaining English in ja:', remaining.length);

const brands = ['checkr.name','docusign.name','indeed.name','glassdoor.name','googleCalendar.name','slack.name','zoom.name','gmail.name','zapier.name','webhooks.name','api.name','features.graphql','brandName','passwordPlaceholder','brand','placeholder','award.sub'];
const faqs = ['faq.','bgChecks.','bgcheck.'];

const brandKeys = remaining.filter(k => brands.some(b => k.includes(b)));
const faqKeys = remaining.filter(k => faqs.some(f => k.startsWith(f)));
const others = remaining.filter(k => !brandKeys.includes(k) && !faqKeys.includes(k));

console.log('\nBrand/tech names (keeping English):', brandKeys.length);
brandKeys.forEach(k => console.log('  OK:', k));

console.log('\nFAQ/BG check keys (keeping English):', faqKeys.length);
faqKeys.forEach(k => console.log('  OK:', k));

console.log('\nKeys needing Japanese translation:', others.length);
if (others.length > 0) {
  others.forEach(k => console.log('  NEEDS:', k, '=', en[k]));
} else {
  console.log('  ✓ None! All remaining English values are intentional.');
}
