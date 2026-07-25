/**
 * Sync cleaned English marketing strings to all locales.
 * Prevents broken mixed-language strings after bulk regex cleanup.
 */
const fs = require('fs');
const path = require('path');

const FILES = [
  'hrms/src/lib/translations.ts',
  'ats/src/lib/translations.ts',
];

const MARKETING_KEYS = [
  'nav.mega.tagline',
  'footer.heroDesc',
  'footer.headlineAccent',
  'footer.newsletter.desc',
  'footer.stat1.label',
  'footer.stat2.label',
  'footer.stat3.label',
  'footer.stat4.label',
  'footer.award.title',
  'footer.award.sub',
  'hero.socialProof',
  'home.trustedBy',
  'home.join500',
  'home.testimonialsTitle',
  'home.testimonialsDesc',
  'home.test1Quote',
  'home.test1Author',
  'home.test1Role',
  'home.test2Quote',
  'home.test2Author',
  'home.test2Role',
  'home.test3Quote',
  'home.test3Author',
  'home.test3Role',
  'home.save40Time',
  'home.save40Desc',
  'home.higherEngagement',
  'home.higherEngagementDesc',
  'home.support24',
  'home.support24Desc',
  'cta.defaultSubtitle',
  'resources.subscribeDesc',
  'customers.hero.desc',
  'customers.cta.subtitle',
  'customers.stat1.label',
  'customers.stat3.label',
  'customers.stat4.label',
  'customers.stories.title',
  'customers.stories.subtitle',
  'customers.testimonials.badge',
  'customers.trust.title',
  'customers.trust.subtitle',
  'customers.trust.g2',
  'customers.trust.g2sub',
  'customers.trust.capterra',
  'customers.trust.capterrasub',
  'customers.trust.producthunt',
  'customers.trust.phsub',
  'enterprise.hero.desc',
  'enterprise.stat1',
  'enterprise.stat1.label',
  'enterprise.stat2',
  'enterprise.stat2.label',
  'enterprise.stat3',
  'enterprise.stat3.label',
  'enterprise.stat4',
  'enterprise.stat4.label',
  'enterprise.trusted',
  'enterprise.f1.desc',
  'enterprise.f3.desc',
  'enterprise.f6.desc',
  'enterprise.t1.quote',
  'enterprise.t1.author',
  'enterprise.t1.role',
  'enterprise.t1.company',
  'enterprise.t1.metric',
  'enterprise.t1.metricLabel',
  'enterprise.t2.quote',
  'enterprise.t2.author',
  'enterprise.t2.role',
  'enterprise.t2.company',
  'enterprise.t2.metric',
  'enterprise.t2.metricLabel',
  'enterprise.t3.quote',
  'enterprise.t3.author',
  'enterprise.t3.company',
  'enterprise.t3.metric',
  'enterprise.t3.metricLabel',
  'enterprise.compare.us',
  'ai.trust.label',
  'customers.hero.title',
  'enterprise.testimonials.title',
  'about.team1Bio',
];

function parseLocaleBlock(block) {
  const map = {};
  const re = /'((?:\\'|[^'])*)':\s*'((?:\\'|[^'])*)'/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    map[m[1]] = m[2];
  }
  return map;
}

function escapeForTs(str) {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function replaceKeyInBlock(block, key, value) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedVal = escapeForTs(value);
  const re = new RegExp(`'${escapedKey}':\\s*'(?:\\\\'|[^'])*'`);
  if (re.test(block)) {
    return block.replace(re, `'${key}': '${escapedVal}'`);
  }
  return block;
}

const root = path.join(__dirname, '..');

for (const rel of FILES) {
  const filePath = path.join(root, rel);
  let content = fs.readFileSync(filePath, 'utf8');

  const localeNames = [...content.matchAll(/^const ([a-z]{2}): Record<string, string> = \{/gm)].map((m) => m[1]);
  const blocks = {};
  for (const loc of localeNames) {
    const start = content.indexOf(`const ${loc}: Record<string, string> = {`);
    const end = content.indexOf('\n};', start);
    blocks[loc] = content.slice(start, end + 3);
  }

  const enValues = parseLocaleBlock(blocks.en);
  let changes = 0;

  for (const loc of localeNames) {
    if (loc === 'en') continue;
    let block = blocks[loc];
    for (const key of MARKETING_KEYS) {
      const enVal = enValues[key];
      if (!enVal) continue;
      const before = block;
      block = replaceKeyInBlock(block, key, enVal);
      if (block !== before) changes++;
    }
    content = content.replace(blocks[loc], block);
    blocks[loc] = block;
  }

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`✓ ${rel}: synced ${changes} locale key values from EN`);
}

console.log('Done.');
