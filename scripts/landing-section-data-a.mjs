/** Sections: industries → security */
export function addSectionsA(en, mk, { pair, indexed, list }) {
  // INDUSTRIES
  pair('industries.badge', 'Use Cases', 'Сценарија на употреба');
  pair('industries.title', 'Built for', 'Направено за');
  pair('industries.titleHighlight', 'Every Industry', 'секоја индустрија');
  pair('industries.sub', 'Whether you are a fast-growing startup, a hospital, or a staffing firm — DevLumiq Suite adapts to your hiring and people operations.', 'Без разлика дали сте брзорастечки стартап, болница или агенција за вработување — DevLumiq Suite се прилагодува на вашето вработување и операции со луѓе.');
  pair('industries.atsLabel', 'ATS', 'ATS');
  pair('industries.hrmsLabel', 'HRMS', 'HRMS');

  const industries = [
    { title: 'Technology & IT', desc: 'High-volume hiring for engineering, product, and support teams with skills-based screening and technical assessment integrations.', ats: ['AI resume parsing', 'Skill assessments', 'Code interview scheduling'], hrms: ['Remote attendance', 'Asset tracking', 'Performance reviews'] },
    { title: 'Healthcare', desc: 'Manage licensed clinical staff, shift rotations, credential tracking, and compliance-heavy recruitment workflows.', ats: ['Credential verification', 'Background checks', 'Bulk hiring'], hrms: ['Shift management', 'Leave balancing', 'Training compliance'] },
    { title: 'Manufacturing', desc: 'Seasonal workforce scaling, safety training tracking, and blue-collar payroll with attendance-based wage calculations.', ats: ['Walk-in hiring', 'Bulk onboarding', 'WhatsApp (stub)'], hrms: ['Timesheets', 'Shift swaps', 'Safety training certs'] },
    { title: 'Retail & Hospitality', desc: 'High turnover management, part-time scheduling, and rapid onboarding for stores, hotels, and franchises.', ats: ['High-velocity hiring', 'Referral programs', 'Job boards (planned)'], hrms: ['Part-time payroll', 'Leave requests', 'Multi-location org'] },
    { title: 'Staffing Agencies', desc: 'Per-company tenancy with ATS pipelines and HRMS employee records — extend for multi-client agency workflows.', ats: ['Per-company pipelines', 'Candidate tracking', 'Contract tracking'], hrms: ['Employee payroll', 'Contractor records', 'Skill database'] },
    { title: 'Education', desc: 'Faculty recruitment, student worker management, and accreditation-required training and certification tracking.', ats: ['Faculty search', 'Committee reviews', 'E-sign offer letters'], hrms: ['Training programs', 'Certification expiry', 'Academic calendars'] },
  ];
  const industriesMk = [
    { title: 'Технологија и IT', desc: 'Голем обем на вработување за инженерски, продуктни и support тимови со screening по вештини и технички проценки.', ats: ['ВИ парсирање на CV', 'Проценки на вештини', 'Закажување технички интервјуа'], hrms: ['Присуство на далечина', 'Следење на средства', 'Оценување на перформанси'] },
    { title: 'Здравство', desc: 'Управување со лиценциран клинички персонал, ротации на смени, следење на квалификации и регрутациски workflow со високи compliance барања.', ats: ['Верификација на квалификации', 'Проверки на позадина', 'Масовно вработување'], hrms: ['Управување со смени', 'Балансирање на отсуство', 'Compliance на обуки'] },
    { title: 'Производство', desc: 'Сезонско скалирање на работна сила, следење на безбедносни обуки и плата за работници со пресметки врз основа на присуство.', ats: ['Вработување без закажување', 'Масовно воведување', 'WhatsApp (stub)'], hrms: ['Работни листи', 'Замена на смени', 'Сертификати за безбедносни обуки'] },
    { title: 'Малопродажба и угостителство', desc: 'Управување со висока ротација, распореди со скратено работно време и брзо воведување за продавници, хотели и франшизи.', ats: ['Брзо вработување', 'Програми за препораки', 'Огласни табли (планирано)'], hrms: ['Плата за скратено работно време', 'Барања за отсуство', 'Организација на повеќе локации'] },
    { title: 'Агенции за вработување', desc: 'Tenancy по компанија со ATS pipeline-и и HRMS записи за вработени — проширување за workflow на агенции со повеќе клиенти.', ats: ['Pipeline-и по компанија', 'Следење на кандидати', 'Следење на договори'], hrms: ['Плата на вработени', 'Записи за договорни работници', 'База на вештини'] },
    { title: 'Образование', desc: 'Регрутација на наставен кадар, управување со студентски работници и следење на обуки и сертификати потребни за акредитација.', ats: ['Пребарување на наставен кадар', 'Комисиски прегледи', 'Е-потпис на понуди'], hrms: ['Програми за обука', 'Истек на сертификати', 'Академски календари'] },
  ];
  industries.forEach((ind, i) => {
    pair(`industries.items.${i}.title`, ind.title, industriesMk[i].title);
    pair(`industries.items.${i}.desc`, ind.desc, industriesMk[i].desc);
    list(`industries.items.${i}.ats`, ind.ats, industriesMk[i].ats);
    list(`industries.items.${i}.hrms`, ind.hrms, industriesMk[i].hrms);
  });

  // BENTO FEATURES
  pair('bentoFeatures.badge', 'Premium Features', 'Премиум функции');
  pair('bentoFeatures.title', 'Built for', 'Направено за');
  pair('bentoFeatures.titleHighlight', 'Production', 'продукција');
  pair('bentoFeatures.sub', 'Not a demo. Not a prototype. Every feature is database-backed, API-driven, and deployment-ready.', 'Не е демо. Не е прототип. Секоја функција е поддржана од база, управувана преку API и подготвена за поставување.');
  pair('bentoFeatures.multiTenant.title', 'Multi-Tenant Architecture', 'Multi-Tenant архитектура');
  pair('bentoFeatures.multiTenant.desc', 'Built as a SaaS from day one. Each company is fully isolated with its own data, settings, branding, and user roles. Perfect for reselling or hosting multiple clients.', 'Изградено како SaaS од првиот ден. Секоја компанија е целосно изолирана со свои податоци, поставки, брендирање и улоги. Идеално за препродажба или hosting на повеќе клиенти.');
  list('bentoFeatures.multiTenant.companies', ['Company A', 'Company B', 'Company C'], ['Компанија A', 'Компанија B', 'Компанија C']);
  pair('bentoFeatures.multiTenant.isolated', 'Isolated data', 'Изолирани податоци');
  pair('bentoFeatures.security.title', 'Enterprise Security', 'Enterprise безбедност');
  list('bentoFeatures.security.items', [
    'Session auth + httpOnly cookies', 'bcrypt password hashing', 'Rate limiting on API endpoints',
    'HMAC webhook verification', 'Security headers (CSP, HSTS, etc.)', 'CSRF helper (wire before production)', 'Role-based access control',
  ], [
    'Session auth + httpOnly cookies', 'bcrypt хеширање на лозинки', 'Rate limiting на API крајни точки',
    'HMAC webhook верификација', 'Security headers (CSP, HSTS, итн.)', 'CSRF helper (поврзи пред продукција)', 'Role-based access control',
  ]);
  pair('bentoFeatures.aiReady.title', 'AI-Ready', 'AI-Ready');
  pair('bentoFeatures.aiReady.desc', 'All AI features work without an API key using rule-based fallbacks. Add OpenAI for GPT-powered enhancements.', 'Сите ВИ функции работат без API клуч со rule-based fallbacks. Додајте OpenAI за GPT-подобрувања.');
  list('bentoFeatures.aiReady.tags', ['Resume Parse', 'Ranking', 'JD Gen'], ['Парсирање CV', 'Рангирање', 'Генерирање JD']);
  pair('bentoFeatures.responsive.title', 'Fully Responsive', 'Целосно responsive');
  pair('bentoFeatures.responsive.desc', 'Pixel-perfect on every screen size. Desktop, tablet, and mobile — all views optimized with Tailwind CSS breakpoints.', 'Pixel-perfect на секоја големина на екран. Desktop, tablet и mobile — сите прикази оптимизирани со Tailwind CSS breakpoints.');
  pair('bentoFeatures.apiFirst.title', 'API-First Design', 'API-First дизајн');
  pair('bentoFeatures.apiFirst.desc', 'REST API endpoints for every entity. Webhooks with HMAC signatures. Ready for third-party integrations and custom frontends.', 'REST API крајни точки за секоја ентитет. Webhooks со HMAC потписи. Подготвено за third-party интеграции и прилагодени frontends.');

  // TECH STACK
  pair('techStack.badge', 'Modern Stack', 'Модерен stack');
  pair('techStack.title', 'Powered by the', 'Напојувано од');
  pair('techStack.titleHighlight', 'Best Tools', 'најдобрите алатки');
  pair('techStack.sub', 'Built on the most loved technologies in the JavaScript ecosystem.', 'Изградено на најомилените технологии во JavaScript екосистемот.');
  indexed('techStack.items', [
    { name: 'Next.js 15', desc: 'App Router, Server Components, Turbopack' },
    { name: 'React 19', desc: 'Latest with Concurrent Features' },
    { name: 'TypeScript', desc: 'Strict mode, full type coverage' },
    { name: 'Prisma ORM', desc: 'Relational models, migrations, seeding' },
    { name: 'PostgreSQL', desc: 'Production-grade relational database' },
    { name: 'Tailwind CSS', desc: 'Utility-first with custom design system' },
    { name: 'Framer Motion', desc: 'Smooth, performant animations' },
    { name: 'Chart.js', desc: 'Interactive analytics visualizations' },
  ], [
    { name: 'Next.js 15', desc: 'App Router, Server Components, Turbopack' },
    { name: 'React 19', desc: 'Најново со Concurrent Features' },
    { name: 'TypeScript', desc: 'Strict mode, целосно type coverage' },
    { name: 'Prisma ORM', desc: 'Релациони модели, миграции, seeding' },
    { name: 'PostgreSQL', desc: 'Релациона база за продукција' },
    { name: 'Tailwind CSS', desc: 'Utility-first со прилагоден design system' },
    { name: 'Framer Motion', desc: 'Мазни, перформантни анимации' },
    { name: 'Chart.js', desc: 'Интерактивни аналитички визуализации' },
  ]);

  // COMPARISON
  pair('comparison.badge', 'Feature Comparison', 'Споредба на функции');
  pair('comparison.title', 'What You Actually', 'Што навистина');
  pair('comparison.titleHighlight', 'Get', 'добивате');
  pair('comparison.sub', 'A honest look at what is included in the source code versus what you would need to build or buy separately.', 'Искрен поглед на што е вклучено во изворниот код наспроти што треба да градите или купувате одделно.');
  pair('comparison.table.capability', 'Capability', 'Способност');
  pair('comparison.table.suite', 'DevLumiq Suite', 'DevLumiq Suite');
  pair('comparison.table.build', 'Build In-House', 'Гради in-house');
  pair('comparison.table.saas', 'HR SaaS Subscription', 'HR SaaS претплата');
  pair('comparison.table.mobileBuild', 'Build', 'Гради');
  pair('comparison.table.mobileSaas', 'SaaS', 'SaaS');
  pair('comparison.status.included', 'Included', 'Вклучено');
  pair('comparison.status.buildIt', 'Build it', 'Гради го');
  pair('comparison.status.limited', 'Limited', 'Ограничено');
  pair('comparison.status.notAvailable', 'Not available', 'Не е достапно');

  const compRows = [
    { feature: 'Source code included', workflow: 'Complete TypeScript', build: 'Your own code', saas: 'Not available' },
    { feature: 'ATS functionality', workflow: 'Kanban, AI parsing, scheduling, email', build: 'Build from scratch', saas: 'Greenhouse, Lever, etc.' },
    { feature: 'HRMS functionality', workflow: 'Attendance, payroll, leaves, reviews', build: 'Build from scratch', saas: 'BambooHR, HiBob, etc.' },
    { feature: 'Multi-tenant data isolation', workflow: 'Company-level isolation built-in', build: 'You architect it', saas: 'N/A (vendor-hosted)' },
    { feature: 'RBAC (Role-based access control)', workflow: 'Multiple roles with permission guards', build: 'You build it', saas: 'Usually enterprise tier' },
    { feature: 'i18n (multiple languages)', workflow: 'Multi-language i18n support', build: 'You build it', saas: 'Limited language support' },
    { feature: 'Self-hosted deployment', workflow: 'Vercel, Docker, VPS', build: 'Your infrastructure', saas: 'Cloud-only (vendor locked)' },
    { feature: 'Database schema ownership', workflow: 'Prisma schema, yours to modify', build: 'You design it', saas: 'Vendor-controlled schema' },
    { feature: 'API & webhook access', workflow: 'REST endpoints with HMAC webhooks', build: 'You build them', saas: 'Rate-limited, extra cost' },
    { feature: 'Chrome extension', workflow: 'LinkedIn import included', build: 'Separate project', saas: 'Usually not available' },
  ];
  const compRowsMk = [
    { feature: 'Вклучен изворен код', workflow: 'Целосен TypeScript', build: 'Ваш сопствен код', saas: 'Не е достапно' },
    { feature: 'ATS функционалност', workflow: 'Kanban, ВИ парсирање, закажување, е-пошта', build: 'Гради од нула', saas: 'Greenhouse, Lever, итн.' },
    { feature: 'HRMS функционалност', workflow: 'Присуство, плата, отсуства, прегледи', build: 'Гради од нула', saas: 'BambooHR, HiBob, итн.' },
    { feature: 'Multi-tenant изолација на податоци', workflow: 'Изолација на ниво на компанија вградена', build: 'Вие ја архитектирате', saas: 'N/A (hosting кај vendor)' },
    { feature: 'RBAC (Role-based access control)', workflow: 'Повеќе улоги со permission guards', build: 'Вие го градите', saas: 'Обично enterprise tier' },
    { feature: 'i18n (повеќе јазици)', workflow: 'Multi-language i18n поддршка', build: 'Вие го градите', saas: 'Ограничена јазична поддршка' },
    { feature: 'Self-hosted поставување', workflow: 'Vercel, Docker, VPS', build: 'Ваша инфраструктура', saas: 'Само cloud (заклучено кај vendor)' },
    { feature: 'Сопственост на database schema', workflow: 'Prisma schema, ваш за модификација', build: 'Вие го дизајнирате', saas: 'Schema контролирана од vendor' },
    { feature: 'API и webhook пристап', workflow: 'REST крајни точки со HMAC webhooks', build: 'Вие ги градите', saas: 'Rate-limited, дополнителен трошок' },
    { feature: 'Chrome Extension', workflow: 'LinkedIn увоз вклучен', build: 'Посебен проект', saas: 'Обично не е достапно' },
  ];
  indexed('comparison.rows', compRows, compRowsMk);

  indexed('comparison.takeaways', [
    { title: 'Full Source Access', desc: 'Every file is TypeScript. No compiled binaries, no obfuscation. You can read, modify, and extend every module.' },
    { title: 'Own Your Data', desc: 'Self-host on your own PostgreSQL instance. Your employee and candidate data never leaves your infrastructure.' },
    { title: 'Two Apps, Shared Setup', desc: 'ATS and HRMS are separate Next.js apps linked by unified signup, shared scripts, and cross-app SSO.' },
  ], [
    { title: 'Целосен пристап до изворен код', desc: 'Секој фајл е TypeScript. Без compiled binaries, без obfuscation. Можете да читате, модифицирате и проширувате секој модул.' },
    { title: 'Владејте со вашите податоци', desc: 'Self-host на вашата PostgreSQL инстанца. Податоците за вработени и кандидати никогаш не ја напуштаат вашата инфраструктура.' },
    { title: 'Две апликации, споделено поставување', desc: 'ATS и HRMS се одделни Next.js апликации поврзани со обединета регистрација, споделени скрипти и cross-app SSO.' },
  ]);

  // INTEGRATIONS
  pair('integrations.badge', 'Integrations', 'Интеграции');
  pair('integrations.title', 'Connects With', 'Се поврзува со');
  pair('integrations.titleHighlight', 'Your Stack', 'вашиот stack');
  pair('integrations.sub', 'Built-in REST API, webhooks, SMTP email, and ATS↔HRMS sync ship today. Third-party connectors below are stub, ready, or on the public roadmap.', 'Вграден REST API, webhooks, SMTP е-пошта и ATS↔HRMS синхронизација се достапни денес. Third-party конекторите подолу се stub, подготвени или на јавната патна карта.');
  pair('integrations.cta.prefix', 'Need a custom integration?', 'Треба прилагодена интеграција?');
  pair('integrations.cta.link', 'Contact us', 'Контактирајте не');

  const intItems = [
    { name: 'Chrome Extension', desc: 'Import LinkedIn profiles directly into your candidate database with one-click extraction.', status: 'Live', tags: ['ATS', 'LinkedIn', 'Profile Import'] },
    { name: 'WhatsApp Business', desc: 'API route stub — works only after you configure WhatsApp Business credentials.', status: 'Stub', tags: ['ATS', 'Messaging', 'Notifications'] },
    { name: 'Zapier', desc: 'Webhook endpoint for automation — configure outbound webhooks; full Zapier app is on the roadmap.', status: 'Stub', tags: ['ATS', 'HRMS', 'Automation'] },
    { name: 'Google & Outlook Calendar', desc: 'Interview scheduling UI and OAuth scaffolding — full two-way calendar sync is on the roadmap.', status: 'Planned', tags: ['ATS', 'Scheduling', 'Calendar'] },
    { name: 'SMTP / Email Providers', desc: 'Works with any SMTP provider — SendGrid, Amazon SES, Mailgun, or your own mail server.', status: 'Live', tags: ['ATS', 'HRMS', 'Email'] },
    { name: 'Custom Webhooks', desc: 'HMAC-signed webhooks for secure event delivery to your internal systems and third-party tools.', status: 'Live', tags: ['ATS', 'HRMS', 'API'] },
    { name: 'DocuSign', desc: 'Offer letter and contract e-signature workflow stub with SDK integration path documented.', status: 'SDK Ready', tags: ['ATS', 'E-Sign', 'Contracts'] },
    { name: 'REST API', desc: 'Documented endpoints for candidates, jobs, employees, payroll, leaves, and more.', status: 'Live', tags: ['ATS', 'HRMS', 'Developers'] },
  ];
  const intItemsMk = [
    { name: 'Chrome Extension', desc: 'Увези LinkedIn профили директно во базата на кандидати со извлекување со еден клик.', status: 'Активно', tags: ['ATS', 'LinkedIn', 'Увоз на профил'] },
    { name: 'WhatsApp Business', desc: 'API route stub — работи само откако ќе ги конфигурирате WhatsApp Business credentials.', status: 'Stub', tags: ['ATS', 'Пораки', 'Известувања'] },
    { name: 'Zapier', desc: 'Webhook крајна точка за автоматизација — конфигурирајте outbound webhooks; целосната Zapier апликација е на патната карта.', status: 'Stub', tags: ['ATS', 'HRMS', 'Автоматизација'] },
    { name: 'Google & Outlook Calendar', desc: 'UI за закажување интервјуа и OAuth scaffolding — целосна двонасочна синхронизација на календар е на патната карта.', status: 'Планирано', tags: ['ATS', 'Закажување', 'Календар'] },
    { name: 'SMTP / Email Providers', desc: 'Работи со секој SMTP provider — SendGrid, Amazon SES, Mailgun или ваш mail server.', status: 'Активно', tags: ['ATS', 'HRMS', 'Е-пошта'] },
    { name: 'Custom Webhooks', desc: 'HMAC-потпишани webhooks за безбедна достава на настани до вашите системи и third-party алатки.', status: 'Активно', tags: ['ATS', 'HRMS', 'API'] },
    { name: 'DocuSign', desc: 'Stub workflow за е-потпис на понуди и договори со документиран SDK integration path.', status: 'SDK подготвено', tags: ['ATS', 'Е-потпис', 'Договори'] },
    { name: 'REST API', desc: 'Документирани крајни точки за кандидати, работни места, вработени, плата, отсуства и повеќе.', status: 'Активно', tags: ['ATS', 'HRMS', 'Developers'] },
  ];
  intItems.forEach((item, i) => {
    pair(`integrations.items.${i}.name`, item.name, intItemsMk[i].name);
    pair(`integrations.items.${i}.desc`, item.desc, intItemsMk[i].desc);
    pair(`integrations.items.${i}.status`, item.status, intItemsMk[i].status);
    list(`integrations.items.${i}.tags`, item.tags, intItemsMk[i].tags);
  });

  // SECURITY
  pair('security.badge', 'Security', 'Безбедност');
  pair('security.title', 'Enterprise-Grade', 'Enterprise-grade');
  pair('security.titleHighlight', 'Protection', 'заштита');
  pair('security.sub', 'Security is not an afterthought. Every layer — from auth to infrastructure — is designed for production deployment.', 'Безбедноста не е второстепена. Секој слој — од auth до инфраструктура — е дизајниран за продукциско поставување.');

  const secLayers = [
    { title: 'Authentication', items: ['Session-based auth with httpOnly cookies', 'bcrypt password hashing (salt rounds: 10)', 'Email verification & password reset flows', 'Invite-token based user onboarding', 'Session token versioning for instant invalidation'] },
    { title: 'Authorization', items: ['Role-based access control in ATS and HRMS', 'Permission guards enforced on API routes', 'Permission guards via withPermission() middleware', 'Organization-scoped queries for multi-tenant isolation'] },
    { title: 'Infrastructure', items: ['Optional Redis rate limiting (in-memory fallback by default)', 'API key hashing for secure third-party storage', 'CSP, HSTS, X-Frame-Options, X-Content-Type-Options headers', 'CSRF helper with origin validation (wire on mutating routes)', 'Input sanitization on all public-facing routes'] },
    { title: 'Data Protection', items: ['Company-level data isolation (organizationId on all models)', 'No hardcoded demo data in production API responses', 'S3 / Cloudflare R2 file storage with local fallback', 'HMAC webhook signature verification', 'Audit-friendly schema design with createdAt / updatedAt'] },
  ];
  const secLayersMk = [
    { title: 'Автентикација', items: ['Session-based auth со httpOnly cookies', 'bcrypt хеширање на лозинки (salt rounds: 10)', 'Верификација на е-пошта и reset на лозинка', 'Воведување на корисници преку invite-token', 'Session token versioning за моментална инвалидација'] },
    { title: 'Авторизација', items: ['Role-based access control во ATS и HRMS', 'Permission guards на API routes', 'Permission guards преку withPermission() middleware', 'Organization-scoped queries за multi-tenant изолација'] },
    { title: 'Инфраструктура', items: ['Опционален Redis rate limiting (in-memory fallback по default)', 'API key hashing за безбедно third-party складирање', 'CSP, HSTS, X-Frame-Options, X-Content-Type-Options headers', 'CSRF helper со origin validation (поврзи на mutating routes)', 'Input sanitization на сите public-facing routes'] },
    { title: 'Заштита на податоци', items: ['Изолација на податоци на ниво на компанија (organizationId на сите models)', 'Без hardcoded demo data во production API responses', 'S3 / Cloudflare R2 file storage со local fallback', 'HMAC webhook signature verification', 'Audit-friendly schema design со createdAt / updatedAt'] },
  ];
  secLayers.forEach((layer, i) => {
    pair(`security.layers.${i}.title`, layer.title, secLayersMk[i].title);
    list(`security.layers.${i}.items`, layer.items, secLayersMk[i].items);
  });

  indexed('security.bottomCards', [
    { label: 'Vulnerability Reporting', desc: 'Report security issues via the contact page. We aim to respond as quickly as possible.' },
    { label: 'Updates Included', desc: 'Both license tiers include security patches and feature updates at no extra cost.' },
    { label: 'Self-Hostable', desc: 'Run on your own infrastructure with full control over data residency and compliance.' },
  ], [
    { label: 'Пријавување на ранливости', desc: 'Пријавете безбедносни проблеми преку контакт страницата. Настојуваме да одговориме што побрзо.' },
    { label: 'Ажурирања вклучени', desc: 'Двете license tiers вклучуваат security patches и feature updates без дополнителен трошок.' },
    { label: 'Self-Hostable', desc: 'Работете на вашата инфраструктура со целосна контрола над data residency и compliance.' },
  ]);
}
