/**
 * One-off generator for src/lib/landing-section-translations.ts
 * Run: node scripts/build-landing-section-translations.mjs
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, '..', 'src', 'lib', 'landing-section-translations.ts');

const en = {};
const mk = {};

function pair(key, enVal, mkVal) {
  en[key] = enVal;
  mk[key] = mkVal;
}

function indexed(prefix, items, mkItems) {
  items.forEach((item, i) => {
    const mkItem = mkItems[i];
    for (const k of Object.keys(item)) {
      pair(`${prefix}.${i}.${k}`, item[k], mkItem[k]);
    }
  });
}

function list(prefix, enList, mkList) {
  enList.forEach((v, i) => pair(`${prefix}.${i}`, v, mkList[i]));
}

// ─── HERO ───────────────────────────────────────────────────────────────────
pair('hero.badge', 'Full-Stack HR & Recruitment Platform', 'Целосна HR и регрутациска платформа');
pair('hero.headline.word0', 'Hire', 'Вработувај');
pair('hero.headline.word1', 'Smarter.', 'попаметно.');
pair('hero.headline.word2', 'Manage', 'Управувај');
pair('hero.headline.word3', 'Better.', 'подобро.');
pair('hero.sub', 'A complete Applicant Tracking System and Human Resource Management System in one unified platform. Built with Next.js 15, React 19, Prisma & PostgreSQL.', 'Комплетен систем за следење на апликанти и систем за управување со човечки ресурси во една обединета платформа. Изградено со Next.js 15, React 19, Prisma и PostgreSQL.');
pair('hero.cta.start', 'Create Workspace', 'Креирај простор');
pair('hero.cta.demo', 'Try Demo', 'Пробај демо');
pair('hero.cta.noSignup', 'No Signup', 'Без регистрација');
list('hero.pill', ['AI-Powered', 'Multi-Tenant', 'EN + MK i18n'], ['Управуван со ВИ', 'Повеќе-клиентски', 'EN + MK i18n']);

// ─── HERO PANELS ────────────────────────────────────────────────────────────
pair('heroPanels.url', 'devlumiq-ats-suite.vercel.app/dashboard', 'devlumiq-ats-suite.vercel.app/dashboard');
pair('heroPanels.ats.title', 'Applicant Tracking', 'Следење на апликанти');
pair('heroPanels.hrms.title', 'HR Management', 'HR управување');
pair('heroPanels.ats.demoLink', 'Try ATS Demo', 'Пробај ATS демо');
pair('heroPanels.hrms.demoLink', 'Try HRMS Demo', 'Пробај HRMS демо');
list('heroPanels.ats.items', [
  'Kanban drag-and-drop pipeline',
  'AI resume parsing & candidate ranking',
  'Interview scheduling & scoring',
  'Email sequences & templates',
  'EN + MK i18n today',
  'Chrome extension for LinkedIn',
], [
  'Kanban pipeline со влечење и пуштање',
  'ВИ парсирање на CV и рангирање на кандидати',
  'Закажување и оценување на интервјуа',
  'Е-пошта секвенци и шаблони',
  'EN + MK i18n денес',
  'Chrome Extension за LinkedIn',
]);
list('heroPanels.hrms.items', [
  'Employee directory & org chart',
  'Attendance, shifts & timesheets',
  'Payroll with CTC & tax declarations',
  'Performance reviews & 360 feedback',
  'Onboarding & offboarding checklists',
  'Training programs & certificates',
], [
  'Директориум на вработени и органограм',
  'Присуство, смени и работни листи',
  'Плата со CTC и даночни декларации',
  'Оценување на перформанси и 360 повратни информации',
  'Контролни листи за воведување и напуштање',
  'Обуки и сертификати',
]);

// ─── HERO TRUSTED BY ─────────────────────────────────────────────────────────
pair('heroTrustedBy.label', 'Built with the technologies you trust', 'Изградено со технологиите на кои им верувате');
list('heroTrustedBy.tech', ['Next.js 15', 'React 19', 'TypeScript', 'Prisma', 'PostgreSQL', 'Tailwind CSS'], ['Next.js 15', 'React 19', 'TypeScript', 'Prisma', 'PostgreSQL', 'Tailwind CSS']);

// ─── HERO FLOATING CARDS ────────────────────────────────────────────────────
pair('heroFloatingCards.ai.title', 'AI Features', 'ВИ функции');
pair('heroFloatingCards.ai.desc', 'Works with or without OpenAI key', 'Работи со или без OpenAI клуч');
list('heroFloatingCards.ai.tags', ['Parse', 'Rank', 'Screen'], ['Парсирај', 'Рангирај', 'Прегледај']);
pair('heroFloatingCards.tenant.title', 'Multi-Tenant', 'Повеќе-клиентски');
pair('heroFloatingCards.tenant.desc', 'Full company isolation', 'Целосна изолација по компанија');
pair('heroFloatingCards.tenant.sub', 'SaaS-ready architecture', 'SaaS архитектура подготвена за продукција');
pair('heroFloatingCards.i18n.title', 'i18n Ready', 'i18n подготвено');
pair('heroFloatingCards.i18n.desc', 'Multi-language support', 'Поддршка за повеќе јазици');
pair('heroFloatingCards.i18n.langs', 'EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU', 'EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU');

// ─── STATS ──────────────────────────────────────────────────────────────────
indexed('stats', [
  { suffix: '+', label: 'Prisma Database Models' },
  { suffix: '+', label: 'HRMS Modules' },
  { suffix: '', label: 'UI Languages (EN + MK)' },
  { suffix: '+', label: 'API Endpoints' },
], [
  { suffix: '+', label: 'Prisma модели во база' },
  { suffix: '+', label: 'HRMS модули' },
  { suffix: '', label: 'UI јазици (EN + MK)' },
  { suffix: '+', label: 'API крајни точки' },
]);

// ─── PRODUCT SHOWCASE ─────────────────────────────────────────────────────────
pair('productShowcase.badge', 'Two Powerful Platforms', 'Две моќни платформи');
pair('productShowcase.title', 'Everything You Need.', 'Сè што ти треба.');
pair('productShowcase.titleHighlight', 'One Suite.', 'Еден Suite.');
pair('productShowcase.sub', 'A full-featured Applicant Tracking System and Human Resource Management System — each powerful on its own, unstoppable together.', 'Целосен ATS и HRMS — секој моќен сам за себе, непобедливи заедно.');
pair('productShowcase.tab.ats', 'Recruitment', 'Регрутација');
pair('productShowcase.tab.atsFull', 'ATS —', 'ATS —');
pair('productShowcase.tab.hrms', 'People Ops', 'Операции со луѓе');
pair('productShowcase.tab.hrmsFull', 'HRMS —', 'HRMS —');

const psAtsFeatures = [
  { title: 'Kanban Pipeline', desc: 'Drag-and-drop candidate pipeline with real-time stage changes persisted to the database' },
  { title: 'AI-Powered Tools', desc: 'Resume parsing, candidate ranking, screening, JD generation & email drafting — with or without OpenAI' },
  { title: 'Interview Calendar', desc: 'FullCalendar scheduling UI — Google/Outlook two-way sync is on the roadmap' },
  { title: 'Multi-Language Support', desc: 'English and Macedonian (mk) UI locales today, with translation packs in the codebase for future languages' },
  { title: 'Chrome Extension', desc: 'Import LinkedIn profiles directly into your candidate database with one click' },
  { title: 'Email Automation', desc: 'Sequences, templates with variable substitution, and automated drip campaigns' },
  { title: 'Careers Portal', desc: 'Branded public careers page with custom application forms and social sharing' },
  { title: 'Analytics & Reports', desc: 'Pipeline metrics, time-to-hire, source quality analytics with PDF/Excel export' },
];
const psAtsFeaturesMk = [
  { title: 'Kanban Pipeline', desc: 'Pipeline на кандидати со влечење и пуштање; промени на фази во реално време се зачувани во базата' },
  { title: 'ВИ алатки', desc: 'Парсирање на CV, рангирање, преглед, генерирање на опис на работа и нацрт на е-пошта — со или без OpenAI' },
  { title: 'Календар за интервјуа', desc: 'FullCalendar UI за закажување — двонасочна синхронизација со Google/Outlook е на патната карта' },
  { title: 'Поддршка за повеќе јазици', desc: 'Англиски и македонски (mk) UI локали денес, со пакети за превод во codebase за идни јазици' },
  { title: 'Chrome Extension', desc: 'Увези LinkedIn профили директно во базата на кандидати со еден клик' },
  { title: 'Автоматизација на е-пошта', desc: 'Секвенци, шаблони со замена на променливи и автоматизирани drip кампањи' },
  { title: 'Портал за кариера', desc: 'Брендирана јавна страница за кариера со прилагодени форми за апликација и споделување на социјални мрежи' },
  { title: 'Аналитика и извештаи', desc: 'Метрики на pipeline, време до вработување, квалитет на извори со PDF/Excel извоз' },
];
indexed('productShowcase.ats.features', psAtsFeatures, psAtsFeaturesMk);

const psHrmsFeatures = [
  { title: 'Employee Directory', desc: 'Complete profiles, org chart, department/designation management and advanced search' },
  { title: 'Attendance & Timesheets', desc: 'Daily check-in/out, shift management, weekly timesheet submission and approval workflows' },
  { title: 'Leave Management', desc: 'Leave types, balance tracking, multi-level approvals, calendar view and carry-forward rules' },
  { title: 'Payroll & Tax', desc: 'CTC breakdown, salary structures, payslip generation, 80C/HRA/LTA/TDS tax declarations' },
  { title: 'Performance Reviews', desc: 'Scheduled reviews, ratings, 360-degree feedback, goal tracking and calibration' },
  { title: 'Onboarding & Offboarding', desc: 'Checklists, task tracking, buddy assignment and orientation scheduling for joiners and leavers' },
  { title: 'Training Programs', desc: 'Training catalogue, enrollments, attendance tracking, certificates and feedback' },
  { title: 'Expenses & Benefits', desc: 'Expense claims with approval workflows, benefit plans, and compensation reviews' },
];
const psHrmsFeaturesMk = [
  { title: 'Директориум на вработени', desc: 'Целосни профили, органограм, управување со оддели/називи и напредно пребарување' },
  { title: 'Присуство и работни листи', desc: 'Дневно пријавување/одјавување, управување со смени, неделно поднесување на работни листи и workflow за одобрување' },
  { title: 'Управување со отсуство', desc: 'Типови отсуство, следење на салда, повеќестепено одобрување, календар и правила за пренос' },
  { title: 'Плата и даноци', desc: 'CTC разбивка, структури на плата, генерирање на платни ливчиња, даночни декларации 80C/HRA/LTA/TDS' },
  { title: 'Оценување на перформанси', desc: 'Закажани прегледи, оцени, 360 повратни информации, следење на цели и калибрација' },
  { title: 'Воведување и напуштање', desc: 'Контролни листи, следење на задачи, доделување buddy и ориентација за нови и заминати вработени' },
  { title: 'Обуки', desc: 'Каталог на обуки, пријави, следење на присуство, сертификати и повратни информации' },
  { title: 'Трошоци и бенефиции', desc: 'Барања за трошоци со workflow за одобрување, планови за бенефиции и преглед на компензации' },
];
indexed('productShowcase.hrms.features', psHrmsFeatures, psHrmsFeaturesMk);

list('productShowcase.ats.extras', ['WhatsApp (stub)', 'Background Checks (stub)', 'Referral Program', 'E-Signatures (stub)', 'Skill Assessments', 'Webhooks & API', 'Zapier (stub)', 'Job Boards (planned)'], ['WhatsApp (stub)', 'Проверки на позадина (stub)', 'Програма за препораки', 'Е-потписи (stub)', 'Проценки на вештини', 'Webhooks и API', 'Zapier (stub)', 'Огласни табли (планирано)']);
list('productShowcase.hrms.extras', ['Asset Management', 'Help Desk', 'Surveys', 'Document Templates', 'Announcements', 'Audit Logs', 'Internal Job Postings', 'Company Calendar'], ['Управување со средства', 'Help Desk', 'Анкети', 'Шаблони за документи', 'Објави', 'Дневници на ревизија', 'Внатрешни огласи за работа', 'Календар на компанијата']);

import { addSectionsA } from './landing-section-data-a.mjs';
import { addSectionsB } from './landing-section-data-b.mjs';
import { addPages } from './landing-section-data-c.mjs';

const helpers = { pair, indexed, list };
addSectionsA(en, mk, helpers);
addSectionsB(en, mk, helpers);
addPages(en, mk, helpers);

function escapeTs(s) {
  const str = String(s);
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

function serialize(obj) {
  const lines = Object.entries(obj)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `  '${k}': '${escapeTs(v)}',`);
  return lines.join('\n');
}

const output = `/**
 * User-facing strings from landing sections (src/app/sections/*) and marketing pages.
 * Key naming: section.prefix — e.g. hero.badge, stats.0.label, faq.items.0.q
 */

export const landingSectionEn: Record<string, string> = {
${serialize(en)}
};

export const landingSectionMk: Record<string, string> = {
${serialize(mk)}
};
`;

writeFileSync(outPath, output, 'utf8');
console.log(`Wrote ${outPath}`);
console.log(`Keys: ${Object.keys(en).length} (en), ${Object.keys(mk).length} (mk)`);
