/** Sections: enterprise → faq + finalCTA */
export function addSectionsB(en, mk, { pair, indexed, list }) {
  // ENTERPRISE FEATURES
  pair('enterpriseFeatures.badge', 'Enterprise Grade', 'Enterprise Grade');
  pair('enterpriseFeatures.title', 'Built for', 'Направено за');
  pair('enterpriseFeatures.titleHighlight', 'Enterprise Scale', 'enterprise размер');
  pair('enterpriseFeatures.sub', 'Security, compliance scaffolding, and integrations that you configure for your deployment — not certifications we claim on your behalf.', 'Безбедност, compliance scaffolding и интеграции што ги конфигурирате за вашето поставување — не сертификати што ги тврдиме во ваше име.');
  list('enterpriseFeatures.badges', ['Self-Hostable', 'RBAC Built In', 'Audit Trails', 'Cross-App SSO'], ['Self-Hostable', 'RBAC вградено', 'Audit Trails', 'Cross-App SSO']);
  pair('enterpriseFeatures.cta', 'Explore All Integrations', 'Истражи ги сите интеграции');

  const entItems = [
    { title: 'Cross-App SSO', description: 'ATS↔HRMS session bridge after unified signup. Enterprise IdP (SAML/OIDC) is scaffolded — configure and harden before production.', highlights: ['App switching', 'Platform session', 'IdP scaffold'] },
    { title: 'Stripe Billing', description: 'ATS and HRMS each have Stripe checkout today (separate subscriptions). Unified bundle billing is on the roadmap.', highlights: ['ATS billing', 'HRMS billing', 'Bundle roadmap'] },
    { title: 'Audit Logging', description: 'HRMS audit logs and ATS activity trails stored in PostgreSQL. Retention depends on your database and backup policies.', highlights: ['HRMS audit logs', 'ATS activity', 'Export support'] },
    { title: 'API Gateway', description: 'Centralized API management with rate limiting, API keys, and comprehensive documentation.', highlights: ['Rate limiting', 'API keys', 'Full docs'] },
    { title: 'Data Residency', description: 'Self-host on your cloud or region. The portal includes a residency configuration scaffold — you choose one PostgreSQL instance.', highlights: ['Self-hosted', 'Your region', 'Config scaffold'] },
    { title: 'Integrations Framework', description: 'SMTP, REST API, webhooks, and careers portal ship today. LinkedIn, Slack, job boards, and Zapier are stub or planned.', highlights: ['SMTP & webhooks', 'REST API', 'Stubs documented'] },
  ];
  const entItemsMk = [
    { title: 'Cross-App SSO', description: 'ATS↔HRMS session bridge по обединета регистрација. Enterprise IdP (SAML/OIDC) е scaffolded — конфигурирајте и зацврстете пред продукција.', highlights: ['Префрлање меѓу апликации', 'Platform session', 'IdP scaffold'] },
    { title: 'Stripe Billing', description: 'ATS и HRMS секој има Stripe checkout денес (одделни претплати). Обединето bundle наплата е на патната карта.', highlights: ['ATS наплата', 'HRMS наплата', 'Bundle патна карта'] },
    { title: 'Audit Logging', description: 'HRMS audit logs и ATS activity trails зачувани во PostgreSQL. Retention зависи од вашата база и backup policies.', highlights: ['HRMS audit logs', 'ATS активност', 'Поддршка за извоз'] },
    { title: 'API Gateway', description: 'Централизирано API management со rate limiting, API keys и сеопфатна документација.', highlights: ['Rate limiting', 'API keys', 'Целосна документација'] },
    { title: 'Data Residency', description: 'Self-host на ваш cloud или регион. Portal вклучува residency configuration scaffold — вие избирате една PostgreSQL инстанца.', highlights: ['Self-hosted', 'Ваш регион', 'Config scaffold'] },
    { title: 'Integrations Framework', description: 'SMTP, REST API, webhooks и careers portal се достапни денес. LinkedIn, Slack, job boards и Zapier се stub или планирани.', highlights: ['SMTP и webhooks', 'REST API', 'Документирани stubs'] },
  ];
  entItems.forEach((item, i) => {
    pair(`enterpriseFeatures.items.${i}.title`, item.title, entItemsMk[i].title);
    pair(`enterpriseFeatures.items.${i}.description`, item.description, entItemsMk[i].description);
    list(`enterpriseFeatures.items.${i}.highlights`, item.highlights, entItemsMk[i].highlights);
  });

  // ECOSYSTEM
  pair('ecosystem.badge', 'Ecosystem', 'Екосистем');
  pair('ecosystem.title', 'Everything You Need', 'Сè што ви треба');
  pair('ecosystem.titleHighlight', 'to Succeed', 'за успех');
  pair('ecosystem.sub', 'Documentation, community, and support designed for developers who want to move fast without breaking things.', 'Документација, заедница и поддршка дизајнирани за developers кои сакаат брзо да напредуваат без да кршат работи.');

  indexed('ecosystem.resources', [
    { title: 'Documentation', desc: 'Step-by-step setup guides, API reference, deployment instructions, and environment variable explanations.', linkText: 'Read the docs' },
    { title: 'Changelog', desc: 'Transparent record of every security patch, feature addition, and architectural improvement with version history.', linkText: 'View changelog' },
    { title: 'Video Tutorials', desc: 'Walkthrough videos covering setup, customization, deployment, and common extension patterns. Coming soon.', linkText: 'Coming soon' },
    { title: 'Priority Support', desc: 'Paid onboarding and priority email support for Extended license holders. Response within 24 hours.', linkText: 'Contact us' },
    { title: 'Community', desc: 'Questions about setup or customization? Contact us — there is no public community forum yet.', linkText: 'Contact support' },
  ], [
    { title: 'Документација', desc: 'Setup guides чекор-по-чекор, API reference, deployment инструкции и објаснувања на environment variables.', linkText: 'Прочитај ја документацијата' },
    { title: 'Дневник на промени', desc: 'Транспарентен запис на секој security patch, нова функција и архитектонско подобрување со историја на верзии.', linkText: 'Погледни дневник на промени' },
    { title: 'Видео туторијали', desc: 'Walkthrough видеа за setup, customization, deployment и common extension patterns. Наскоро.', linkText: 'Наскоро' },
    { title: 'Приоритетна поддршка', desc: 'Платено воведување и приоритетна email поддршка за Extended license holders. Одговор во 24 часа.', linkText: 'Контактирајте не' },
    { title: 'Заедница', desc: 'Прашања за setup или customization? Контактирајте не — сè уште нема јавен community forum.', linkText: 'Контактирајте поддршка' },
  ]);

  // CODEBASE METRICS
  pair('codebaseMetrics.badge', 'By The Numbers', 'Во броеви');
  pair('codebaseMetrics.title', 'A Codebase You Can', 'Codebase на кој можете');
  pair('codebaseMetrics.titleHighlight', 'Trust', 'да му верувате');
  pair('codebaseMetrics.sub', 'Real statistics from the actual build — not marketing guesses. Every metric is backed by the production codebase.', 'Реална статистика од вистинскиот build — не marketing претпоставки. Секоја метрика е поткрепена од production codebase.');
  pair('codebaseMetrics.note', 'Production-grade architecture with enterprise-level code quality.', 'Production-grade архитектура со enterprise-level code quality.');

  indexed('codebaseMetrics.items', [
    { label: 'TypeScript Codebase', desc: 'Full TypeScript across ATS, HRMS, and the landing page. Strict mode enabled. No compiled bundles or obfuscation.' },
    { label: 'Prisma Schema', desc: 'Relational database models with migrations, indexes, foreign keys, and comprehensive seed data for demos.' },
    { label: 'REST API', desc: 'Typed API routes with request/response contracts. Webhook support with HMAC signature verification.' },
    { label: 'Tested', desc: 'Vitest unit tests and Playwright E2E covering critical user flows. Run tests before deploying.' },
    { label: 'Fast Build', desc: 'Next.js 15 with Turbopack for fast development builds. Static export supported for edge deployment.' },
    { label: 'Version Controlled', desc: 'Clean Git history with atomic commits. Every major feature is documented in commit messages and the changelog.' },
  ], [
    { label: 'TypeScript Codebase', desc: 'Целосен TypeScript низ ATS, HRMS и landing page. Strict mode enabled. Без compiled bundles или obfuscation.' },
    { label: 'Prisma Schema', desc: 'Релациони database models со migrations, indexes, foreign keys и сеопфатни seed data за demos.' },
    { label: 'REST API', desc: 'Typed API routes со request/response contracts. Webhook support со HMAC signature verification.' },
    { label: 'Тестирано', desc: 'Vitest unit tests и Playwright E2E за критични user flows. Пуштајте tests пред deploying.' },
    { label: 'Брз Build', desc: 'Next.js 15 со Turbopack за брзи development builds. Static export поддржан за edge deployment.' },
    { label: 'Version Controlled', desc: 'Чиста Git history со atomic commits. Секоја major feature е документирана во commit messages и changelog.' },
  ]);

  // ARCHITECTURE
  pair('architecture.badge', 'Database Architecture', 'Database архитектура');
  pair('architecture.title', 'Explore the', 'Истражете ја');
  pair('architecture.titleHighlight', 'Schema', 'шемата');
  pair('architecture.sub', 'Real Prisma models from the actual codebase. Click any model to inspect its fields and relationships.', 'Реални Prisma models од вистинскиот codebase. Кликнете на model за да ги прегледате fields и relationships.');
  pair('architecture.tabs.ats', 'ATS Models', 'ATS Models');
  pair('architecture.tabs.hrms', 'HRMS Models', 'HRMS Models');
  pair('architecture.tabs.shared', 'Shared', 'Споделено');
  pair('architecture.fieldsLabel', 'Fields', 'Полиња');
  pair('architecture.relationsLabel', 'Relations', 'Релации');
  pair('architecture.fieldsCount', '{fields} fields · {relations} relations', '{fields} полиња · {relations} релации');

  indexed('architecture.stats', [
    { label: 'PostgreSQL', value: '15.x' },
    { label: 'Prisma ORM', value: '6.x' },
    { label: 'Migrations', value: 'Tracked' },
    { label: 'Seed Scripts', value: 'Included' },
  ], [
    { label: 'PostgreSQL', value: '15.x' },
    { label: 'Prisma ORM', value: '6.x' },
    { label: 'Migrations', value: 'Следени' },
    { label: 'Seed Scripts', value: 'Вклучени' },
  ]);

  // DEPLOYMENT
  pair('deployment.badge', 'Deployment', 'Поставување');
  pair('deployment.title', 'Ship to Production', 'Пушти во продукција');
  pair('deployment.titleHighlight', 'Your Way', 'на ваш начин');
  pair('deployment.sub', 'Three battle-tested deployment paths. Each documented step-by-step with copy-paste commands.', 'Три проверени патеки за поставување. Секоја документирана чекор-по-чекор со copy-paste команди.');
  pair('deployment.stepsTitle', 'Step-by-Step', 'Чекор-по-чекор');
  pair('deployment.commandsTitle', 'Quick Commands', 'Брзи команди');
  pair('deployment.prosLabel', 'Pros', 'Предности');
  pair('deployment.docsNote', 'Full deployment guides for all three platforms are included in the repository under /documentation.', 'Целосни deployment guides за сите три платформи се вклучени во repository под /documentation.');
  pair('deployment.docsLink', 'Read full guides', 'Прочитај ги целосните guides');

  const deployPlatforms = [
    { name: 'Vercel', tagline: 'Fastest to production. Zero-config deployment.', time: '2 minutes', difficulty: 'Beginner', steps: ['Download the source package and unzip it', 'Import project in Vercel dashboard', 'Set DATABASE_URL and JWT_SECRET env vars', 'Run prisma generate && prisma db push', 'Deploy — Vercel handles the rest'], pros: ['Auto-deploy on push', 'Edge network', 'Preview deployments'] },
    { name: 'Docker', tagline: 'Full control. Self-hosted or cloud VM.', time: '10 minutes', difficulty: 'Intermediate', steps: ['Clone repo and copy .env.example to .env', 'Provision PostgreSQL (Neon, Supabase, or local)', 'Run npm run setup in each app (landing, ATS, HRMS)', 'Build with npm run build and start with npm start', 'Point your reverse proxy at each Next.js port'], pros: ['Full isolation', 'Any cloud provider', 'Reproducible builds'] },
    { name: 'AWS / VPS', tagline: 'Enterprise-grade. Complete infrastructure control.', time: '30 minutes', difficulty: 'Advanced', steps: ['Provision EC2 / Lightsail with Ubuntu 22.04', 'Install Node 20, PostgreSQL 15, PM2', 'Clone repo, install deps, set env vars', 'Run migrations and seed data', 'PM2 start ecosystem.config.js + Nginx reverse proxy'], pros: ['Full ownership', 'Custom domain & SSL', 'Scales vertically'] },
  ];
  const deployPlatformsMk = [
    { name: 'Vercel', tagline: 'Најбрзо до продукција. Zero-config поставување.', time: '2 минути', difficulty: 'Почетник', steps: ['Преземете го source пакетот и распакувајте го', 'Импортирајте проект во Vercel dashboard', 'Поставете DATABASE_URL и JWT_SECRET env vars', 'Пуштете prisma generate && prisma db push', 'Deploy — Vercel го останатото'], pros: ['Auto-deploy при push', 'Edge мрежа', 'Preview deployments'] },
    { name: 'Docker', tagline: 'Целосна контрола. Self-hosted или cloud VM.', time: '10 минути', difficulty: 'Средно', steps: ['Clone repo и копирајте .env.example во .env', 'Provision PostgreSQL (Neon, Supabase или local)', 'Пуштете npm run setup во секоја app (landing, ATS, HRMS)', 'Build со npm run build и start со npm start', 'Насочете reverse proxy кон секој Next.js port'], pros: ['Целосна изолација', 'Било кој cloud provider', 'Reproducible builds'] },
    { name: 'AWS / VPS', tagline: 'Enterprise-grade. Целосна контрола на инфраструктура.', time: '30 минути', difficulty: 'Напредно', steps: ['Provision EC2 / Lightsail со Ubuntu 22.04', 'Инсталирајте Node 20, PostgreSQL 15, PM2', 'Clone repo, инсталирајте deps, поставете env vars', 'Пуштете migrations и seed data', 'PM2 start ecosystem.config.js + Nginx reverse proxy'], pros: ['Целосна сопственост', 'Custom domain и SSL', 'Вертикално скалирање'] },
  ];
  deployPlatforms.forEach((p, i) => {
    pair(`deployment.platforms.${i}.name`, p.name, deployPlatformsMk[i].name);
    pair(`deployment.platforms.${i}.tagline`, p.tagline, deployPlatformsMk[i].tagline);
    pair(`deployment.platforms.${i}.time`, p.time, deployPlatformsMk[i].time);
    pair(`deployment.platforms.${i}.difficulty`, p.difficulty, deployPlatformsMk[i].difficulty);
    list(`deployment.platforms.${i}.steps`, p.steps, deployPlatformsMk[i].steps);
    list(`deployment.platforms.${i}.pros`, p.pros, deployPlatformsMk[i].pros);
  });

  // WHATS INCLUDED
  pair('whatsIncluded.title', "What's", 'Што е');
  pair('whatsIncluded.titleHighlight', 'Included', 'вклучено');
  pair('whatsIncluded.sub', 'Everything you need to launch, customize, and scale.', 'Сè што ви треба за launch, customization и scale.');
  indexed('whatsIncluded.items', [
    { title: 'Full Source Code', desc: 'Clean, commented TypeScript codebase — no obfuscation, no lock-in' },
    { title: 'Database Schema', desc: 'Prisma models across both apps with migrations and comprehensive seed data' },
    { title: 'Documentation', desc: 'Step-by-step setup guides, API reference, and deployment instructions' },
    { title: 'Marketing Pages', desc: 'Home, About, Features, Pricing, FAQ, Contact, Careers — all included' },
    { title: 'Demo Accounts', desc: 'Pre-seeded demo users for every role — ready for instant exploration' },
    { title: 'One-Command Setup', desc: "npm run setup and you're live. Seed data, migrations, env — all automated" },
  ], [
    { title: 'Целосен изворен код', desc: 'Чист, коментиран TypeScript codebase — без obfuscation, без lock-in' },
    { title: 'Database Schema', desc: 'Prisma models низ двете apps со migrations и сеопфатни seed data' },
    { title: 'Документација', desc: 'Setup guides чекор-по-чекор, API reference и deployment инструкции' },
    { title: 'Marketing страници', desc: 'Home, About, Features, Pricing, FAQ, Contact, Careers — сè вклучено' },
    { title: 'Demo сметки', desc: 'Pre-seeded demo users за секоја улога — подготвени за моментално истражување' },
    { title: 'One-Command Setup', desc: 'npm run setup и сте активни. Seed data, migrations, env — сè автоматизирано' },
  ]);

  // HOW IT WORKS
  pair('howItWorks.badge', 'Get Started', 'Започнете');
  pair('howItWorks.title', 'Up and Running', 'Подигнато и');
  pair('howItWorks.titleHighlight', 'in Minutes', 'работи за минути');
  pair('howItWorks.sub', 'From download to deployment in four straightforward steps.', 'Од download до deployment во четири едноставни чекори.');
  indexed('howItWorks.steps', [
    { step: '01', title: 'Purchase & Download', desc: 'Choose a license that fits your use case. Download the complete source code with both ATS and HRMS applications.' },
    { step: '02', title: 'Configure & Setup', desc: 'Run the automated setup script. Configure your database connection, set environment variables, and seed demo data — all in one command.' },
    { step: '03', title: 'Customize & Brand', desc: 'Modify the clean TypeScript codebase to match your brand. Adjust colors, logos, features, and workflows to your requirements.' },
    { step: '04', title: 'Deploy & Launch', desc: 'Deploy to Vercel, Netlify, or your own server. The platform is production-ready with PostgreSQL and supports multi-tenant setups.' },
  ], [
    { step: '01', title: 'Купување и преземање', desc: 'Изберете license што одговара на вашиот use case. Преземете го целосниот source code со ATS и HRMS апликации.' },
    { step: '02', title: 'Конфигурирање и setup', desc: 'Пуштете го automated setup script. Конфигурирајте database connection, поставете environment variables и seed demo data — сè во една команда.' },
    { step: '03', title: 'Прилагодување и брендирање', desc: 'Модифицирајте го чистиот TypeScript codebase според вашиот brand. Прилагодете бои, logos, features и workflows.' },
    { step: '04', title: 'Deploy и launch', desc: 'Deploy на Vercel, Netlify или ваш server. Platform е production-ready со PostgreSQL и поддржува multi-tenant setups.' },
  ]);

  // WHY DEVLUMIQ
  pair('whyDevLumiq.title', 'Why', 'Зошто');
  pair('whyDevLumiq.titleHighlight', 'DevLumiq Suite?', 'DevLumiq Suite?');
  pair('whyDevLumiq.sub', 'Built by developers, for developers. No shortcuts, no mock data.', 'Изградено од developers, за developers. Без shortcuts, без mock data.');
  indexed('whyDevLumiq.reasons', [
    { title: 'Not a Prototype', desc: 'Every feature is fully database-backed with real API routes. Candidates, jobs, employees, payroll, leaves — all stored in PostgreSQL via Prisma ORM.' },
    { title: 'True Multi-Tenancy', desc: 'Both ATS and HRMS are built with company-level data isolation. Each signup creates an independent workspace with its own data, users, and settings.' },
    { title: 'Production Security', desc: 'Session auth with httpOnly cookies, bcrypt password hashing, rate limiting, HMAC webhook verification, CSRF protection, and role-based access control.' },
  ], [
    { title: 'Не е прототип', desc: 'Секоја функција е целосно database-backed со реални API routes. Кандидати, работни места, вработени, плата, отсуства — сè зачувано во PostgreSQL преку Prisma ORM.' },
    { title: 'Вистинска multi-tenancy', desc: 'ATS и HRMS се изградени со company-level data isolation. Секој signup создава независен workspace со свои податоци, users и settings.' },
    { title: 'Production безбедност', desc: 'Session auth со httpOnly cookies, bcrypt password hashing, rate limiting, HMAC webhook verification, CSRF protection и role-based access control.' },
  ]);

  // TESTIMONIALS / DEVELOPER EXPERIENCE
  pair('testimonials.badge', 'Developer Experience', 'Developer Experience');
  pair('testimonials.title', 'Built for', 'Направено за');
  pair('testimonials.titleHighlight', 'Developers', 'developers');
  pair('testimonials.sub', 'Every architectural decision is documented in the code. No hidden binaries, no magic — just clean, typed, production-grade TypeScript.', 'Секоја architectural decision е документирана во кодот. Без hidden binaries, без magic — само чист, typed, production-grade TypeScript.');
  indexed('testimonials.qualities', [
    { title: 'TypeScript Everywhere', desc: 'Zero JavaScript files in the source. Every component, API route, and utility is fully typed with strict mode enabled.', detail: 'Full TypeScript across ATS, HRMS, and landing page' },
    { title: 'Next.js 15 App Router', desc: 'Server Components for data fetching, Client Components for interactivity. Proper loading.tsx and error.tsx boundaries on every route.', detail: 'Turbopack dev, static export for deployment' },
    { title: 'Prisma ORM with Migrations', desc: '80+ relational models with proper indexes, foreign keys, and cascading deletes. Seed scripts included for realistic demo data.', detail: 'Migrations tracked in version control' },
    { title: 'RBAC + Multi-Tenant', desc: 'Company-level data isolation via middleware. Role-based access with 5 roles (Super Admin, Admin, Manager, Employee, Candidate).', detail: 'Middleware runs before every request' },
    { title: 'AI Without Vendor Lock-in', desc: 'Resume parsing works with OpenAI or a local rule-based fallback. If you cancel your API key, the app still functions normally.', detail: 'Fallback uses regex + NLP heuristics' },
    { title: 'One-Command Local Setup', desc: 'npm install && npx prisma migrate dev && npm run dev. The setup script creates the database, runs migrations, and seeds demo data automatically.', detail: 'Less than 15 minutes from clone to running' },
  ], [
    { title: 'TypeScript насекаде', desc: 'Нула JavaScript фајлови во source. Секоја component, API route и utility е fully typed со strict mode enabled.', detail: 'Целосен TypeScript низ ATS, HRMS и landing page' },
    { title: 'Next.js 15 App Router', desc: 'Server Components за data fetching, Client Components за interactivity. Правилни loading.tsx и error.tsx boundaries на секоја route.', detail: 'Turbopack dev, static export за deployment' },
    { title: 'Prisma ORM со Migrations', desc: '80+ relational models со proper indexes, foreign keys и cascading deletes. Seed scripts вклучени за realistic demo data.', detail: 'Migrations tracked in version control' },
    { title: 'RBAC + Multi-Tenant', desc: 'Company-level data isolation преку middleware. Role-based access со 5 улоги (Super Admin, Admin, Manager, Employee, Candidate).', detail: 'Middleware runs before every request' },
    { title: 'ВИ без vendor lock-in', desc: 'Resume parsing работи со OpenAI или local rule-based fallback. Ако го откажете API key, app сè уште функционира нормално.', detail: 'Fallback uses regex + NLP heuristics' },
    { title: 'One-Command Local Setup', desc: 'npm install && npx prisma migrate dev && npm run dev. Setup script ја создава базата, пушта migrations и seeds demo data автоматски.', detail: 'Помалку од 15 минути од clone до running' },
  ]);

  // CHANGELOG PREVIEW
  pair('changelogPreview.badge', "What's New", 'Што е ново');
  pair('changelogPreview.title', 'Continuously', 'Континуирано');
  pair('changelogPreview.titleHighlight', 'Improving', 'се подобрува');
  pair('changelogPreview.sub', 'Major v2 upgrade brings enterprise security, RBAC, optional AI, and deeper integrations. Check the changelog for full release notes.', 'Големото v2 ажурирање носи enterprise безбедност, RBAC, опционален AI и подлабоки интеграции. Проверете го дневникот на промени за целосни release notes.');
  pair('changelogPreview.includedNow', 'Included Now', 'Вклучено сега');
  pair('changelogPreview.viewFull', 'View Full Changelog', 'Погледни целосен дневник на промени');

  const cpReleases = [
    { version: 'v2.0', date: 'Latest', highlights: ['CSRF protection with origin validation', 'Redis-backed rate limiting', 'API key hashing for secure storage', 'Session token versioning & instant invalidation', 'Email verification & password reset flows', 'Security headers: CSP, HSTS, X-Frame-Options'] },
    { version: 'v2.0 — RBAC', date: 'Latest', highlights: ['Role-based access control with multiple roles', 'Permission guards on API routes', 'withPermission() middleware guards', 'Organization-scoped queries throughout'] },
    { version: 'v2.0 — AI', date: 'Latest', highlights: ['AI Resume Parsing with regex fallback', 'AI Candidate Ranking with skill-match fallback', 'AI Screening with rule-based verdict fallback', 'AI JD Generator with structured template fallback', 'AI Email Drafting with pre-built template fallback'] },
    { version: 'v2.0 — Integrations', date: 'Latest', highlights: ['Checkr background checks with HMAC verification', 'Zapier webhook triggers', 'Chrome Extension token auth for LinkedIn', 'WhatsApp Business API messaging', 'DocuSign stub workflow (SDK-ready)', 'S3 / Cloudflare R2 file storage'] },
  ];
  const cpReleasesMk = [
    { version: 'v2.0', date: 'Најново', highlights: ['CSRF заштита со origin validation', 'Redis rate limiting', 'API key hashing за безбедно складирање', 'Session token versioning и моментална инвалидација', 'Верификација на е-пошта и reset на лозинка', 'Безбедносни headers: CSP, HSTS, X-Frame-Options'] },
    { version: 'v2.0 — RBAC', date: 'Најново', highlights: ['Role-based access control со повеќе улоги', 'Permission guards на API routes', 'withPermission() middleware заштити', 'Organization-scoped queries низ целата апликација'] },
    { version: 'v2.0 — AI', date: 'Најново', highlights: ['AI Resume Parsing со regex fallback', 'AI Candidate Ranking со skill-match fallback', 'AI Screening со rule-based verdict fallback', 'AI JD Generator со structured template fallback', 'AI Email Drafting со pre-built template fallback'] },
    { version: 'v2.0 — Integrations', date: 'Најново', highlights: ['Checkr background checks со HMAC verification', 'Zapier webhook triggers', 'Chrome Extension token auth for LinkedIn', 'WhatsApp Business API messaging', 'DocuSign stub workflow (SDK-ready)', 'S3 / Cloudflare R2 file storage'] },
  ];
  cpReleases.forEach((rel, i) => {
    pair(`changelogPreview.releases.${i}.version`, rel.version, cpReleasesMk[i].version);
    pair(`changelogPreview.releases.${i}.date`, rel.date, cpReleasesMk[i].date);
    list(`changelogPreview.releases.${i}.highlights`, rel.highlights, cpReleasesMk[i].highlights);
  });

  // LICENSING
  pair('licensing.badge', 'Licensing', 'Лиценцирање');
  pair('licensing.title', 'Two Licenses.', 'Две лиценци.');
  pair('licensing.titleHighlight', 'Choose Yours.', 'Изберете ја вашата.');
  pair('licensing.sub', 'Both licenses include the complete source code for ATS and HRMS. Pricing depends on the marketplace where you purchase.', 'Двете лиценци вклучуваат целосен source code за ATS и HRMS. Цената зависи од marketplace каде што купувате.');
  pair('licensing.regular.title', 'Regular License', 'Regular License');
  pair('licensing.regular.desc', 'For a single end product where end users are not charged for access. Ideal for internal tools, company portals, or personal projects.', 'За еден end product каде end users не се наплатуваат за пристап. Идеално за internal tools, company portals или personal projects.');
  pair('licensing.extended.badge', 'For SaaS Products', 'За SaaS производи');
  pair('licensing.extended.title', 'Extended License', 'Extended License');
  pair('licensing.extended.desc', 'For a single SaaS product where end users are charged for access. Ideal for launching your own HR platform or multi-tenant service.', 'За еден SaaS product каде end users се наплатуваат за пристап. Идеално за launch на ваш HR platform или multi-tenant service.');
  pair('licensing.comparisonTitle', 'Detailed License Comparison', 'Детална споредба на лиценци');
  pair('licensing.table.included', "What's Included", 'Што е вклучено');
  pair('licensing.table.regular', 'Regular', 'Regular');
  pair('licensing.table.extended', 'Extended', 'Extended');
  pair('licensing.note', 'One-time purchase — no recurring fees, no per-seat pricing. Updates included with your license.', 'Еднократна купување — без recurring fees, без per-seat pricing. Updates вклучени со вашата license.');

  list('licensing.regular.items', ['Full ATS + HRMS source code', 'All database models & migrations', 'AI features included', 'Updates included', 'Use for one project'], ['Целосен ATS + HRMS source code', 'Сите database models и migrations', 'ВИ функции вклучени', 'Ажурирања вклучени', 'Употреба за еден проект']);
  list('licensing.extended.items', ['Everything in Regular License', 'Charge end-users for access', 'SaaS / subscription model allowed', 'Multi-tenant deployment', 'White-label & rebrand permitted'], ['Сè од Regular License', 'Наплата на end-users за пристап', 'SaaS / subscription модел дозволен', 'Multi-tenant поставување', 'White-label и rebrand дозволени']);

  list('licensing.rows', [
    'Full ATS source code', 'Full HRMS source code', 'Prisma database models',
    'AI features (resume parsing, ranking, JD generation)', 'Chrome extension for LinkedIn import',
    'Multi-language i18n support', 'Marketing & landing pages included', 'Pre-seeded demo data & accounts',
    'Documentation & setup guides', 'Updates included', 'Use in a single end product',
    'End users can be charged for access', 'SaaS / subscription model allowed',
    'Multi-tenant deployment for clients', 'White-label & rebrand permitted',
  ], [
    'Целосен ATS source code', 'Целосен HRMS source code', 'Prisma database models',
    'ВИ функции (resume parsing, ranking, JD generation)', 'Chrome Extension за LinkedIn увоз',
    'Multi-language i18n поддршка', 'Marketing и landing страници вклучени', 'Pre-seeded demo data и сметки',
    'Документација и setup guides', 'Ажурирања вклучени', 'Употреба во еден end product',
    'End users можат да се наплатуваат за пристап', 'SaaS / subscription модел дозволен',
    'Multi-tenant поставување за клиенти', 'White-label и rebrand дозволени',
  ]);

  // DEMO CTA
  pair('demoCTA.title', 'See It in Action', 'Видете го во акција');
  pair('demoCTA.sub', 'Explore core ATS and HRMS workflows with pre-loaded demo data. No signup required — choose a role for a read-only preview (requires demo seed data).', 'Истражете core ATS и HRMS workflows со pre-loaded demo data. Без регистрација — изберете улога за read-only preview (бара demo seed data).');
  pair('demoCTA.mainButton', 'Try Interactive Demo', 'Пробај интерактивно демо');
  pair('demoCTA.meta', 'No signup required • Read-only demo • All roles available', 'Без регистрација • Read-only demo • Сите улоги достапни');
  pair('demoCTA.atsButton', 'Try ATS Demo', 'Пробај ATS демо');
  pair('demoCTA.hrmsButton', 'Try HRMS Demo', 'Пробај HRMS демо');
  pair('demoCTA.haveAccount', 'Already have an account?', 'Веќе имате сметка?');
  pair('demoCTA.signIn', 'Sign in to your account →', 'Најавете се на вашата сметка →');
  list('demoCTA.perks', ['No credit card', 'Pre-loaded data', 'All roles available'], ['Без кредитна картичка', 'Претходно вчитани податоци', 'Сите улоги достапни']);

  // FAQ
  pair('faq.title', 'Frequently Asked', 'Често поставувани');
  pair('faq.titleHighlight', 'Questions', 'прашања');
  pair('faq.sub', 'Common questions about DevLumiq Suite, licensing, and setup.', 'Чести прашања за DevLumiq Suite, лиценцирање и setup.');

  indexed('faq.items', [
    { q: 'What tech stack does DevLumiq Suite use?', a: 'Both applications are built with Next.js 15 (App Router), React 19, TypeScript, Prisma ORM, PostgreSQL, and Tailwind CSS. The ATS also uses Framer Motion for animations and Chart.js for analytics dashboards.' },
    { q: 'Is the source code included?', a: 'Yes. Both licenses include the complete, unobfuscated TypeScript source code for the ATS, HRMS, Chrome extension, and this landing page. No locked files or compiled bundles.' },
    { q: 'What is the difference between Regular and Extended licenses?', a: 'The Regular license allows use in a single end product where users are not charged. The Extended license permits charging end users for access — suitable for SaaS, subscription, or multi-tenant commercial products.' },
    { q: 'Do the AI features require an API key?', a: 'No. All AI features (resume parsing, candidate ranking, screening) work without an OpenAI key using built-in rule-based fallbacks. Adding an OpenAI key enables GPT-powered enhancements for more advanced results.' },
    { q: 'Can I deploy this on my own server?', a: 'Yes. DevLumiq Suite can be deployed anywhere Node.js runs — Vercel, Netlify, AWS, DigitalOcean, or your own VPS. It uses PostgreSQL as the database, which can be hosted on services like Neon, Supabase, or self-managed.' },
    { q: 'How many database models are included?', a: 'Dozens of Prisma models across both applications covering candidates, jobs, pipelines, employees, attendance, payroll, leaves, performance reviews, training, expenses, assets, and more.' },
    { q: 'Is multi-tenancy built in?', a: 'Yes. Both ATS and HRMS are built with company-level data isolation. Each registered company gets its own workspace with separate data, users, roles, and settings. This is ideal for SaaS deployments under the Extended license.' },
    { q: 'What languages are supported?', a: 'English and Macedonian (mk) are selectable UI locales today across the landing site, ATS, and HRMS. Additional translation strings exist in the codebase as packs for future locales — they are not fully wired as selectable languages yet.' },
  ], [
    { q: 'Кој tech stack го користи DevLumiq Suite?', a: 'Двете апликации се изградени со Next.js 15 (App Router), React 19, TypeScript, Prisma ORM, PostgreSQL и Tailwind CSS. ATS исто така користи Framer Motion за анимации и Chart.js за analytics dashboards.' },
    { q: 'Дали е вклучен изворниот код?', a: 'Да. Двете лиценци вклучуваат целосен, unobfuscated TypeScript source code за ATS, HRMS, Chrome Extension и оваа landing page. Без locked files или compiled bundles.' },
    { q: 'Која е разликата помеѓу Regular и Extended licenses?', a: 'Regular license дозволува употреба во еден end product каде users не се наплатуваат. Extended license дозволува наплата на end users — погодно за SaaS, subscription или multi-tenant commercial products.' },
    { q: 'Дали ВИ функциите бараат API key?', a: 'Не. Сите ВИ функции (resume parsing, candidate ranking, screening) работат без OpenAI key со built-in rule-based fallbacks. Додавање OpenAI key овозможува GPT-powered подобрувања.' },
    { q: 'Дали можам да deploy на мој server?', a: 'Да. DevLumiq Suite може да се deploy насекаде каде Node.js работи — Vercel, Netlify, AWS, DigitalOcean или ваш VPS. Користи PostgreSQL како database, hostable на Neon, Supabase или self-managed.' },
    { q: 'Колку database models се вклучени?', a: 'Десетици Prisma models низ двете апликации покриваат кандидати, работни места, pipeline-и, вработени, присуство, плата, отсуства, оценување на перформанси, обуки, трошоци, средства и повеќе.' },
    { q: 'Дали multi-tenancy е вградено?', a: 'Да. ATS и HRMS се изградени со company-level data isolation. Секоја регистрирана компанија добива свој workspace со одделни податоци, users, roles и settings. Идеално за SaaS deployments под Extended license.' },
    { q: 'Кои јазици се поддржани?', a: 'Англиски и македонски (mk) се selectable UI locales денес низ landing site, ATS и HRMS. Дополнителни translation strings постојат во codebase како packs за идни locales — сè уште не се fully wired како selectable languages.' },
  ]);

  // FINAL CTA
  pair('finalCTA.title', 'Ready to Transform Your', 'Подготвени да ги трансформирате вашите');
  pair('finalCTA.titleHighlight', 'HR Operations?', 'HR операции?');
  pair('finalCTA.sub', 'Full source code for ATS + HRMS, or create a hosted workspace to explore before you buy. Try the read-only demo or register for a unified workspace.', 'Целосен source code за ATS + HRMS, или создајте hosted workspace за exploration пред купување. Пробајте read-only demo или register за unified workspace.');
  pair('finalCTA.start', 'Create Workspace', 'Креирај простор');
  pair('finalCTA.demo', 'Try Demo', 'Пробај демо');
  pair('finalCTA.noSignup', 'No Signup', 'Без регистрација');
}
