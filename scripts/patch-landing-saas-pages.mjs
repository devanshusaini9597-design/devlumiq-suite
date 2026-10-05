/**
 * Rewrite leftover storefront copy (About, Careers, Contact, unused license FAQs).
 * Run: node scripts/patch-landing-saas-pages.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'src/lib/landing-section-translations.ts');

const EXPORTS = {
  en: 'landingSectionEn',
  mk: 'landingSectionMk',
  ar: 'landingSectionAr',
  es: 'landingSectionEs',
  fr: 'landingSectionFr',
  de: 'landingSectionDe',
  pt: 'landingSectionPt',
  hi: 'landingSectionHi',
  zh: 'landingSectionZh',
  ja: 'landingSectionJa',
  ru: 'landingSectionRu',
};

function escapeTs(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function setQuotedValue(block, key, value) {
  const prefix = `  '${key}': `;
  const i = block.indexOf(prefix);
  const quoted = `'${escapeTs(value)}'`;
  if (i === -1) {
    const close = block.lastIndexOf('};');
    if (close === -1) return { block, ok: false };
    let head = block.slice(0, close).trimEnd();
    if (!head.endsWith(',')) head += ',';
    const tail = block.slice(close + 2);
    return { block: `${head}\n  '${key}': ${quoted},\n};${tail}`, ok: true };
  }
  let j = i + prefix.length;
  const q = block[j];
  if (q !== "'" && q !== '"') return { block, ok: false };
  j += 1;
  while (j < block.length) {
    if (block[j] === '\\') {
      j += 2;
      continue;
    }
    if (block[j] === q) break;
    j += 1;
  }
  return { block: `${block.slice(0, i)}${prefix}${quoted}${block.slice(j + 1)}`, ok: true };
}

const T = {};

T.en = {
  'aboutPage.badge': 'About Workflow',
  'aboutPage.cta.contact': 'Contact us',
  'aboutPage.cta.start': 'Create workspace',
  'aboutPage.cta.sub': 'Register your company, then open ATS and HRMS from the portal. Questions: hello@workflow.mk.',
  'aboutPage.cta.title': 'Ready to run hiring',
  'aboutPage.cta.titleHighlight': 'and HR together?',
  'aboutPage.mission.badge': 'Our mission',
  'aboutPage.mission.desc': 'Workflow is a hosted ATS + HRMS for companies. Recruit, hire, and manage people in one workspace at workflow.mk — without buying source code or running your own servers.',
  'aboutPage.mission.items.0': 'One signup for ATS, HRMS, and the company portal',
  'aboutPage.mission.items.1': 'Your company data is isolated from other customers',
  'aboutPage.mission.items.2': 'Hosted in production at workflow.mk, ats.workflow.mk, and hr.workflow.mk',
  'aboutPage.mission.items.3': 'Start free, then upgrade seats and modules when you need them',
  'aboutPage.mission.items.4': 'Macedonian and English, plus more languages in the switcher',
  'aboutPage.mission.title': 'Built for',
  'aboutPage.mission.titleHighlight': 'your company',
  'aboutPage.stats.0.label': 'Products',
  'aboutPage.stats.0.sub': 'ATS + HRMS',
  'aboutPage.stats.0.value': '2',
  'aboutPage.stats.1.label': 'Signup',
  'aboutPage.stats.1.sub': 'One company workspace',
  'aboutPage.stats.1.value': '1',
  'aboutPage.stats.2.label': 'Apps',
  'aboutPage.stats.2.sub': 'Portal, ATS, HR',
  'aboutPage.stats.2.value': '3',
  'aboutPage.stats.3.label': 'Languages',
  'aboutPage.stats.3.sub': 'Site and apps',
  'aboutPage.stats.3.value': '11',
  'aboutPage.sub': 'Workflow is the hosted hiring and people platform for companies in North Macedonia and beyond. Create a workspace, recruit in ATS, and run HR in HRMS — one login, one company.',
  'aboutPage.title': 'Hiring and HR,',
  'aboutPage.titleHighlight': 'in one place.',
  'aboutPage.values.0.desc': 'Jobs, pipeline, interviews, and hire sync into HR — built for daily recruiting work, not a source-code kit.',
  'aboutPage.values.0.title': 'Recruiting that ships',
  'aboutPage.values.1.desc': 'Tenant isolation, HTTPS, session cookies, and role-based access so each company only sees its own people data.',
  'aboutPage.values.1.title': 'Security by design',
  'aboutPage.values.2.desc': 'Register, invite the team from the portal, and open ATS or HRMS. Upgrade when you need more seats or modules.',
  'aboutPage.values.2.title': 'Live in minutes',
  'aboutPage.values.3.desc': 'We operate the hosted service so your HR team can focus on people, not servers or zip downloads.',
  'aboutPage.values.3.title': 'Operated for you',
  'aboutPage.values.sub': 'Principles we use while we host ATS and HRMS for customer companies.',
  'aboutPage.values.title': 'What we',
  'aboutPage.values.titleHighlight': 'stand for',
  'careersPage.badge': 'Careers',
  'careersPage.job.cta': 'Send a message',
  'careersPage.job.desc': 'Help companies on Workflow with onboarding, workspace questions, and day-to-day use of ATS and HRMS. Based around Skopje, with remote possible.',
  'careersPage.job.location': 'Skopje / hybrid',
  'careersPage.job.niceItems.0': 'HR or recruiting operations experience',
  'careersPage.job.niceItems.1': 'Macedonian and English',
  'careersPage.job.niceItems.2': 'Comfortable explaining software to non-technical teams',
  'careersPage.job.niceToHave': 'Nice to have',
  'careersPage.job.requirements': 'What we look for',
  'careersPage.job.requirementsItems.0': 'Clear written communication with customers',
  'careersPage.job.requirementsItems.1': 'Care about hiring and people processes',
  'careersPage.job.requirementsItems.2': 'Reliable follow-up on tickets and emails',
  'careersPage.job.requirementsItems.3': 'Comfortable with SaaS tools and a browser',
  'careersPage.job.salary': 'Discussed with the candidate',
  'careersPage.job.team': 'Customer success',
  'careersPage.job.title': 'Customer success — Workflow',
  'careersPage.job.type': 'Full-time / contract',
  'careersPage.openings.sub': 'We hire for roles that help customer companies run recruiting and HR on Workflow. Send a short note to hello@workflow.mk.',
  'careersPage.openings.title': 'Open roles at',
  'careersPage.openings.titleHighlight': 'Workflow',
  'careersPage.perks.0.desc': 'Your work helps real companies hire and manage people on a live platform.',
  'careersPage.perks.0.title': 'Real companies',
  'careersPage.perks.1.desc': 'Skopje-first, with hybrid or remote options depending on the role.',
  'careersPage.perks.1.title': 'Hybrid friendly',
  'careersPage.perks.2.desc': 'Macedonian and English in the product and with customers.',
  'careersPage.perks.2.title': 'Local + international',
  'careersPage.perks.3.desc': 'Learn recruiting, HR operations, and how a hosted SaaS is run.',
  'careersPage.perks.3.title': 'Skill growth',
  'careersPage.perks.4.desc': 'Small team: you talk to customers and see the effect of your work quickly.',
  'careersPage.perks.4.title': 'Small team',
  'careersPage.perks.5.desc': 'Paid roles with hours agreed up front — not unpaid open-source bounties.',
  'careersPage.perks.5.title': 'Paid work',
  'careersPage.perks.sub': 'How we work with people who join Workflow.',
  'careersPage.perks.title': 'How we',
  'careersPage.perks.titleHighlight': 'work',
  'careersPage.sub': 'We operate hosted ATS and HRMS for companies. If you care about hiring, people operations, and clear customer support, we would like to hear from you.',
  'careersPage.title': 'Work on hiring',
  'careersPage.titleHighlight': 'and people ops',
  'pricingPage.badge': 'SaaS plans',
  'pricingPage.contactPrice': 'Talk to us about Enterprise',
  'pricingPage.extended.cta': 'Get started',
  'pricingPage.faq.items.0.a': 'Yes. Register once and both workspaces are created and linked automatically.',
  'pricingPage.faq.items.0.q': 'Do I get ATS and HRMS with one signup?',
  'pricingPage.faq.items.1.a': 'Yes. Every new company starts on Free. Upgrade from Portal → Billing when you need more.',
  'pricingPage.faq.items.1.q': 'Can I start on Free and upgrade later?',
  'pricingPage.faq.items.2.a': 'List prices are in Macedonian Denar (MKD). Stripe processes the subscription securely.',
  'pricingPage.faq.items.2.q': 'What currency do you charge in?',
  'pricingPage.faq.items.3.a': 'Yes. When a candidate is marked Hired, a draft employee can appear in HRMS for the same company.',
  'pricingPage.faq.items.3.q': 'If I hire someone in ATS, do they appear in HRMS?',
  'pricingPage.faq.items.4.a': 'Sign in on the portal, then open ATS or HRMS with the app switcher.',
  'pricingPage.faq.items.4.q': 'Is there one login for both apps?',
  'pricingPage.faq.items.5.a': 'Email hello@workflow.mk. We host the platform — you do not install a zip or buy a source license.',
  'pricingPage.faq.items.5.q': 'How do we get help?',
  'pricingPage.faq.sub': 'How subscriptions work on this hosted platform.',
  'pricingPage.faq.title': 'Billing questions',
  'pricingPage.marketplaceNote': 'Create a workspace at /register. Paid plans are billed through Stripe from the portal.',
  'pricingPage.regular.cta': 'Start free',
  'pricingPage.sub': 'Hosted ATS + HRMS for your company. Start free, then upgrade seats and modules when you are ready.',
  'pricingPage.title': 'Simple plans.',
  'pricingPage.titleHighlight': 'ATS + HRMS included.',
  'contactPage.email.note': 'Sales, support, and billing',
  'contactPage.form.demoNote': 'We read messages at hello@workflow.mk and reply as soon as we can.',
  'contactPage.form.messagePlaceholder': 'Tell us about your company, how many people you hire, and what you need from ATS or HRMS...',
  'contactPage.infoSub': 'We aim to reply quickly. Include your company name and whether you need recruiting, HR, or both.',
  'contactPage.sidebarQuestions.0': 'How do we start a company workspace?',
  'contactPage.sidebarQuestions.1': 'Can we upgrade from Free later?',
  'contactPage.sidebarQuestions.2': 'Is this a hosted service or do we install software?',
  'contactPage.sidebarQuestions.3': 'Who do we contact for billing or support?',
  'contactPage.sub': 'Questions about plans, onboarding, or using ATS and HRMS for your company? Write to us — a person will reply.',
  'contactPage.subjects.0': 'Plans and billing',
  'contactPage.subjects.1': 'Technical support',
  'contactPage.subjects.2': 'Onboarding help',
  'contactPage.subjects.3': 'Enterprise',
  'contactPage.subjects.4': 'Something else',
  'contactPage.title': 'We are here to',
  'contactPage.titleHighlight': 'help your team.',
  'loginPage.brand': 'Workflow',
  'testimonials.badge': 'Why companies choose us',
  'testimonials.sub': 'One signup for recruiting and people operations. Your company data stays in your workspace.',
  'testimonials.title': 'Built for',
  'testimonials.titleHighlight': 'HR teams',
  'testimonials.qualities.0.title': 'One company workspace',
  'testimonials.qualities.0.desc': 'Register once. ATS, HRMS, and the portal belong to the same company.',
  'testimonials.qualities.0.detail': 'No separate ATS signup.',
  'testimonials.qualities.1.title': 'Hire then onboard',
  'testimonials.qualities.1.desc': 'Mark a candidate Hired and a draft employee can appear in HRMS.',
  'testimonials.qualities.1.detail': 'Less duplicate data entry.',
  'testimonials.qualities.2.title': 'Hosted for you',
  'testimonials.qualities.2.desc': 'We run the service at workflow.mk. You use the browser — you do not deploy source.',
  'testimonials.qualities.2.detail': 'No zip, no self-host kit.',
  'testimonials.qualities.3.title': 'Secure by default',
  'testimonials.qualities.3.desc': 'Company isolation, HTTPS, and role-based access for hiring and HR staff.',
  'testimonials.qualities.3.detail': 'Each tenant sees only its data.',
  'testimonials.qualities.4.title': 'Plans that scale',
  'testimonials.qualities.4.desc': 'Start free, then add seats and modules from Pricing or the portal.',
  'testimonials.qualities.4.detail': 'MKD pricing via Stripe.',
  'testimonials.qualities.5.title': 'Local language',
  'testimonials.qualities.5.desc': 'Macedonian and English on the site and in the apps, plus more in the switcher.',
  'testimonials.qualities.5.detail': 'Built for teams in North Macedonia.',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'whyDevLumiq.sub': 'Hosted ATS and HRMS for companies — not a source download.',
  'comparison.table.suite': 'Workflow',
  'demoCTA.meta': 'Create a workspace at /register. There is no public demo password on this site.',
  'demoCTA.mainButton': 'Create workspace',
  'demoPage.title': 'Create a Workflow workspace',
  'demoPage.footer.copyright': '© {year} Workflow. All rights reserved.',
};

T.mk = {
  'aboutPage.badge': 'За Workflow',
  'aboutPage.cta.contact': 'Контакт',
  'aboutPage.cta.start': 'Креирај простор',
  'aboutPage.cta.sub': 'Регистрирајте ја компанијата, потоа отворете ATS и HRMS од порталот. Прашања: hello@workflow.mk.',
  'aboutPage.cta.title': 'Спремни за вработување',
  'aboutPage.cta.titleHighlight': 'и HR заедно?',
  'aboutPage.mission.badge': 'Мисија',
  'aboutPage.mission.desc': 'Workflow е хостиран ATS + HRMS за компании. Регрутирајте, вработувајте и управувајте луѓе во еден workspace на workflow.mk — без купување изворен код и без сопствени сервери.',
  'aboutPage.mission.items.0': 'Една регистрација за ATS, HRMS и компанискиот портал',
  'aboutPage.mission.items.1': 'Податоците на вашата компанија се изолирани од други клиенти',
  'aboutPage.mission.items.2': 'Хостирано на workflow.mk, ats.workflow.mk и hr.workflow.mk',
  'aboutPage.mission.items.3': 'Започнете бесплатно, надградете места и модули кога треба',
  'aboutPage.mission.items.4': 'Македонски и англиски, плус други јазици во преклопникот',
  'aboutPage.mission.title': 'Изградено за',
  'aboutPage.mission.titleHighlight': 'вашата компанија',
  'aboutPage.stats.0.label': 'Производи',
  'aboutPage.stats.0.sub': 'ATS + HRMS',
  'aboutPage.stats.0.value': '2',
  'aboutPage.stats.1.label': 'Регистрација',
  'aboutPage.stats.1.sub': 'Еден компаниски workspace',
  'aboutPage.stats.1.value': '1',
  'aboutPage.stats.2.label': 'Апликации',
  'aboutPage.stats.2.sub': 'Портал, ATS, HR',
  'aboutPage.stats.2.value': '3',
  'aboutPage.stats.3.label': 'Јазици',
  'aboutPage.stats.3.sub': 'Сајт и апликации',
  'aboutPage.stats.3.value': '11',
  'aboutPage.sub': 'Workflow е хостирана платформа за вработување и HR за компании во Северна Македонија и пошироко. Креирајте workspace, регрутирајте во ATS и водете HR во HRMS — една најава, една компанија.',
  'aboutPage.title': 'Вработување и HR,',
  'aboutPage.titleHighlight': 'на едно место.',
  'aboutPage.values.0.desc': 'Огласи, pipeline, интервјуа и синхронизација на вработување во HR — за секојдневна работа, не за купување код.',
  'aboutPage.values.0.title': 'Регрутација што работи',
  'aboutPage.values.1.desc': 'Изолација по компанија, HTTPS, сесиски колачиња и улоги, за секој клиент да ги гледа само своите податоци.',
  'aboutPage.values.1.title': 'Безбедност од дизајн',
  'aboutPage.values.2.desc': 'Регистрирајте се, поканете го тимот од порталот и отворете ATS или HRMS. Надградете кога ви требаат повеќе места.',
  'aboutPage.values.2.title': 'Во употреба за минути',
  'aboutPage.values.3.desc': 'Ние ја водиме хостираната услуга за HR тимот да се фокусира на луѓе, не на сервери.',
  'aboutPage.values.3.title': 'Управувано за вас',
  'aboutPage.values.sub': 'Принципи додека хостираме ATS и HRMS за клиентски компании.',
  'aboutPage.values.title': 'За што',
  'aboutPage.values.titleHighlight': 'стоиме',
  'careersPage.badge': 'Кариера',
  'careersPage.job.cta': 'Испрати порака',
  'careersPage.job.desc': 'Помагајте им на компании на Workflow со onboarding, прашања за workspace и секојдневна употреба на ATS и HRMS. Скопје, со можност за remote.',
  'careersPage.job.location': 'Скопје / хибридно',
  'careersPage.job.niceItems.0': 'Искуство со HR или регрутација',
  'careersPage.job.niceItems.1': 'Македонски и англиски',
  'careersPage.job.niceItems.2': 'Објаснување софтвер на нетехнички тимови',
  'careersPage.job.niceToHave': 'Пожелно',
  'careersPage.job.requirements': 'Што бараме',
  'careersPage.job.requirementsItems.0': 'Јасна писмена комуникација со клиенти',
  'careersPage.job.requirementsItems.1': 'Интерес за вработување и HR процеси',
  'careersPage.job.requirementsItems.2': 'Сигурно следење на тикети и е-пошта',
  'careersPage.job.requirementsItems.3': 'Удобност со SaaS алатки и прелистувач',
  'careersPage.job.salary': 'Се договара со кандидатот',
  'careersPage.job.team': 'Customer success',
  'careersPage.job.title': 'Customer success — Workflow',
  'careersPage.job.type': 'Полно работно / договор',
  'careersPage.openings.sub': 'Вработуваме улоги што им помагаат на компании да водат регрутација и HR на Workflow. Кратка порака на hello@workflow.mk.',
  'careersPage.openings.title': 'Отворени позиции во',
  'careersPage.openings.titleHighlight': 'Workflow',
  'careersPage.perks.0.desc': 'Вашата работа им помага на вистински компании да вработуваат и управуваат луѓе.',
  'careersPage.perks.0.title': 'Вистински компании',
  'careersPage.perks.1.desc': 'Скопје прво, со хибрид или remote зависно од улогата.',
  'careersPage.perks.1.title': 'Хибридно',
  'careersPage.perks.2.desc': 'Македонски и англиски во производот и со клиентите.',
  'careersPage.perks.2.title': 'Локално + меѓународно',
  'careersPage.perks.3.desc': 'Учете регрутација, HR операции и како се води хостиран SaaS.',
  'careersPage.perks.3.title': 'Раст на вештини',
  'careersPage.perks.4.desc': 'Мал тим: зборувате со клиенти и брзо го гледате ефектот.',
  'careersPage.perks.4.title': 'Мал тим',
  'careersPage.perks.5.desc': 'Платени улоги со договорени часови — не неплатени open-source bounties.',
  'careersPage.perks.5.title': 'Платена работа',
  'careersPage.perks.sub': 'Како работиме со луѓе што се придружуваат на Workflow.',
  'careersPage.perks.title': 'Како',
  'careersPage.perks.titleHighlight': 'работиме',
  'careersPage.sub': 'Водиме хостиран ATS и HRMS за компании. Ако ви се важни вработувањето, HR и јасната поддршка, пишете ни.',
  'careersPage.title': 'Работете на вработување',
  'careersPage.titleHighlight': 'и HR операции',
  'pricingPage.badge': 'SaaS планови',
  'pricingPage.contactPrice': 'Разговор за Enterprise',
  'pricingPage.extended.cta': 'Започнете',
  'pricingPage.faq.items.0.a': 'Да. Регистрирајте се еднаш и двете работни простори се креираат и поврзуваат автоматски.',
  'pricingPage.faq.items.0.q': 'Дали добивам ATS и HRMS со една регистрација?',
  'pricingPage.faq.items.1.a': 'Да. Секоја нова компанија почнува на Free. Надградете од Портал → Billing кога треба повеќе.',
  'pricingPage.faq.items.1.q': 'Можам ли да почнам на Free и да надградам подоцна?',
  'pricingPage.faq.items.2.a': 'Цените се во македонски денари (MKD). Stripe ја процесира претплатата безбедно.',
  'pricingPage.faq.items.2.q': 'Во која валута се наплатува?',
  'pricingPage.faq.items.3.a': 'Да. Кога кандидатот е Hired, нацрт-вработен може да се појави во HRMS за истата компанија.',
  'pricingPage.faq.items.3.q': 'Ако вработам во ATS, дали се појавува во HRMS?',
  'pricingPage.faq.items.4.a': 'Најавете се на порталот, потоа отворете ATS или HRMS преку префрлачот.',
  'pricingPage.faq.items.4.q': 'Дали има една најава за двете апликации?',
  'pricingPage.faq.items.5.a': 'Пишете на hello@workflow.mk. Ние ја хостираме платформата — не инсталирате zip и не купувате лиценца за код.',
  'pricingPage.faq.items.5.q': 'Како добиваме помош?',
  'pricingPage.faq.sub': 'Како функционираат претплатите на оваа хостирана платформа.',
  'pricingPage.faq.title': 'Прашања за наплата',
  'pricingPage.marketplaceNote': 'Креирајте workspace на /register. Платените планови се наплатуваат преку Stripe од порталот.',
  'pricingPage.regular.cta': 'Започни бесплатно',
  'pricingPage.sub': 'Хостиран ATS + HRMS за вашата компанија. Започнете бесплатно, потоа надградете места и модули.',
  'pricingPage.title': 'Едноставни планови.',
  'pricingPage.titleHighlight': 'ATS + HRMS вклучени.',
  'contactPage.email.note': 'Продажба, поддршка и наплата',
  'contactPage.form.demoNote': 'Пораките ги читаме на hello@workflow.mk и одговараме што побрзо.',
  'contactPage.form.messagePlaceholder': 'Кажете ни за компанијата, колку луѓе вработувате и што ви треба од ATS или HRMS...',
  'contactPage.infoSub': 'Се стремиме брз одговор. Наведете име на компанија и дали ви треба регрутација, HR или обете.',
  'contactPage.sidebarQuestions.0': 'Како да започнеме компаниски workspace?',
  'contactPage.sidebarQuestions.1': 'Можеме ли подоцна да надградиме од Free?',
  'contactPage.sidebarQuestions.2': 'Дали е ова хостирана услуга или инсталираме софтвер?',
  'contactPage.sidebarQuestions.3': 'Со кого да се јавиме за наплата или поддршка?',
  'contactPage.sub': 'Прашања за планови, onboarding или ATS и HRMS за вашата компанија? Пишете — ќе одговори човек.',
  'contactPage.subjects.0': 'Планови и наплата',
  'contactPage.subjects.1': 'Техничка поддршка',
  'contactPage.subjects.2': 'Помош при onboarding',
  'contactPage.subjects.3': 'Enterprise',
  'contactPage.subjects.4': 'Нешто друго',
  'contactPage.title': 'Тука сме да',
  'contactPage.titleHighlight': 'му помогнеме на тимот.',
  'loginPage.brand': 'Workflow',
  'testimonials.badge': 'Зошто компании нè избираат',
  'testimonials.sub': 'Една регистрација за регрутација и HR. Податоците остануваат во вашиот workspace.',
  'testimonials.title': 'Направено за',
  'testimonials.titleHighlight': 'HR тимови',
  'testimonials.qualities.0.title': 'Еден компаниски workspace',
  'testimonials.qualities.0.desc': 'Регистрирајте се еднаш. ATS, HRMS и порталот се на истата компанија.',
  'testimonials.qualities.0.detail': 'Без посебна ATS регистрација.',
  'testimonials.qualities.1.title': 'Вработи, па onboard',
  'testimonials.qualities.1.desc': 'Означете кандидат како Hired и нацрт-вработен може да се појави во HRMS.',
  'testimonials.qualities.1.detail': 'Помалку двојно внесување.',
  'testimonials.qualities.2.title': 'Хостирано за вас',
  'testimonials.qualities.2.desc': 'Ние ја водиме услугата на workflow.mk. Вие користите прелистувач — не деплоирате изворен код.',
  'testimonials.qualities.2.detail': 'Без zip, без self-host пакет.',
  'testimonials.qualities.3.title': 'Безбедно стандардно',
  'testimonials.qualities.3.desc': 'Изолација по компанија, HTTPS и улоги за регрутација и HR.',
  'testimonials.qualities.3.detail': 'Секој тенант ги гледа само своите податоци.',
  'testimonials.qualities.4.title': 'Планови што растат',
  'testimonials.qualities.4.desc': 'Започнете бесплатно, додајте места и модули од Цени или порталот.',
  'testimonials.qualities.4.detail': 'Цени во MKD преку Stripe.',
  'testimonials.qualities.5.title': 'Локален јазик',
  'testimonials.qualities.5.desc': 'Македонски и англиски на сајтот и во апликациите, плус други во преклопникот.',
  'testimonials.qualities.5.detail': 'За тимови во Северна Македонија.',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'whyDevLumiq.sub': 'Хостиран ATS и HRMS за компании — не преземање на изворен код.',
  'comparison.table.suite': 'Workflow',
  'demoCTA.meta': 'Креирајте workspace на /register. Нема јавна демо лозинка на оваа страница.',
  'demoCTA.mainButton': 'Креирај простор',
  'demoPage.title': 'Креирајте Workflow workspace',
  'demoPage.footer.copyright': '© {year} Workflow. Сите права задржани.',
};

function west(locale, p) {
  T[locale] = p;
}

west('es', {
  ...Object.fromEntries(Object.keys(T.en).map((k) => [k, T.en[k]])),
  'aboutPage.badge': 'Acerca de Workflow',
  'aboutPage.title': 'Contratación y HR,',
  'aboutPage.titleHighlight': 'en un solo lugar.',
  'aboutPage.sub': 'Workflow es la plataforma alojada de contratación y personas para empresas. Crea un espacio, recluta en ATS y gestiona HR en HRMS.',
  'aboutPage.mission.desc': 'ATS + HRMS alojado. Recluta y gestiona personas en workflow.mk, sin comprar código fuente ni operar tus servidores.',
  'aboutPage.mission.title': 'Hecho para',
  'aboutPage.mission.titleHighlight': 'tu empresa',
  'aboutPage.cta.start': 'Crear espacio',
  'aboutPage.cta.title': '¿Listos para contratar',
  'aboutPage.cta.titleHighlight': 'y HR juntos?',
  'careersPage.badge': 'Empleo',
  'careersPage.title': 'Trabaja en contratación',
  'careersPage.titleHighlight': 'y people ops',
  'careersPage.job.title': 'Éxito del cliente — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'careersPage.sub': 'Operamos ATS y HRMS alojados para empresas. Si te importan el reclutamiento y el soporte, escríbenos.',
  'pricingPage.title': 'Planes simples.',
  'pricingPage.titleHighlight': 'ATS + HRMS incluidos.',
  'pricingPage.sub': 'ATS + HRMS alojados para tu empresa. Empieza gratis y mejora cuando lo necesites.',
  'pricingPage.faq.items.0.q': '¿Obtengo ATS y HRMS con un alta?',
  'pricingPage.faq.items.1.q': '¿Puedo empezar en Free y mejorar después?',
  'contactPage.subjects.0': 'Planes y facturación',
  'contactPage.sidebarQuestions.0': '¿Cómo empezamos un espacio de empresa?',
  'contactPage.sidebarQuestions.2': '¿Es un servicio alojado o instalamos software?',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'equipos de HR',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'comparison.table.suite': 'Workflow',
});

west('ar', {
  ...T.en,
  'aboutPage.badge': 'عن Workflow',
  'aboutPage.title': 'التوظيف والموارد البشرية،',
  'aboutPage.titleHighlight': 'في مكان واحد.',
  'aboutPage.sub': 'Workflow منصة مستضافة للتوظيف وإدارة الأفراد. أنشئ مساحة عمل، وظّف في ATS وأدر HR في HRMS.',
  'aboutPage.mission.desc': 'ATS + HRMS مستضاف لشركتك على workflow.mk دون شراء الشيفرة أو تشغيل خوادمك.',
  'careersPage.badge': 'وظائف',
  'careersPage.job.title': 'نجاح العملاء — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'خطط بسيطة.',
  'pricingPage.sub': 'ATS + HRMS مستضاف لشركتك. ابدأ مجانًا ثم رقِّ عند الحاجة.',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'فرق الموارد البشرية',
  'whyDevLumiq.titleHighlight': 'Workflow؟',
  'comparison.table.suite': 'Workflow',
});

west('fr', {
  ...T.en,
  'aboutPage.badge': 'À propos de Workflow',
  'aboutPage.title': 'Recrutement et RH,',
  'aboutPage.titleHighlight': 'au même endroit.',
  'aboutPage.sub': 'Workflow est la plateforme hébergée de recrutement et de RH. Créez un espace, recrutez dans l’ATS, gérez les RH dans le HRMS.',
  'aboutPage.mission.desc': 'ATS + HRMS hébergé sur workflow.mk. Pas d’achat de code source, pas de serveurs à opérer.',
  'careersPage.badge': 'Carrières',
  'careersPage.job.title': 'Succès client — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'Des offres simples.',
  'pricingPage.sub': 'ATS + HRMS hébergés. Commencez gratuitement, puis augmentez sièges et modules.',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'équipes RH',
  'whyDevLumiq.titleHighlight': 'Workflow ?',
  'comparison.table.suite': 'Workflow',
});

west('de', {
  ...T.en,
  'aboutPage.badge': 'Über Workflow',
  'aboutPage.title': 'Recruiting und HR,',
  'aboutPage.titleHighlight': 'an einem Ort.',
  'aboutPage.sub': 'Workflow ist die gehostete Plattform für Recruiting und People Ops. Workspace anlegen, im ATS einstellen, im HRMS führen.',
  'aboutPage.mission.desc': 'Gehostetes ATS + HRMS auf workflow.mk — ohne Quellcode-Kauf und ohne eigene Server.',
  'careersPage.badge': 'Karriere',
  'careersPage.job.title': 'Customer Success — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'Einfache Pläne.',
  'pricingPage.sub': 'Gehostetes ATS + HRMS. Kostenlos starten, Sitze und Module später erhöhen.',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'HR-Teams',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'comparison.table.suite': 'Workflow',
});

west('pt', {
  ...T.en,
  'aboutPage.badge': 'Sobre o Workflow',
  'aboutPage.title': 'Recrutamento e RH,',
  'aboutPage.titleHighlight': 'num só lugar.',
  'aboutPage.sub': 'O Workflow é a plataforma alojada de contratação e pessoas. Crie um espaço, recrute no ATS e gira RH no HRMS.',
  'aboutPage.mission.desc': 'ATS + HRMS alojado em workflow.mk, sem comprar código-fonte nem operar os seus servidores.',
  'careersPage.badge': 'Carreiras',
  'careersPage.job.title': 'Sucesso do cliente — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'Planos simples.',
  'pricingPage.sub': 'ATS + HRMS alojados. Comece grátis e faça upgrade quando precisar.',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'equipas de RH',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'comparison.table.suite': 'Workflow',
});

west('hi', {
  ...T.en,
  'aboutPage.badge': 'Workflow के बारे में',
  'aboutPage.title': 'भर्ती और HR,',
  'aboutPage.titleHighlight': 'एक जगह।',
  'aboutPage.sub': 'Workflow कंपनियों के लिए होस्टेड भर्ती और लोग प्लेटफ़ॉर्म है। वर्कस्पेस बनाएँ, ATS में भर्ती करें, HRMS में HR चलाएँ।',
  'aboutPage.mission.desc': 'workflow.mk पर होस्टेड ATS + HRMS — सोर्स कोड खरीदने या अपने सर्वर चलाने की ज़रूरत नहीं।',
  'careersPage.badge': 'करियर',
  'careersPage.job.title': 'कस्टमर सक्सेस — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'सरल प्लान।',
  'pricingPage.sub': 'होस्टेड ATS + HRMS। मुफ़्त शुरू करें, फिर सीटें और मॉड्यूल बढ़ाएँ।',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'HR टीमें',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'comparison.table.suite': 'Workflow',
});

west('zh', {
  ...T.en,
  'aboutPage.badge': '关于 Workflow',
  'aboutPage.title': '招聘与人事，',
  'aboutPage.titleHighlight': '都在一处。',
  'aboutPage.sub': 'Workflow 是面向公司的托管招聘与人事平台。创建工作区，在 ATS 招聘，在 HRMS 管理人。',
  'aboutPage.mission.desc': '托管 ATS + HRMS，位于 workflow.mk。无需购买源代码，也无需自建服务器。',
  'careersPage.badge': '招聘',
  'careersPage.job.title': '客户成功 — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': '简单套餐。',
  'pricingPage.sub': '托管 ATS + HRMS。可免费开始，稍后增加席位与模块。',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'HR 团队',
  'whyDevLumiq.titleHighlight': 'Workflow？',
  'comparison.table.suite': 'Workflow',
});

west('ja', {
  ...T.en,
  'aboutPage.badge': 'Workflowについて',
  'aboutPage.title': '採用とHRを、',
  'aboutPage.titleHighlight': 'ひとつの場所で。',
  'aboutPage.sub': 'Workflowは企業向けのホスティング型採用・人事プラットフォームです。ワークスペースを作り、ATSで採用し、HRMSでHRを運用します。',
  'aboutPage.mission.desc': 'workflow.mk上のホスティング型ATS + HRMS。ソース購入も自社サーバー運用も不要です。',
  'careersPage.badge': '採用情報',
  'careersPage.job.title': 'カスタマーサクセス — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'わかりやすいプラン。',
  'pricingPage.sub': 'ホスティング型ATS + HRMS。無料で始め、必要になったら席とモジュールを増やせます。',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'HRチーム',
  'whyDevLumiq.titleHighlight': 'Workflow？',
  'comparison.table.suite': 'Workflow',
});

west('ru', {
  ...T.en,
  'aboutPage.badge': 'О Workflow',
  'aboutPage.title': 'Найм и HR',
  'aboutPage.titleHighlight': 'в одном месте.',
  'aboutPage.sub': 'Workflow — размещённая платформа найма и HR для компаний. Создайте пространство, нанимайте в ATS и ведите HR в HRMS.',
  'aboutPage.mission.desc': 'Размещённый ATS + HRMS на workflow.mk. Не нужно покупать исходный код и поднимать свои серверы.',
  'careersPage.badge': 'Карьера',
  'careersPage.job.title': 'Customer success — Workflow',
  'careersPage.openings.titleHighlight': 'Workflow',
  'pricingPage.title': 'Простые тарифы.',
  'pricingPage.sub': 'Размещённый ATS + HRMS. Начните бесплатно, затем увеличьте места и модули.',
  'loginPage.brand': 'Workflow',
  'testimonials.titleHighlight': 'HR-команд',
  'whyDevLumiq.titleHighlight': 'Workflow?',
  'comparison.table.suite': 'Workflow',
});

let src = fs.readFileSync(file, 'utf8');
const names = Object.values(EXPORTS);
let missing = 0;
let updated = 0;

for (const [locale, exportName] of Object.entries(EXPORTS)) {
  const start = src.indexOf(`export const ${exportName}`);
  if (start < 0) throw new Error(`Missing ${exportName}`);
  const nextIdx = names
    .map((n) => src.indexOf(`export const ${n}`, start + 20))
    .filter((i) => i > start)
    .sort((a, b) => a - b)[0];
  const end = nextIdx ?? src.length;
  let block = src.slice(start, end);
  const map = T[locale];
  if (!map) continue;
  for (const [key, value] of Object.entries(map)) {
    const res = setQuotedValue(block, key, value);
    if (!res.ok) {
      missing += 1;
      console.warn(`skip ${locale} ${key}`);
      continue;
    }
    block = res.block;
    updated += 1;
  }
  src = src.slice(0, start) + block + src.slice(end);
}

src = src.replace(/DevLumiq Suite/g, 'Workflow');

fs.writeFileSync(file, src);
console.log(`Updated ${updated} strings. Missing ${missing}.`);
