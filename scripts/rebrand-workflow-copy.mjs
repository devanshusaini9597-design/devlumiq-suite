#!/usr/bin/env node
/**
 * One-shot Workflow rebrand of user-facing copy (translations, emails, docs URLs).
 * Does not touch product.ts regexes (those still rewrite any leftover at runtime).
 * Does not touch demo login identities (demo.devlumiq.com) used only when demo is on.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const files = [
  'ats/src/lib/translations.ts',
  'hrms/src/lib/translations.ts',
  'src/lib/landing-section-translations.ts',
  'src/lib/demo-blog-posts.js',
  'src/lib/demo-blog-posts-mk.js',
  'scripts/generate-all-ats-translations.mjs',
  'src/lib/integrations-framework.ts',
  'src/lib/i18n.ts',
  'ats/public/sw.js',
  'ats/public/careers-chatbot.js',
];

function rebrand(text) {
  return text
    .replace(/DevLumiq Suite/g, 'Workflow')
    .replace(/support@devlumiq\.com/gi, 'admin@workflow.mk')
    .replace(/privacy@devlumiq\.com/gi, 'admin@workflow.mk')
    .replace(/hello@devlumiq\.com/gi, 'admin@workflow.mk')
    .replace(/tax-help@devlumiq\.com/gi, 'admin@workflow.mk')
    .replace(/noreply@devlumiq\.com/gi, 'admin@workflow.mk')
    .replace(/careers@devlumiq\.com/gi, 'admin@workflow.mk')
    .replace(/https:\/\/docs\.devlumiq\.com/gi, 'https://workflow.mk/docs')
    .replace(/https:\/\/hr\.devlumiq\.com/gi, 'https://hr.workflow.mk')
    .replace(/https:\/\/ats\.devlumiq\.com/gi, 'https://ats.workflow.mk')
    .replace(/https:\/\/www\.devlumiq\.com/gi, 'https://workflow.mk')
    .replace(/https:\/\/devlumiq\.com/gi, 'https://workflow.mk')
    .replace(/app\.devlumiq/gi, 'workflow.mk')
    .replace(/DevLumiq/g, 'Workflow')
    .replace(/whyWorkflow\./g, 'whyDevLumiq.')
    .replace(/devlumiq-landing-locale/g, 'workflow-landing-locale')
    .replace(/devlumiq-suite-ats-v1/g, 'workflow-ats-v2');
}

let changed = 0;
for (const rel of files) {
  const p = join(root, rel);
  const before = readFileSync(p, 'utf8');
  const after = rebrand(before);
  if (after !== before) {
    writeFileSync(p, after);
    changed += 1;
    console.log('updated', rel);
  } else {
    console.log('unchanged', rel);
  }
}
console.log(`rebranded ${changed}/${files.length} files`);
