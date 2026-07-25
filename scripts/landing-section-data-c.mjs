/** Pages: features → docs */
export function addPages(en, mk, { pair, indexed, list }) {
  // FEATURES PAGE
  pair('featuresPage.badge', 'Feature Deep Dive', 'Детален преглед на функции');
  pair('featuresPage.title', 'Every Feature,', 'Секоја функција,');
  pair('featuresPage.titleHighlight', 'Documented & Real.', 'документирана и реална.');
  pair('featuresPage.sub', 'No placeholder text. Core modules below are implemented and database-backed. The live demo is read-only; stubs and planned items are labeled in the checklist.', 'Без placeholder текст. Основните модули подолу се имплементирани и поддржани од база. Демото е read-only; stub и планирани ставки се означени во контролната листа.');
  pair('featuresPage.tab.ats', 'Applicant Tracking System', 'Систем за следење на апликанти');
  pair('featuresPage.tab.atsShort', 'ATS', 'ATS');
  pair('featuresPage.tab.hrms', 'HR Management System', 'Систем за управување со човечки ресурси');
  pair('featuresPage.tab.hrmsShort', 'HRMS', 'HRMS');
  pair('featuresPage.shared.badge', 'Shared Infrastructure', 'Споделена инфраструктура');
  pair('featuresPage.shared.title', 'What Powers', 'Што го напојува');
  pair('featuresPage.shared.titleHighlight', 'Both Apps', 'двете апликации');
  pair('featuresPage.shared.sub', 'Common architecture that makes the suite secure, scalable, and deployment-ready.', 'Заедничка архитектура што го прави suite безбеден, скалабилен и подготвен за поставување.');
  pair('featuresPage.checklist.title', 'The Complete', 'Целосна');
  pair('featuresPage.checklist.titleHighlight', 'Checklist', 'контролна листа');
  pair('featuresPage.checklist.sub', 'A transparent list of what is implemented versus what is planned.', 'Транспарентна листа на што е имплементирано наспроти што е планирано.');
  pair('featuresPage.checklist.atsTitle', 'ATS Modules', 'ATS модули');
  pair('featuresPage.checklist.hrmsTitle', 'HRMS Modules', 'HRMS модули');
  pair('featuresPage.checklist.status.live', 'live', 'активно');
  pair('featuresPage.checklist.status.ready', 'ready', 'подготвено');
  pair('featuresPage.checklist.status.planned', 'planned', 'планирано');

  const fpAts = [
    { title: 'Kanban Pipeline', desc: 'Drag-and-drop candidate pipeline with real-time stage changes. Every move is persisted to PostgreSQL instantly.', tags: ['Real-time', 'Database-backed'] },
    { title: 'AI Resume Parsing', desc: 'Extract skills, experience, education, and contact details from PDF/DOCX resumes. Works without an OpenAI key using rule-based fallbacks.', tags: ['Fallback included', 'GPT-enhanced'] },
    { title: 'AI Candidate Ranking', desc: 'Score and rank applicants against job descriptions automatically. Configurable scoring weights per role.', tags: ['Configurable', 'Explainable'] },
    { title: 'Interview Scheduling', desc: 'FullCalendar integration with availability slots, interviewer assignment, and automated reminder emails.', tags: ['Google/Outlook ready', 'Reminders'] },
    { title: 'Email Sequences', desc: 'Automated drip campaigns, offer letters, and rejection emails with variable substitution and templates.', tags: ['Templates', 'Variables'] },
    { title: 'Careers Portal', desc: 'Branded public job board with custom application forms, social sharing, and SEO-optimized job listings.', tags: ['SEO-ready', 'Social share'] },
    { title: 'Chrome Extension', desc: 'Import LinkedIn profiles directly into your candidate database with one click. Extracts name, title, company, and profile URL.', tags: ['LinkedIn', 'One-click'] },
    { title: 'Recruitment Analytics', desc: 'Pipeline velocity, time-to-hire, source quality, and offer acceptance rates with PDF and Excel export.', tags: ['Exportable', 'Real-time'] },
    { title: 'Smart Search & Filter', desc: 'Full-text search across candidates, jobs, and applications. Filter by skills, experience, stage, source, and date range.', tags: ['Full-text', 'Advanced filters'] },
    { title: 'Offer Letter Builder', desc: 'Generate branded offer letters with dynamic fields, e-signature stubs, and DocuSign SDK integration path.', tags: ['Dynamic fields', 'E-sign ready'] },
    { title: 'Inbox & Messages', desc: 'Unified inbox for candidate communications. Threaded conversations, read receipts, and bulk messaging.', tags: ['Threaded', 'Bulk send'] },
    { title: 'Skill Assessments', desc: 'Create custom assessments, assign to candidates, and auto-score responses. Integration stubs for HackerRank and Codility.', tags: ['Auto-scored', 'Custom'] },
  ];
  const fpAtsMk = [
    { title: 'Kanban Pipeline', desc: 'Pipeline на кандидати со влечење и пуштање; промени на фази во реално време. Секое движење се зачувува во PostgreSQL веднаш.', tags: ['Во реално време', 'Поддржано од база'] },
    { title: 'ВИ парсирање на CV', desc: 'Извлекува вештини, искуство, образование и контакт податоци од PDF/DOCX CV. Работи без OpenAI клуч со rule-based fallbacks.', tags: ['Fallback вклучен', 'GPT-подобрено'] },
    { title: 'ВИ рангирање на кандидати', desc: 'Оценува и рангира апликанти според описи на работни места автоматски. Конфигурирачки тежини за оценување по улога.', tags: ['Конфигурирачко', 'Објасливо'] },
    { title: 'Закажување интервјуа', desc: 'FullCalendar интеграција со слотови за достапност, доделување интервјуери и автоматизирани потсетници по е-пошта.', tags: ['Google/Outlook подготвено', 'Потсетници'] },
    { title: 'Е-пошта секвенци', desc: 'Автоматизирани drip кампањи, понуди и одбивања по е-пошта со замена на променливи и шаблони.', tags: ['Шаблони', 'Променливи'] },
    { title: 'Портал за кариера', desc: 'Брендирана јавна табла за работа со прилагодени форми за апликација, споделување на социјални мрежи и SEO-оптимизирани огласи.', tags: ['SEO-подготвено', 'Споделување'] },
    { title: 'Chrome Extension', desc: 'Увези LinkedIn профили директно во базата на кандидати со еден клик. Извлекува име, титула, компанија и URL на профилот.', tags: ['LinkedIn', 'Еден клик'] },
    { title: 'Регрутациска аналитика', desc: 'Брзина на pipeline, време до вработување, квалитет на извори и стапки на прифаќање понуди со PDF и Excel извоз.', tags: ['Извозливо', 'Во реално време'] },
    { title: 'Паметно пребарување и филтри', desc: 'Full-text пребарување низ кандидати, работни места и апликации. Филтрирање по вештини, искуство, фаза, извор и временски опсег.', tags: ['Full-text', 'Напредни филтри'] },
    { title: 'Генератор на понуди', desc: 'Генерирај брендирани понуди со динамички полиња, stub за е-потпис и DocuSign SDK integration path.', tags: ['Динамички полиња', 'Е-потпис подготвено'] },
    { title: 'Inbox и пораки', desc: 'Обединет inbox за комуникација со кандидати. Нишки разговори, потврди за читање и масовно испраќање.', tags: ['Нишки', 'Масовно испраќање'] },
    { title: 'Проценки на вештини', desc: 'Креирај прилагодени проценки, додели на кандидати и автоматски оцени одговори. Integration stubs за HackerRank и Codility.', tags: ['Авто-оценето', 'Прилагодено'] },
  ];
  fpAts.forEach((f, i) => {
    pair(`featuresPage.ats.features.${i}.title`, f.title, fpAtsMk[i].title);
    pair(`featuresPage.ats.features.${i}.desc`, f.desc, fpAtsMk[i].desc);
    list(`featuresPage.ats.features.${i}.tags`, f.tags, fpAtsMk[i].tags);
  });

  const fpHrms = [
    { title: 'Employee Directory', desc: 'Complete employee profiles with org chart visualization, department management, and advanced search.', tags: ['Org chart', 'Search'] },
    { title: 'Attendance & Timesheets', desc: 'Daily check-in/out with geolocation stubs, shift management, weekly timesheet submission, and approval workflows.', tags: ['Shift management', 'Approvals'] },
    { title: 'Leave Management', desc: 'Leave types, balance tracking, multi-level approvals, calendar view, and annual carry-forward rules.', tags: ['Multi-level', 'Carry-forward'] },
    { title: 'Payroll & Tax', desc: 'CTC breakdown, salary structures, payslip generation, and tax declarations (80C, HRA, LTA, TDS).', tags: ['Payslips', 'Tax declarations'] },
    { title: 'Performance Reviews', desc: 'Scheduled reviews, 360-degree feedback, goal tracking, rating calibration, and anonymous feedback collection.', tags: ['360 feedback', 'Calibration'] },
    { title: 'Onboarding & Offboarding', desc: 'Checklists, task tracking, buddy assignment, orientation scheduling, and exit interview workflows.', tags: ['Checklists', 'Exit interviews'] },
    { title: 'Training Programs', desc: 'Training catalogue, enrollments, attendance tracking, completion certificates, and post-training feedback.', tags: ['Certificates', 'Feedback'] },
    { title: 'Expenses & Benefits', desc: 'Expense claims with receipt upload, multi-level approval workflows, benefit plans, and compensation reviews.', tags: ['Receipt upload', 'Workflows'] },
    { title: 'Asset Management', desc: 'Track company assets assigned to employees. Assignment history, condition logs, and return reminders.', tags: ['Assignment log', 'Reminders'] },
    { title: 'Document Vault', desc: 'Secure document storage for employee records, contracts, and compliance documents with access control.', tags: ['Access control', 'Compliance'] },
    { title: 'Mobile-First UI', desc: 'Every HRMS module is fully responsive. Supervisors can approve requests from any device without an app install.', tags: ['Responsive', 'No install'] },
    { title: 'HR Analytics Dashboard', desc: 'Headcount trends, attrition rates, leave utilization, payroll summaries, and training completion metrics.', tags: ['Trends', 'Exportable'] },
  ];
  const fpHrmsMk = [
    { title: 'Директориум на вработени', desc: 'Целосни профили на вработени со визуализација на органограм, управување со оддели и напредно пребарување.', tags: ['Органограм', 'Пребарување'] },
    { title: 'Присуство и работни листи', desc: 'Дневно пријавување/одјавување со geolocation stubs, управување со смени, неделно поднесување на работни листи и workflow за одобрување.', tags: ['Управување со смени', 'Одобрувања'] },
    { title: 'Управување со отсуство', desc: 'Типови отсуство, следење на салда, повеќестепено одобрување, календар и годишни правила за пренос.', tags: ['Повеќестепено', 'Пренос'] },
    { title: 'Плата и даноци', desc: 'CTC разбивка, структури на плата, генерирање на платни ливчиња и даночни декларации (80C, HRA, LTA, TDS).', tags: ['Платни ливчиња', 'Даночни декларации'] },
    { title: 'Оценување на перформанси', desc: 'Закажани прегледи, 360-степени повратни информации, следење на цели, калибрација на оцени и анонимно собирање повратни информации.', tags: ['360 повратни информации', 'Калибрација'] },
    { title: 'Воведување и напуштање', desc: 'Контролни листи, следење на задачи, доделување buddy, закажување ориентација и workflow за излезни интервјуа.', tags: ['Контролни листи', 'Излезни интервјуа'] },
    { title: 'Обуки', desc: 'Каталог на обуки, пријави, следење на присуство, сертификати за завршување и повратни информации по обука.', tags: ['Сертификати', 'Повратни информации'] },
    { title: 'Трошоци и бенефиции', desc: 'Барања за трошоци со upload на сметки, повеќестепен workflow за одобрување, планови за бенефиции и преглед на компензации.', tags: ['Upload на сметки', 'Workflow-и'] },
    { title: 'Управување со средства', desc: 'Следење на средства на компанијата доделени на вработени. Историја на доделување, евиденција на состојба и потсетници за враќање.', tags: ['Евиденција на доделување', 'Потсетници'] },
    { title: 'Трезор за документи', desc: 'Безбедно складирање на документи за записи на вработени, договори и compliance документи со контрола на пристап.', tags: ['Контрола на пристап', 'Compliance'] },
    { title: 'Mobile-First UI', desc: 'Секој HRMS модул е целосно responsive. Супервизорите можат да одобруваат барања од секој уред без инсталација на апликација.', tags: ['Responsive', 'Без инсталација'] },
    { title: 'HR аналитичка табла', desc: 'Трендови на број на вработени, стапки на одлив, искористеност на отсуство, резимеа на плата и метрики за завршување на обуки.', tags: ['Трендови', 'Извозливо'] },
  ];
  fpHrms.forEach((f, i) => {
    pair(`featuresPage.hrms.features.${i}.title`, f.title, fpHrmsMk[i].title);
    pair(`featuresPage.hrms.features.${i}.desc`, f.desc, fpHrmsMk[i].desc);
    list(`featuresPage.hrms.features.${i}.tags`, f.tags, fpHrmsMk[i].tags);
  });

  indexed('featuresPage.shared.items', [
    { title: 'Multi-Tenant Architecture', desc: 'Each company gets isolated data, users, roles, and settings. One deployment serves unlimited organizations.' },
    { title: 'RBAC & Permissions', desc: '5 role levels with 30+ granular permissions enforced across 44+ API routes via middleware guards.' },
    { title: 'API-First Design', desc: '200+ REST endpoints with OpenAPI-compatible patterns. Webhooks with HMAC signatures for secure integrations.' },
    { title: '2-Language i18n', desc: 'English and Macedonian (mk) UI locales today, with additional translation packs in the codebase for future locales.' },
  ], [
    { title: 'Multi-Tenant архитектура', desc: 'Секоја компанија добива изолирани податоци, корисници, улоги и поставки. Едно поставување служи неограничен број организации.' },
    { title: 'RBAC и дозволи', desc: '5 нивоа на улоги со 30+ грануларни дозволи применети низ 44+ API routes преку middleware guards.' },
    { title: 'API-First дизајн', desc: '200+ REST крајни точки со OpenAPI-compatible patterns. Webhooks со HMAC потписи за безбедни интеграции.' },
    { title: '2-јазичен i18n', desc: 'Англиски и македонски (mk) UI локали денес, со дополнителни пакети за превод во codebase за идни локали.' },
  ]);

  const fpCheckAts = [
    'Candidate CRUD & Profiles', 'Kanban Pipeline', 'AI Resume Parsing', 'AI Ranking & Screening',
    'Interview Scheduling', 'Email Sequences', 'Careers Public Portal', 'Chrome Extension',
    'Analytics & Reports', 'WhatsApp Messaging', 'Background Check Stub', 'Job Board Auto-Posting',
  ];
  const fpCheckHrms = [
    'Employee Directory', 'Org Chart', 'Attendance & Timesheets', 'Leave Management',
    'Payroll & Tax', 'Performance Reviews', 'Onboarding / Offboarding', 'Training Programs',
    'Expenses & Benefits', 'Asset Management', 'Help Desk', 'Surveys & Polls',
  ];
  list('featuresPage.checklist.atsItems', fpCheckAts, [
    'CRUD и профили на кандидати', 'Kanban Pipeline', 'ВИ парсирање на CV', 'ВИ рангирање и преглед',
    'Закажување интервјуа', 'Е-пошта секвенци', 'Јавен портал за кариера', 'Chrome Extension',
    'Аналитика и извештаи', 'WhatsApp пораки', 'Stub за проверка на позадина', 'Автоматско објавување на огласни табли',
  ]);
  list('featuresPage.checklist.hrmsItems', fpCheckHrms, [
    'Директориум на вработени', 'Органограм', 'Присуство и работни листи', 'Управување со отсуство',
    'Плата и даноци', 'Оценување на перформанси', 'Воведување / напуштање', 'Програми за обука',
    'Трошоци и бенефиции', 'Управување со средства', 'Help Desk', 'Анкети и гласања',
  ]);
  list('featuresPage.checklist.atsStatus', ['live','live','live','live','live','live','live','live','live','ready','ready','planned'], ['активно','активно','активно','активно','активно','активно','активно','активно','активно','подготвено','подготвено','планирано']);
  list('featuresPage.checklist.hrmsStatus', ['live','live','live','live','live','live','live','live','live','live','ready','planned'], ['активно','активно','активно','активно','активно','активно','активно','активно','активно','активно','подготвено','планирано']);

  // PRICING PAGE
  pair('pricingPage.badge', 'Transparent Pricing', 'Транспарентни цени');
  pair('pricingPage.title', 'One-Time Purchase.', 'Еднократна купување.');
  pair('pricingPage.titleHighlight', 'Lifetime Value.', 'Доживотна вредност.');
  pair('pricingPage.sub', 'No subscriptions. No per-seat fees. No hidden costs. Choose a license that matches your use case and own the code forever.', 'Без претплати. Без per-seat надоместоци. Без скриени трошоци. Изберете license што одговара на вашиот use case и поседувајте го кодот засекогаш.');
  pair('pricingPage.contactPrice', 'Contact for Pricing', 'Контактирајте за цена');
  pair('pricingPage.regular.cta', 'Get Regular License', 'Добиј Regular License');
  pair('pricingPage.extended.cta', 'Get Extended License', 'Добиј Extended License');
  pair('pricingPage.faq.title', 'Common Questions About Pricing', 'Чести прашања за цени');
  pair('pricingPage.faq.sub', 'Straight answers. No surprises.', 'Директни одговори. Без изненадувања.');
  pair('pricingPage.marketplaceNote', 'Available on marketplace — download instantly after purchase.', 'Достапно на marketplace — преземете веднаш по купување.');

  indexed('pricingPage.faq.items', [
    { q: 'How is pricing determined?', a: 'Pricing is set by the marketplace where the product is listed. Contact us for current rates and any active promotions.' },
    { q: 'Can I upgrade from Regular to Extended?', a: 'Yes. Contact us and we will provide an upgrade path where you only pay the difference.' },
    { q: "What does 'one end product' mean?", a: 'One deployed instance or branded application. You can modify the code freely, but reselling the raw source requires Extended.' },
    { q: 'Do you offer refunds?', a: 'Due to the nature of source code, we do not offer refunds. Please explore the live demo thoroughly before purchasing.' },
    { q: 'Are there per-seat charges?', a: 'No. The license covers unlimited users within your single end product. You control your infrastructure costs.' },
    { q: 'What about installation support?', a: 'Documentation is comprehensive. For hands-on help, we offer a paid onboarding package — contact us for details.' },
  ], [
    { q: 'Како се одредува цената?', a: 'Цената ја одредува marketplace каде што е листиран производот. Контактирајте не за тековни цени и активни промоции.' },
    { q: 'Дали можам upgrade од Regular во Extended?', a: 'Да. Контактирајте не и ќе обезбедиме upgrade path каде плаќате само разлика.' },
    { q: "Што значи 'one end product'?", a: 'Една deployed instance или branded application. Можете слободно да го модифицирате кодот, но препродажба на raw source бара Extended.' },
    { q: 'Дали нудите refunds?', a: 'Поради природата на source code, не нудиме refunds. Истражете го live demo темелно пред купување.' },
    { q: 'Дали има per-seat charges?', a: 'Не. License покрива unlimited users во вашиот single end product. Вие ја контролирате infrastructure costs.' },
    { q: 'Што со installation support?', a: 'Документацијата е сеопфатна. За hands-on помош, нудиме paid onboarding package — контактирајте не за детали.' },
  ]);

  // ABOUT PAGE
  pair('aboutPage.badge', 'About DevLumiq Suite', 'За DevLumiq Suite');
  pair('aboutPage.title', 'Built by Developers,', 'Изградено од програмери,');
  pair('aboutPage.titleHighlight', 'For Developers.', 'за програмери.');
  pair('aboutPage.sub', 'DevLumiq Suite started as a single question: why is every HR SaaS either a black box or a half-baked tutorial project? We built the middle ground — a production-ready, fully source-included platform you can actually own, customize, and deploy.', 'DevLumiq Suite започна како едно прашање: зошто секој HR SaaS е или black box или недовршен tutorial проект? Го изградивме средниот пат — production-ready, целосно source-included платформа што навистина можете да ја поседувате, прилагодите и deploy-ирате.');
  pair('aboutPage.mission.badge', 'Our Mission', 'Нашата мисија');
  pair('aboutPage.mission.title', 'Own Your', 'Поседувајте ја');
  pair('aboutPage.mission.titleHighlight', 'Infrastructure', 'вашата инфраструктура');
  pair('aboutPage.mission.desc', 'We believe HR and recruitment software should not be a recurring tax on your business. You should own the code, own the data, and own the roadmap. DevLumiq Suite gives you a head start — not a handcuff.', 'Веруваме дека HR и регрутацискиот софтвер не треба да бидат повторлива данок на вашиот бизнис. Треба да ја поседувате кодот, податоците и патната карта. DevLumiq Suite ви дава предност — не окови.');
  list('aboutPage.mission.items', [
    'Full TypeScript source code with no obfuscation',
    'PostgreSQL + Prisma — no proprietary database lock-in',
    'Self-host on Vercel, Netlify, AWS, or your own VPS',
    'One-time license with updates included',
    'Clean architecture that your team can extend',
  ], [
    'Целосен TypeScript source code без obfuscation',
    'PostgreSQL + Prisma — без proprietary database lock-in',
    'Self-host на Vercel, Netlify, AWS или ваш VPS',
    'One-time license со updates included',
    'Clean architecture што вашиот тим може да ја проширува',
  ]);
  indexed('aboutPage.stats', [
    { label: 'Apps', value: '2', sub: 'ATS + HRMS' },
    { label: 'Models', value: 'Many', sub: 'Prisma schemas' },
    { label: 'APIs', value: 'Many', sub: 'REST endpoints' },
    { label: 'Languages', value: 'Multiple', sub: 'i18n ready' },
  ], [
    { label: 'Апликации', value: '2', sub: 'ATS + HRMS' },
    { label: 'Модели', value: 'Many', sub: 'Prisma schemas' },
    { label: 'API-ја', value: 'Many', sub: 'REST крајни точки' },
    { label: 'Јазици', value: 'Multiple', sub: 'i18n подготвено' },
  ]);
  pair('aboutPage.values.title', 'What We', 'Во што');
  pair('aboutPage.values.titleHighlight', 'Believe In', 'веруваме');
  pair('aboutPage.values.sub', 'These principles guide every feature, every schema, and every line of documentation.', 'Овие принципи го водат секоја функција, секоја шема и секоја линија документација.');
  indexed('aboutPage.values', [
    { title: 'Code Quality First', desc: 'Every line is written to be read, maintained, and extended. Strict TypeScript, clean Prisma schemas, and zero obfuscation.' },
    { title: 'Security by Design', desc: 'Auth, rate limiting, CSRF, CSP, and multi-tenancy are not plugins — they are foundational architectural decisions.' },
    { title: 'Ship Faster', desc: 'One-command setup, pre-seeded demo data, and comprehensive documentation mean you go from download to deployed in hours.' },
    { title: 'Developer Experience', desc: 'We dogfood our own stack. If it frustrates us, we fix it. That is why the setup script exists and the docs are thorough.' },
  ], [
    { title: 'Квалитет на кодот на прво место', desc: 'Секоја линија е напишана да се чита, одржува и проширува. Strict TypeScript, чисти Prisma schemas и zero obfuscation.' },
    { title: 'Безбедност по дизајн', desc: 'Auth, rate limiting, CSRF, CSP и multi-tenancy не се plugins — се основни архитектонски одлуки.' },
    { title: 'Побрзо пуштање', desc: 'One-command setup, pre-seeded demo data и сеопфатна документација значи од download до deployed за часови.' },
    { title: 'Developer Experience', desc: 'Го користиме сопствениот stack. Ако нешто не функционира, го поправаме. Затоа постои setup script и темелна документација.' },
  ]);
  pair('aboutPage.cta.title', 'Want to Know', 'Сакате да');
  pair('aboutPage.cta.titleHighlight', 'More?', 'довечете повеќе?');
  pair('aboutPage.cta.sub', 'Explore the full source, read the API docs, or reach out with questions. We are builders too — we reply.', 'Истражете го целосниот source, прочитајте ја API документацијата или контактирајте не со прашања. И ние сме builders — одговараме.');
  pair('aboutPage.cta.start', 'Get Started', 'Започнете');
  pair('aboutPage.cta.contact', 'Contact Us', 'Контактирајте не');

  // CONTACT PAGE
  pair('contactPage.badge', 'Get in Touch', 'Стапи во контакт');
  pair('contactPage.title', "We're Here to", 'Тука сме за да');
  pair('contactPage.titleHighlight', 'Help You Ship.', 'ви помогнеме да пуштите.');
  pair('contactPage.sub', 'Questions about licensing, customization, deployment, or enterprise needs? Reach out and a real human will respond.', 'Прашања за лиценцирање, прилагодување, поставување или enterprise потреби? Пишете ни и вистински човек ќе одговори.');
  pair('contactPage.infoTitle', 'Contact Information', 'Контакт информации');
  pair('contactPage.infoSub', 'We aim to respond as quickly as possible. For technical questions, include your stack and deployment target.', 'Настојуваме да одговориме што побрзо. За технички прашања, наведете го вашиот stack и цел за поставување.');
  pair('contactPage.email.title', 'Email', 'Е-пошта');
  pair('contactPage.email.address', 'devanshusaini72@gmail.com', 'devanshusaini72@gmail.com');
  pair('contactPage.email.note', 'General inquiries & licensing', 'Општи прашања и лиценцирање');
  pair('contactPage.commonQuestions', 'Common Questions', 'Чести прашања');
  list('contactPage.sidebarQuestions', [
    'Difference between Regular and Extended license?',
    'How do I upgrade from v1 to v2?',
    'Can I remove the DevLumiq Suite branding?',
    'Do you offer installation support?',
  ], [
    'Разлика помеѓу Regular и Extended license?',
    'Како да upgrade од v1 во v2?',
    'Дали можам да го отстранам DevLumiq Suite branding?',
    'Дали нудите installation support?',
  ]);
  pair('contactPage.form.name', 'Name', 'Име');
  pair('contactPage.form.email', 'Email', 'Е-пошта');
  pair('contactPage.form.subject', 'Subject', 'Наслов');
  pair('contactPage.form.message', 'Message', 'Порака');
  pair('contactPage.form.namePlaceholder', 'Your name', 'Вашето име');
  pair('contactPage.form.emailPlaceholder', 'you@company.com', 'you@company.com');
  pair('contactPage.form.subjectPlaceholder', 'Select a topic', 'Изберете тема');
  pair('contactPage.form.messagePlaceholder', 'Tell us about your project, timeline, and requirements...', 'Раскажете ни за вашиот проект, временска рамка и барања...');
  pair('contactPage.form.send', 'Send Message', 'Испрати порака');
  pair('contactPage.form.error', 'Please fill in all required fields.', 'Пополнете ги сите задолжителни полиња.');
  pair('contactPage.form.successTitle', 'Message Sent', 'Пораката е испратена');
  pair('contactPage.form.successSub', 'Thanks for reaching out. We will get back to you as soon as possible.', 'Ви благодариме што не контактиравте. Ќе ви одговориме што побрзо.');
  pair('contactPage.form.demoNote', 'This is a demo form. In production, wire it to your backend or a form service like Formspree / Resend.', 'Ова е демо форма. Во продукција, поврзете ја со вашиот backend или form service како Formspree / Resend.');
  list('contactPage.subjects', ['Licensing Question', 'Technical Support', 'Customization / Agency Work', 'Enterprise / Bulk License', 'Something Else'], ['Прашање за лиценцирање', 'Техничка поддршка', 'Прилагодување / агенциска работа', 'Enterprise / bulk license', 'Нешто друго']);

  // DEMO PAGE
  pair('demoPage.signIn', 'Sign in', 'Најава');
  pair('demoPage.getStarted', 'Get Started', 'Започнете');
  pair('demoPage.badge', 'Interactive Demo', 'Интерактивно демо');
  pair('demoPage.title', 'Try DevLumiq Suite', 'Пробајте DevLumiq Suite');
  pair('demoPage.titleHighlight', 'Instantly', 'веднаш');
  pair('demoPage.sub', 'No signup required. Choose a role below and explore core workflows with realistic sample data (run npm run setup once to seed demo users).', 'Без регистрација. Изберете улога подолу и истражете core workflows со реалистични примерок податоци (пуштете npm run setup еднаш за demo users).');
  list('demoPage.perks', ['No credit card', 'Real DB preview', 'Read-only preview'], ['Без кредитна картичка', 'Преглед на вистинска база', 'Read-only преглед']);
  pair('demoPage.chooseRole', 'Choose Your Role', 'Изберете ја вашата улога');
  pair('demoPage.tryAts', 'Try ATS', 'Пробај ATS');
  pair('demoPage.tryHrms', 'Try HRMS', 'Пробај HRMS');
  pair('demoPage.enterprise.title', 'Enterprise-Grade Features', 'Enterprise функции');
  pair('demoPage.enterprise.sub', 'Everything you need to run HR at scale', 'Сè што ви треба за HR на голема скала');
  indexed('demoPage.enterprise.features', [
    { label: 'Cross-App SSO', desc: 'ATS↔HRMS session bridge' },
    { label: 'Self-Hosted', desc: 'You control data residency' },
    { label: 'Audit Logs', desc: 'HRMS + ATS activity trails' },
    { label: 'Integrations', desc: 'SMTP, webhooks live; others stub/planned' },
  ], [
    { label: 'Cross-App SSO', desc: 'ATS↔HRMS session bridge' },
    { label: 'Self-Hosted', desc: 'Вие ја контролирате data residency' },
    { label: 'Audit Logs', desc: 'HRMS + ATS activity trails' },
    { label: 'Интеграции', desc: 'SMTP, webhooks активни; други stub/планирани' },
  ]);
  pair('demoPage.cta.title', 'Ready to get started?', 'Подготвени да започнете?');
  pair('demoPage.cta.sub', 'Register once for a unified ATS + HRMS workspace, or view source-code licensing options.', 'Регистрирајте се еднаш за обединет ATS + HRMS workspace, или погледнете опции за лиценцирање на source code.');
  pair('demoPage.cta.register', 'Create Workspace', 'Креирај простор');
  pair('demoPage.cta.pricing', 'View Pricing', 'Погледни цени');
  pair('demoPage.footer.copyright', '© {year} DevLumiq Suite. All rights reserved.', '© {year} DevLumiq Suite. Сите права задржани.');
  pair('demoPage.footer.privacy', 'Privacy', 'Приватност');
  pair('demoPage.footer.terms', 'Terms', 'Услови');
  pair('demoPage.footer.contact', 'Contact', 'Контакт');

  const demoRoles = [
    { name: 'Admin', description: 'Full access to both ATS and HRMS in read-only demo mode. Manage settings and users in your own workspace after signup.', features: ['Manage all jobs & candidates', 'Full employee management', 'View settings & users', 'User administration'] },
    { name: 'Recruiter', description: 'Post jobs, review candidates, schedule interviews, and make hiring decisions.', features: ['Create & manage jobs', 'Review applications', 'Schedule interviews', 'Send offer letters'] },
    { name: 'HR Manager', description: 'Manage employees, run payroll, approve leave requests, and handle HR operations.', features: ['Employee onboarding', 'Payroll processing', 'Leave management', 'Performance reviews'] },
    { name: 'Employee', description: 'Access self-service portal for leave requests, payslips, and profile updates.', features: ['View payslips', 'Apply for leave', 'Update profile', 'View announcements'] },
  ];
  const demoRolesMk = [
    { name: 'Admin', description: 'Целосен пристап до ATS и HRMS во read-only demo mode. Управувајте со settings и users во вашиот workspace по регистрација.', features: ['Управување со сите работни места и кандидати', 'Целосно управување со вработени', 'Преглед на settings и users', 'Администрација на корисници'] },
    { name: 'Recruiter', description: 'Објавувајте работни места, прегледувајте кандидати, закажувајте интервјуа и донесувајте одлуки за вработување.', features: ['Креирање и управување со работни места', 'Преглед на апликации', 'Закажување интервјуа', 'Испраќање понуди'] },
    { name: 'HR Manager', description: 'Управувајте со вработени, пуштајте плата, одобрувајте барања за отсуство и ракувајте со HR операции.', features: ['Воведување на вработени', 'Обработка на плата', 'Управување со отсуство', 'Оценување на перформанси'] },
    { name: 'Employee', description: 'Пристап до self-service портал за барања за отсуство, платни ливчиња и ажурирање на профил.', features: ['Преглед на платни ливчиња', 'Аплицирање за отсуство', 'Ажурирање на профил', 'Преглед на објави'] },
  ];
  demoRoles.forEach((role, i) => {
    pair(`demoPage.roles.${i}.name`, role.name, demoRolesMk[i].name);
    pair(`demoPage.roles.${i}.description`, role.description, demoRolesMk[i].description);
    list(`demoPage.roles.${i}.features`, role.features, demoRolesMk[i].features);
  });

  // PORTAL PAGE
  pair('portalPage.badge', 'Enterprise Workspace', 'Enterprise Workspace');
  pair('portalPage.defaultWorkspace', 'Your Workspace', 'Вашиот работен простор');
  pair('portalPage.signedIn', 'Signed in as', 'Најавени како');
  pair('portalPage.signOut', 'Sign out', 'Одјава');
  pair('portalPage.openApp', 'Open application', 'Отвори апликација');
  pair('portalPage.enterpriseTitle', 'Enterprise Features', 'Enterprise функции');
  pair('portalPage.identityTitle', 'Unified identity active', 'Обединет идентитет активен');
  pair('portalPage.identityDesc', 'Your single login works across ATS and HRMS. When you hire a candidate in ATS, they automatically become an employee in HRMS — no manual linking required.', 'Вашата единствена најава работи низ ATS и HRMS. Кога вработите кандидат во ATS, автоматски станува вработен во HRMS — без рачно поврзување.');
  indexed('portalPage.apps', [
    { name: 'Applicant Tracking', desc: 'Jobs, candidates, pipeline, hiring' },
    { name: 'Human Resources', desc: 'Employees, payroll, leave, attendance' },
  ], [
    { name: 'Следење на апликанти', desc: 'Работни места, кандидати, pipeline, вработување' },
    { name: 'Човечки ресурси', desc: 'Вработени, плата, отсуство, присуство' },
  ]);
  indexed('portalPage.features', [
    { title: 'Integrations', desc: 'SMTP, webhooks live; job boards planned' },
    { title: 'Cross-App SSO', desc: 'ATS↔HRMS bridge; IdP scaffold' },
    { title: 'Stripe Billing', desc: 'Separate ATS + HRMS subs today' },
    { title: 'Data Residency', desc: 'Self-host; config scaffold in portal' },
    { title: 'Analytics', desc: 'Audit logs, API usage' },
  ], [
    { title: 'Интеграции', desc: 'SMTP, webhooks активни; огласни табли планирани' },
    { title: 'Cross-App SSO', desc: 'ATS↔HRMS bridge; IdP scaffold' },
    { title: 'Stripe Billing', desc: 'Одделни ATS + HRMS претплати денес' },
    { title: 'Data Residency', desc: 'Self-host; config scaffold во portal' },
    { title: 'Аналитика', desc: 'Audit logs, API употреба' },
  ]);

  // LOGIN PAGE
  pair('loginPage.title', 'Unified Platform Login', 'Обединета најава на платформата');
  pair('loginPage.sub', 'One account for ATS, HRMS, and your workspace', 'Една сметка за ATS, HRMS и вашиот работен простор');
  pair('loginPage.email', 'Work email', 'Работна е-пошта');
  pair('loginPage.password', 'Password', 'Лозинка');
  pair('loginPage.emailPlaceholder', 'you@company.com', 'you@company.com');
  pair('loginPage.submit', 'Sign in to Suite', 'Најави се на Suite');
  pair('loginPage.submitting', 'Signing in…', 'Најавување…');
  pair('loginPage.newCustomer', 'New customer?', 'Нов клиент?');
  pair('loginPage.createWorkspace', 'Create workspace', 'Креирај работен простор');
  pair('loginPage.error.network', 'Network error — please try again.', 'Мрежна грешка — обидете се повторно.');
  pair('loginPage.error.failed', 'Login failed', 'Најавата не успеа');

  // REGISTER PAGE
  pair('registerPage.headline1', 'One account.', 'Една сметка.');
  pair('registerPage.headline2', 'Both platforms.', 'Две платформи.');
  pair('registerPage.sub', 'Register once and instantly access your ATS and HRMS dashboards — provisioned, linked, and ready to use together.', 'Регистрирајте се еднаш и веднаш пристапете до вашите ATS и HRMS табли — provisioned, поврзани и подготвени за заедничка употреба.');
  list('registerPage.perks', ['ATS + HRMS provisioned in one step', 'Multi-tenant, invite your team immediately', 'AI-assisted hiring workflows (optional OpenAI)'], ['ATS + HRMS provisioned во еден чекор', 'Multi-tenant, поканете го тимот веднаш', 'ВИ-помогнати hiring workflows (опционален OpenAI)']);
  pair('registerPage.formTitle', 'Create your workspace', 'Креирајте го вашиот работен простор');
  pair('registerPage.formSub', 'Get ATS + HRMS access in 30 seconds', 'Добијте ATS + HRMS пристап за 30 секунди');
  pair('registerPage.firstName', 'First name', 'Име');
  pair('registerPage.lastName', 'Last name', 'Презиме');
  pair('registerPage.companyName', 'Company name', 'Име на компанија');
  pair('registerPage.workEmail', 'Work email', 'Работна е-пошта');
  pair('registerPage.password', 'Password', 'Лозинка');
  pair('registerPage.passwordHint', '(min 8 chars)', '(мин. 8 знаци)');
  pair('registerPage.confirmPassword', 'Confirm password', 'Потврди лозинка');
  pair('registerPage.submit', 'Create ATS + HRMS Workspace', 'Креирај ATS + HRMS работен простор');
  pair('registerPage.submitting', 'Setting up your workspace...', 'Поставување на вашиот работен простор...');
  pair('registerPage.haveAccount', 'Already have an account?', 'Веќе имате сметка?');
  pair('registerPage.signIn', 'Sign in', 'Најавете се');
  pair('registerPage.successTitle', 'Workspace created!', 'Работниот простор е создаден!');
  pair('registerPage.redirecting', 'Redirecting to your portal…', 'Пренасочување кон вашиот портал…');
  pair('registerPage.goPortal', 'Go to Portal', 'Оди на портал');
  pair('registerPage.error.passwordMatch', 'Passwords do not match.', 'Лозинките не се совпаѓаат.');
  pair('registerPage.error.passwordLength', 'Password must be at least 8 characters.', 'Лозинката мора да има најмалку 8 знаци.');
  pair('registerPage.error.failed', 'Registration failed.', 'Регистрацијата не успеа.');
  pair('registerPage.error.network', 'Network error — please try again.', 'Мрежна грешка — обидете се повторно.');

  // CAREERS PAGE
  pair('careersPage.badge', 'Join the Team', 'Придружете се на тимот');
  pair('careersPage.title', 'Build the Future of', 'Градете ја иднината на');
  pair('careersPage.titleHighlight', 'HR Technology', 'HR технологијата');
  pair('careersPage.sub', "We're a small team building open, self-hostable HR and recruitment tools. If you care about code quality and honest product design, you'll fit right in.", 'Мал сме тим што гради отворени, self-hostable HR и регрутациски алатки. Ако ви е важен квалитетот на кодот и искрениот product design, ќе се вклопите.');
  pair('careersPage.perks.title', 'How We', 'Како');
  pair('careersPage.perks.titleHighlight', 'Work', 'работиме');
  pair('careersPage.perks.sub', 'Principles that guide how we build, communicate, and ship.', 'Принципи што го водат начинот на кој градиме, комуницираме и пуштаме.');
  indexed('careersPage.perks', [
    { title: 'Real Impact', desc: 'Your code ships to production and helps real companies hire and manage people.' },
    { title: 'Remote Forever', desc: 'Contribute from anywhere with reliable internet.' },
    { title: 'Open Source', desc: 'Work on a public codebase. Build your portfolio with verifiable contributions.' },
    { title: 'Skill Growth', desc: 'Deep exposure to Next.js 15, Prisma, PostgreSQL, and multi-tenant architecture.' },
    { title: 'Community', desc: 'Join discussions with other developers building on DevLumiq Suite.' },
    { title: 'Flexible Commitment', desc: 'Contribute at your own pace. No mandatory schedules.' },
  ], [
    { title: 'Реален импакт', desc: 'Вашиот код се пушта во продукција и им помага на вистински компании да вработуваат и управуваат со луѓе.' },
    { title: 'Remote засекогаш', desc: 'Придонесувајте од каде било со стабилен интернет.' },
    { title: 'Open Source', desc: 'Работете на јавен codebase. Градете портфолио со верификувани придонеси.' },
    { title: 'Развој на вештини', desc: 'Длабока експозиција на Next.js 15, Prisma, PostgreSQL и multi-tenant архитектура.' },
    { title: 'Заедница', desc: 'Придружете се на дискусии со други developers кои градат на DevLumiq Suite.' },
    { title: 'Флексибилна посветеност', desc: 'Придонесувајте во вашето темпо. Без задолжителни распореди.' },
  ]);
  pair('careersPage.openings.title', 'Contribute to', 'Придонесете кон');
  pair('careersPage.openings.titleHighlight', 'DevLumiq Suite', 'DevLumiq Suite');
  pair('careersPage.openings.sub', 'No full-time openings right now. We post paid bounties and welcome open source contributions.', 'Нема full-time отворени позиции моментално. Објавуваме платени bounties и добредојдени се open source придонесите.');
  pair('careersPage.job.team', 'Community', 'Заедница');
  pair('careersPage.job.title', 'Open Source Contributor', 'Open Source придонесувач');
  pair('careersPage.job.type', 'Volunteer / Paid Bounty', 'Волонтер / платен bounty');
  pair('careersPage.job.location', 'Remote (Global)', 'Remote (глобално)');
  pair('careersPage.job.salary', 'Bounty-based', 'Врз основа на bounty');
  pair('careersPage.job.desc', 'Contribute to the DevLumiq Suite codebase. We periodically post paid bounties for bug fixes, feature implementations, and documentation improvements.', 'Придонесете кон DevLumiq Suite codebase. Периодично објавуваме платени bounties за поправки на грешки, имплементации на функции и подобрувања на документацијата.');
  pair('careersPage.job.requirements', 'Requirements', 'Барања');
  pair('careersPage.job.niceToHave', 'Nice to Have', 'Пожелно');
  pair('careersPage.job.cta', 'Get in Touch', 'Стапи во контакт');
  list('careersPage.job.requirementsItems', ['Solid TypeScript and React knowledge', 'Familiarity with Next.js App Router', 'Ability to write clean, documented code', 'Active open-source profile'], ['Солидно познавање на TypeScript и React', 'Познавање на Next.js App Router', 'Способност за пишување чист, документиран код', 'Активен open-source профил']);
  list('careersPage.job.niceItems', ['Prisma ORM experience', 'Previous open source contributions', 'HR/recruitment domain knowledge'], ['Искуство со Prisma ORM', 'Претходни open source придонеси', 'Познавање на HR/регрутациска домена']);

  // ROADMAP PAGE
  pair('roadmapPage.badge', 'Public Roadmap', 'Јавна патна карта');
  pair('roadmapPage.title', 'Where We Are', 'Каде сме');
  pair('roadmapPage.titleHighlight', "Where We're Going.", 'и каде одиме.');
  pair('roadmapPage.sub', 'This roadmap is our public commitment. Everything marked completed is live in the current release. Everything planned is actively being researched or developed.', 'Оваа патна карта е наша јавна обврска. Сè означено како завршено е активно во тековното издание. Сè планирано активно се истражува или развива.');
  pair('roadmapPage.status.shipped', 'Shipped', 'Испорачано');
  pair('roadmapPage.status.inProgress', 'In Progress', 'Во тек');
  pair('roadmapPage.status.planned', 'Planned', 'Планирано');
  pair('roadmapPage.cta.title', 'Shape the Future', 'Обликувајте ја иднината');
  pair('roadmapPage.cta.sub', 'Have a feature request or want to vote on what we build next? Send us a message.', 'Имате барање за функција или сакате да гласате за следното што ќе градиме? Испратете ни порака.');
  pair('roadmapPage.cta.button', 'Submit Idea', 'Испрати идеја');

  const roadmapQuarters = [
    { quarter: 'Q2 2025', status: 'completed', items: [
      { title: 'Security Hardening', desc: 'CSRF protection, Redis rate limiting, session token versioning, CSP headers.' },
      { title: 'AI Feature Expansion', desc: 'Resume parsing, candidate ranking, screening, JD generation, and email drafting with fallbacks.' },
      { title: 'i18n Foundation', desc: 'English and Macedonian UI locales with externalized translation files. Additional selectable languages planned.' },
      { title: 'Chrome Extension v1', desc: 'LinkedIn profile import with name, title, company, and URL extraction.' },
    ]},
    { quarter: 'Q3 2025', status: 'in-progress', items: [
      { title: 'Employee Self-Service Portal', desc: 'Employees can view payslips, request leaves, update tax declarations, and mark attendance.' },
      { title: 'Advanced Analytics v2', desc: 'Predictive attrition models, hiring funnel conversion rates, and custom report builder.' },
      { title: 'PWA Support', desc: 'Install the HRMS as a progressive web app with offline access to core features.' },
      { title: 'Multi-Company Dashboard', desc: 'Super-admin command center on the suite landing site to manage all bundle tenants.' },
    ]},
    { quarter: 'Q4 2025', status: 'planned', items: [
      { title: 'Job Board Auto-Posting', desc: 'Publish jobs to Indeed, LinkedIn, and Naukri automatically via API integrations.' },
      { title: 'Calendar Sync', desc: 'Two-way sync with Google Calendar and Microsoft Outlook for interviews and leave blocks.' },
      { title: 'Referral Program Module', desc: 'Employee referral tracking with bonus calculation and leaderboard.' },
      { title: 'SOC 2 Compliance Kit', desc: 'Documentation, audit logs, and policy templates to help you achieve SOC 2 Type I.' },
    ]},
    { quarter: '2026', status: 'planned', items: [
      { title: 'Native Mobile Apps', desc: 'React Native companion apps for iOS and Android with push notifications.' },
      { title: 'BI Connector', desc: 'Direct connection to Metabase, Tableau, and Power BI with pre-built dashboards.' },
      { title: 'Video Interviews', desc: 'Built-in video interviewing with recording, AI transcription, and sentiment analysis.' },
      { title: '5 More Languages', desc: 'Korean, Vietnamese, Turkish, Italian, and Dutch translation packs.' },
    ]},
  ];
  const roadmapQuartersMk = [
    { quarter: 'Q2 2025', status: 'completed', items: [
      { title: 'Зацврстување на безбедноста', desc: 'CSRF заштита, Redis rate limiting, session token versioning, CSP headers.' },
      { title: 'Проширување на ВИ функции', desc: 'Парсирање на CV, рангирање на кандидати, преглед, генерирање JD и draft е-пошта со fallbacks.' },
      { title: 'i18n основа', desc: 'Англиски и македонски UI локали со externalized translation files. Дополнителни selectable јазици планирани.' },
      { title: 'Chrome Extension v1', desc: 'LinkedIn увоз на профил со име, титула, компанија и URL извлекување.' },
    ]},
    { quarter: 'Q3 2025', status: 'in-progress', items: [
      { title: 'Self-Service портал за вработени', desc: 'Вработените можат да гледаат платни ливчиња, бараат отсуство, ажурираат даночни декларации и бележат присуство.' },
      { title: 'Напредна аналитика v2', desc: 'Предиктивни модели за одлив, стапки на конверзија на hiring funnel и custom report builder.' },
      { title: 'PWA поддршка', desc: 'Инсталирајте го HRMS како progressive web app со offline пристап до core функции.' },
      { title: 'Multi-Company табла', desc: 'Super-admin command center на suite landing site за управување со сите bundle tenants.' },
    ]},
    { quarter: 'Q4 2025', status: 'planned', items: [
      { title: 'Автоматско објавување на огласни табли', desc: 'Објавување работни места на Indeed, LinkedIn и Naukri автоматски преку API интеграции.' },
      { title: 'Синхронизација на календар', desc: 'Двонасочна синхронизација со Google Calendar и Microsoft Outlook за интервјуа и блокови за отсуство.' },
      { title: 'Модул за програма за препораки', desc: 'Следење на препораки од вработени со пресметка на бонус и leaderboard.' },
      { title: 'SOC 2 Compliance Kit', desc: 'Документација, audit logs и policy templates за SOC 2 Type I.' },
    ]},
    { quarter: '2026', status: 'planned', items: [
      { title: 'Нативни мобилни апликации', desc: 'React Native companion apps за iOS и Android со push известувања.' },
      { title: 'BI Connector', desc: 'Директна врска со Metabase, Tableau и Power BI со pre-built dashboards.' },
      { title: 'Видео интервјуа', desc: 'Вградени видео интервјуа со снимање, AI транскрипција и sentiment analysis.' },
      { title: '5 дополнителни јазици', desc: 'Korean, Vietnamese, Turkish, Italian и Dutch translation packs.' },
    ]},
  ];
  roadmapQuarters.forEach((q, qi) => {
    pair(`roadmapPage.quarters.${qi}.quarter`, q.quarter, roadmapQuartersMk[qi].quarter);
    pair(`roadmapPage.quarters.${qi}.status`, q.status, roadmapQuartersMk[qi].status);
    q.items.forEach((item, ii) => {
      pair(`roadmapPage.quarters.${qi}.items.${ii}.title`, item.title, roadmapQuartersMk[qi].items[ii].title);
      pair(`roadmapPage.quarters.${qi}.items.${ii}.desc`, item.desc, roadmapQuartersMk[qi].items[ii].desc);
    });
  });

  // STATUS PAGE
  pair('statusPage.badge', 'System Status', 'Статус на системот');
  pair('statusPage.title', 'All Systems', 'Сите системи');
  pair('statusPage.titleHighlight', 'Operational', 'работат');
  pair('statusPage.sub', 'Status of demo environments and related services. These are best-effort demo deployments with no SLA.', 'Статус на demo околини и поврзани услуги. Ова се best-effort demo поставувања без SLA.');
  pair('statusPage.healthTitle', 'Service Health', 'Здравје на услугите');
  pair('statusPage.healthSub', 'Current status of all monitored services.', 'Тековен статус на сите мониторирани услуги.');
  pair('statusPage.incidentsTitle', 'Recent Incidents', 'Неодамнешни инциденти');
  pair('statusPage.incidentsSub', 'Transparency on past issues and resolutions.', 'Транспарентност за минати проблеми и решенија.');
  pair('statusPage.alertsTitle', 'Get Status Alerts', 'Добијте известувања за статус');
  pair('statusPage.alertsSub', 'We send all incident notifications via email. Contact us to be added to the alert list.', 'Сите известувања за инциденти ги испраќаме по е-пошта. Контактирајте не за да бидете додадени на листата за известувања.');
  pair('statusPage.contactCta', 'Contact Us', 'Контактирајте не');
  pair('statusPage.badge.operational', 'Operational', 'Работи');
  pair('statusPage.badge.degraded', 'Degraded', 'Намалена перформанса');
  pair('statusPage.badge.down', 'Down', 'Недостапно');
  pair('statusPage.uptime', 'Uptime', 'Достапност');
  pair('statusPage.response', 'Response', 'Одговор');
  pair('statusPage.checked', 'Checked', 'Проверено');
  pair('statusPage.incident.resolved', 'Resolved', 'Решено');

  list('statusPage.services', ['ATS Application', 'HRMS Application', 'Marketing Site', 'PostgreSQL (Neon)', 'Chrome Extension Store'], ['ATS апликација', 'HRMS апликација', 'Marketing сајт', 'PostgreSQL (Neon)', 'Chrome Extension Store']);
  pair('statusPage.incident.title', 'No incidents reported', 'Нема пријавени инциденти');
  pair('statusPage.incident.desc', 'These are demo environments with no SLA. Performance depends on Vercel and Neon free-tier limits. Data may be reset without notice.', 'Ова се demo околини без SLA. Перформансите зависат од Vercel и Neon free-tier лимити. Податоците можат да се ресетираат без најава.');

  // CHANGELOG PAGE
  pair('changelogPage.badge', 'Changelog', 'Дневник на промени');
  pair('changelogPage.title', "What's", 'Што е');
  pair('changelogPage.titleHighlight', 'New', 'ново');
  pair('changelogPage.sub', 'A transparent record of every security patch, feature addition, and architectural improvement.', 'Транспарентен запис на секој security patch, нова функција и архитектонско подобрување.');
  pair('changelogPage.updatesTitle', 'Updates Included', 'Ажурирања вклучени');
  pair('changelogPage.updatesSub', 'Both Regular and Extended licenses include updates for the current major version.', 'Regular и Extended лиценците вклучуваат ажурирања за тековната major верзија.');

  list('changelogPage.v2.items', [
    'CSRF protection with origin validation', 'Redis-backed rate limiting (in-memory fallback)', 'API key hashing & session token versioning',
    'Email verification & password reset flows', 'CSP, HSTS, X-Frame-Options security headers', 'RBAC with role-based access control and permission guards',
    'AI Resume Parsing / Ranking / Screening / JD Gen / Email Drafting (all with fallbacks)', 'Checkr, Zapier, Chrome Extension, WhatsApp, DocuSign stubs',
    'S3 / Cloudflare R2 file storage with local fallback', 'CI/CD pipeline',
  ], [
    'CSRF заштита со origin validation', 'Redis rate limiting со in-memory fallback', 'API key hashing и session token versioning',
    'Верификација на е-пошта и reset на лозинка', 'CSP, HSTS, X-Frame-Options security headers', 'RBAC со role-based access control и permission guards',
    'AI Resume Parsing / Ranking / Screening / JD Gen / Email Drafting (сите со fallbacks)', 'Checkr, Zapier, Chrome Extension, WhatsApp, DocuSign stub-ови',
    'S3 / Cloudflare R2 file storage со local fallback', 'CI/CD pipeline',
  ]);
  list('changelogPage.v1.items', [
    'Homepage, Features, Pricing, About, Contact, FAQ, Careers portal', 'Multi-language i18n support (EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU)',
    'SEO-ready with sitemap, robots.txt, Open Graph', 'Live stats, candidate CRUD, Kanban pipeline, Jobs management',
    'Calendar, Analytics & Reports, Inbox & Messages', 'Smart Search, Email Studio, Interview Scoring, Offer Letters',
    'Next.js 15, React 19, TypeScript, Prisma ORM, PostgreSQL', 'JWT auth with bcrypt and REST API routes',
  ], [
    'Homepage, Features, Pricing, About, Contact, FAQ, Careers портал', 'Multi-language i18n поддршка (EN, ES, AR, FR, DE, PT, HI, ZH, JA, RU)',
    'SEO-подготвено со sitemap, robots.txt, Open Graph', 'Live статистики, candidate CRUD, Kanban pipeline, управување со работни места',
    'Календар, аналитика и извештаи, Inbox и пораки', 'Smart Search, Email Studio, оценување на интервјуа, понуди',
    'Next.js 15, React 19, TypeScript, Prisma ORM, PostgreSQL', 'JWT auth со bcrypt и REST API routes',
  ]);
  pair('changelogPage.v2.version', 'v2.0.0', 'v2.0.0');
  pair('changelogPage.v2.date', 'Current', 'Тековно');
  pair('changelogPage.v1.version', 'v1.0.0', 'v1.0.0');
  pair('changelogPage.v1.date', 'Original', 'Оригинално');

  // CASE STUDIES PAGE
  pair('caseStudiesPage.badge', 'Use Cases', 'Сценарија на употреба');
  pair('caseStudiesPage.title', 'What You Can', 'Што можете');
  pair('caseStudiesPage.titleHighlight', 'Build With This', 'да изградите со ова');
  pair('caseStudiesPage.sub', 'These are honest descriptions of what the codebase is designed for. No fake metrics, no made-up companies — just real capabilities you can verify by reading the source.', 'Ова се искрени описи на што е дизајниран codebase-от. Без лажни метрики, без измислени компании — само реални способности што можете да ги верификувате со читање на изворниот код.');
  pair('caseStudiesPage.useCaseLabel', 'Use Case', 'Сценарио на употреба');
  pair('caseStudiesPage.problem', 'Problem This Solves', 'Проблем што го решава');
  pair('caseStudiesPage.provides', 'What the Code Provides', 'Што обезбедува кодот');
  pair('caseStudiesPage.deploy', 'Deployment Path', 'Патека за поставување');
  pair('caseStudiesPage.sourceIncluded', 'Source Included', 'Изворен код вклучен');
  pair('caseStudiesPage.selfHosted', 'Self-Hosted', 'Self-Hosted');
  pair('caseStudiesPage.cta.title', 'Explore the Source', 'Истражете го изворниот код');
  pair('caseStudiesPage.cta.sub', 'The best way to evaluate if this fits your use case is to clone the repository and run it locally. The setup script handles everything.', 'Најдобриот начин да процените дали ова одговара на вашиот use case е да го клонирате repository-то и да го пуштите локално. Setup script-от се грижи за сè.');
  pair('caseStudiesPage.cta.button', 'Read Setup Guide', 'Прочитај го водичот за поставување');

  const caseStudies = [
    { title: 'Startup Internal Hiring', problem: 'Early-stage teams often track candidates in spreadsheets and lose context when multiple people interview. Email threads get buried.', deployPath: 'Deploy the ATS app to Vercel, connect a PostgreSQL database, invite your team. Setup takes under 30 minutes.', tags: ['ATS', 'Small Team'], provides: ['Kanban pipeline shows every candidate\'s current stage', 'Interview scorecards store structured feedback per role', 'Automated email templates for scheduling and rejection', 'Chrome extension imports LinkedIn profiles directly into the pipeline'] },
    { title: 'Mid-Size Company HR Operations', problem: 'Managing attendance, leaves, and payroll across departments with Excel leads to version conflicts and manual errors every month.', deployPath: 'Deploy the HRMS app, seed demo data, customize pay components for your region, and roll out to managers first.', tags: ['HRMS', 'Payroll'], provides: ['Shift-based attendance with approval workflows', 'Leave balance tracking with manager approval chains', 'Payroll engine with CTC breakdown, tax declarations, and payslip generation', 'Employee self-service portal for profile and document updates'] },
    { title: 'Staffing Agency Multi-Client', problem: 'Recruitment agencies need separate candidate pools per client but do not want to maintain multiple software instances.', deployPath: 'Enable multi-tenant mode in environment config. Each new client gets their own company workspace automatically.', tags: ['ATS', 'Multi-Tenant'], provides: ['Multi-tenant architecture isolates each client\'s data at the database level', 'Shared admin dashboard to manage all client pipelines', 'Custom careers portals per client with their own branding domain', 'Role-based access so client users only see their own candidates'] },
    { title: 'Developer Learning & Freelancing', problem: 'Learning full-stack patterns by reading tutorials is slow. Building a real project from scratch takes months before you see results.', deployPath: 'Clone the repo, run the setup script, and start reading the code. Every major pattern is documented in the code comments.', tags: ['Education', 'Source Code'], provides: ['Production-grade Next.js 15 App Router patterns you can study and modify', 'Prisma schema design for real-world relational data models', 'RBAC middleware implementation with JWT session handling', 'Complete deployment pipeline with Docker, Vercel, and AWS examples'] },
  ];
  const caseStudiesMk = [
    { title: 'Внатрешно вработување за стартап', problem: 'Early-stage тимови често ги следат кандидатите во spreadsheets и губат контекст кога повеќе луѓе интервиуираат. Email нишките се закопуваат.', deployPath: 'Deploy ATS app на Vercel, поврзете PostgreSQL база, поканете го тимот. Setup за под 30 минути.', tags: ['ATS', 'Мал тим'], provides: ['Kanban pipeline покажува тековна фаза на секој кандидат', 'Interview scorecards за структурирани повратни информации по улога', 'Автоматизирани email шаблони за закажување и одбивање', 'Chrome Extension увезува LinkedIn профили директно во pipeline'] },
    { title: 'HR операции за средна компанија', problem: 'Управувањето со присуство, отсуство и плата низ оддели со Excel води до конфликти на верзии и рачни грешки секој месец.', deployPath: 'Deploy HRMS app, seed demo data, прилагодете pay components за вашиот регион, roll out на managers прво.', tags: ['HRMS', 'Плата'], provides: ['Присуство по смени со workflow за одобрување', 'Следење на салдо на отсуство со ланци на одобрување од менаџер', 'Payroll engine со CTC разбивка, даночни декларации и генерирање платни ливчиња', 'Self-service портал за вработени за профил и документи'] },
    { title: 'Агенција за вработување со повеќе клиенти', problem: 'Регрутациските агенции требаат одделни пулови на кандидати по клиент, но не сакаат да одржуваат повеќе software instances.', deployPath: 'Enable multi-tenant mode во environment config. Секој нов клиент автоматски добива company workspace.', tags: ['ATS', 'Multi-Tenant'], provides: ['Multi-tenant архитектура изолира податоци на клиент на database level', 'Споделена admin табла за управување со сите client pipeline-и', 'Custom careers портали по клиент со branding domain', 'Role-based access — client users гледаат само свои кандидати'] },
    { title: 'Учење и фриленс за developers', problem: 'Учењето full-stack patterns од tutorials е бавно. Градењето вистински проект од scratch трае месеци пред резултати.', deployPath: 'Clone repo, run setup script, start reading code. Секој major pattern е документиран во code comments.', tags: ['Образование', 'Изворен код'], provides: ['Production-grade Next.js 15 App Router patterns за study и modify', 'Prisma schema design за real-world relational data models', 'RBAC middleware implementation со JWT session handling', 'Complete deployment pipeline со Docker, Vercel и AWS examples'] },
  ];
  caseStudies.forEach((uc, i) => {
    pair(`caseStudiesPage.items.${i}.title`, uc.title, caseStudiesMk[i].title);
    pair(`caseStudiesPage.items.${i}.problem`, uc.problem, caseStudiesMk[i].problem);
    pair(`caseStudiesPage.items.${i}.deployPath`, uc.deployPath, caseStudiesMk[i].deployPath);
    list(`caseStudiesPage.items.${i}.tags`, uc.tags, caseStudiesMk[i].tags);
    list(`caseStudiesPage.items.${i}.provides`, uc.provides, caseStudiesMk[i].provides);
  });

  // PRIVACY PAGE
  pair('privacyPage.badge', 'Legal', 'Правно');
  pair('privacyPage.title', 'Privacy Policy', 'Политика за приватност');
  pair('privacyPage.updated', 'Last updated: May 27, 2026', 'Последно ажурирање: 27 мај 2026');
  pair('privacyPage.sections.0.title', '1. Information We Collect', '1. Информации што ги собираме');
  pair('privacyPage.sections.0.body', 'When you purchase a DevLumiq Suite license or contact us, we collect your email address, name, and billing information. For demo accounts, we store email and a hashed password. We do not collect or store candidate or employee data from your deployed instances — that data lives entirely in your own PostgreSQL database.', 'Кога купувате DevLumiq Suite лиценца или не контактирате, собираме ваша е-пошта, име и информации за наплата. За demo сметки, чуваме е-пошта и хеширана лозинка. Не собираме ниту чуваме податоци за кандидати или вработени од вашите поставени инстанци — тие податоци живеат целосно во вашата сопствена PostgreSQL база.');
  pair('privacyPage.sections.1.title', '2. How We Use Your Information', '2. Како ги користиме вашите информации');
  list('privacyPage.sections.1.items', [
    'To deliver license files and setup instructions after purchase',
    'To send security updates and new version notifications',
    'To respond to support requests via email',
    'To process payments through our marketplace partners (Stripe, Paddle, etc.)',
  ], [
    'За достава на лиценцни датотеки и упатства за поставување по купување',
    'За испраќање безбедносни ажурирања и известувања за нови верзии',
    'За одговор на барања за поддршка преку е-пошта',
    'За обработка на плаќања преку нашите marketplace партнери (Stripe, Paddle, итн.)',
  ]);
  pair('privacyPage.sections.2.title', '3. Data Storage & Security', '3. Складирање и безбедност на податоци');
  pair('privacyPage.sections.2.body', 'License purchase data is stored in encrypted form with our payment provider. We do not maintain a separate customer database. Demo environment data ( Neon PostgreSQL ) is wiped periodically and should never be used for production or sensitive information.', 'Податоците за купување лиценца се чуваат во шифрирана форма кај нашиот payment provider. Не одржуваме посебна база на клиенти. Податоците од demo околината (Neon PostgreSQL) периодично се бришат и никогаш не треба да се користат за продукција или чувствителни информации.');
  pair('privacyPage.sections.3.title', '4. Cookies & Tracking', '4. Колачиња и следење');
  pair('privacyPage.sections.3.body', 'The marketing website uses no third-party tracking cookies. We use minimal first-party session cookies only for demo authentication. No analytics scripts from Google, Facebook, or similar services are embedded.', 'Marketing веб-сајтот не користи third-party tracking колачиња. Користиме минимални first-party session колачиња само за demo автентикација. Не се вградени analytics скрипти од Google, Facebook или слични услуги.');
  pair('privacyPage.sections.4.title', '5. Your Rights', '5. Вашите права');
  pair('privacyPage.sections.4.body', 'You may request deletion of your contact information at any time by emailing devanshusaini72@gmail.com. We will process the request within 30 days.', 'Можете да побарате бришење на вашите контакт информации во секое време со е-пошта на devanshusaini72@gmail.com. Барањето ќе го обработиме во рок од 30 дена.');
  pair('privacyPage.sections.5.title', '6. Contact', '6. Контакт');
  pair('privacyPage.sections.5.body', 'For privacy-related questions, email us at devanshusaini72@gmail.com or use the contact form.', 'За прашања поврзани со приватност, пишете ни на devanshusaini72@gmail.com или користете ја контакт формата.');

  // TERMS PAGE
  pair('termsPage.badge', 'Legal', 'Правно');
  pair('termsPage.title', 'Terms of Service', 'Услови за користење');
  pair('termsPage.updated', 'Last updated: May 27, 2026', 'Последно ажурирање: 27 мај 2026');
  pair('termsPage.sections.0.title', '1. License Grant', '1. Доделување лиценца');
  pair('termsPage.sections.0.body', 'Upon purchase, DevLumiq Suite grants you a non-exclusive, non-transferable license to use the source code according to the tier purchased (Regular or Extended). The source code is provided "as is" for modification and deployment within the terms of your license.', 'По купување, DevLumiq Suite ви доделува неексклузивна, непренослива лиценца за користење на изворниот код според купениот ниво (Regular или Extended). Изворниот код се обезбедува „како што е" за модификација и поставување во рамките на условите на вашата лиценца.');
  pair('termsPage.sections.1.title', '2. Permitted Use', '2. Дозволена употреба');
  list('termsPage.sections.1.items', ['Modify the code to suit your business needs', 'Deploy on unlimited servers for your single end product', 'Create backup copies for archival purposes', 'Distribute the compiled application to end users (Extended license only)'], ['Модифицирајте го кодот според вашите бизнис потреби', 'Поставете на неограничен број сервери за вашиот единствен end product', 'Креирајте резервни копии за архивски цели', 'Дистрибуирајте ја компајлираната апликација до end users (само Extended license)']);
  pair('termsPage.sections.2.title', '3. Prohibited Use', '3. Забранета употреба');
  list('termsPage.sections.2.items', ['Resell, redistribute, or share the raw source code publicly', 'Use the source code in a competing template or boilerplate product', 'Remove license headers or attribution from core files', 'Charge end-users for access under the Regular license'], ['Препродавајте, редистрибуирајте или јавно споделувајте raw source code', 'Користете го изворниот код во конкурентен template или boilerplate производ', 'Отстранувајте license headers или attribution од core фајлови', 'Наплатувајте end-users за пристап под Regular license']);
  pair('termsPage.sections.3.title', '4. Demo Environments', '4. Demo околини');
  pair('termsPage.sections.3.body', 'Demo environments are provided for evaluation only. Data may be wiped without notice. Do not enter real personal information into demo accounts. Demo uptime is best-effort and not covered by any SLA.', 'Demo околините се обезбедени само за евалуација. Податоците можат да се избришат без најава. Не внесувајте вистински лични информации во demo сметки. Demo достапноста е best-effort и не е покриена со SLA.');
  pair('termsPage.sections.4.title', '5. Updates & Support', '5. Ажурирања и поддршка');
  pair('termsPage.sections.4.body', 'Updates are provided for the current major version line. Support is provided for all customers. Priority email support is available for Extended license holders. We do not guarantee resolution timelines.', 'Ажурирањата се обезбедуваат за тековната major верзиска линија. Поддршка е достапна за сите клиенти. Приоритетна email поддршка е достапна за Extended license holders. Не гарантираме рокови за решавање.');
  pair('termsPage.sections.5.title', '6. Limitation of Liability', '6. Ограничување на одговорност');
  pair('termsPage.sections.5.body', 'DevLumiq Suite shall not be liable for any damages arising from the use or inability to use the software, including but not limited to loss of data, business interruption, or deployment failures. You assume full responsibility for testing and securing your own deployment.', 'DevLumiq Suite не е одговорен за штети што произлегуваат од користењето или неможноста за користење на софтверот, вклучувајќи, но не ограничувајќи се на губење податоци, прекин на бизнис или неуспешно поставување. Вие преземате целосна одговорност за тестирање и зацврстување на вашето поставување.');
  pair('termsPage.sections.6.title', '7. Governing Law', '7. Меродавно право');
  pair('termsPage.sections.6.body', 'These terms are governed by the laws of India. Any disputes shall be resolved in the courts of Bangalore, Karnataka.', 'Овие услови се регулирани со законите на Индија. Сите спорови ќе се решаваат пред судовите во Бангалор, Карнатака.');
  pair('termsPage.sections.7.title', '8. Contact', '8. Контакт');
  pair('termsPage.sections.7.body', 'For legal inquiries, email devanshusaini72@gmail.com.', 'За правни прашања, пишете на devanshusaini72@gmail.com.');

  // DOCS PAGE
  pair('docsPage.badge', 'Documentation', 'Документација');
  pair('docsPage.title', 'Everything You Need', 'Сè што ви треба');
  pair('docsPage.titleHighlight', 'to Ship Fast', 'за брзо пуштање');
  pair('docsPage.sub', 'Comprehensive guides for setup, deployment, API integration, and customization. Built for developers who value their time.', 'Сеопфатни водичи за setup, deployment, API интеграција и customization. Направено за developers кои ја ценат нивната време.');
  pair('docsPage.guides.title', 'Developer', 'Developer');
  pair('docsPage.guides.titleHighlight', 'Guides', 'водичи');
  pair('docsPage.guides.sub', 'Step-by-step documentation for every part of the platform.', 'Документација чекор-по-чекор за секој дел од платформата.');
  pair('docsPage.support.title', "Can't Find What You Need?", 'Не можете да најдете што ви треба?');
  pair('docsPage.support.sub', 'Our team responds to every support request via email. For priority support, Extended license holders get direct email access.', 'Нашиот тим одговара на секое барање за поддршка преку е-пошта. За приоритетна поддршка, Extended license holders добиваат директен email пристап.');
  pair('docsPage.support.button', 'Contact Support', 'Контактирајте поддршка');

  indexed('docsPage.quickLinks', [
    { label: 'README', desc: 'Project overview and structure' },
    { label: 'Changelog', desc: 'Version history and releases' },
    { label: 'Roadmap', desc: 'Upcoming features and timeline' },
  ], [
    { label: 'README', desc: 'Преглед и структура на проектот' },
    { label: 'Дневник на промени', desc: 'Историја на верзии и изданија' },
    { label: 'Патна карта', desc: 'Претстојни функции и временска рамка' },
  ]);

  const docGuides = [
    { title: 'Quick Start', desc: 'Get both ATS and HRMS running locally in under 15 minutes with the automated setup script.', links: ['One-Command Setup', 'Environment Variables', 'Seeding Demo Data'] },
    { title: 'Database & Schema', desc: 'Prisma schema reference, migration workflows, seed scripts, and multi-tenant data model explained.', links: ['Schema Overview', 'Multi-Tenant Design', 'Migration Guide'] },
    { title: 'API Reference', desc: 'REST endpoint documentation for candidates, jobs, employees, payroll, leaves, and authentication.', links: ['ATS API Endpoints', 'HRMS API Endpoints', 'Webhook Signatures'] },
    { title: 'Security & Auth', desc: 'Session auth, RBAC middleware, rate limiting, CSP headers, and multi-tenant isolation patterns.', links: ['Authentication Flow', 'Role-Based Access', 'Deployment Hardening'] },
    { title: 'Internationalization', desc: 'How to add new languages, translate UI strings, and configure RTL layouts for Arabic and Hebrew.', links: ['i18n File Structure', 'Adding a Language', 'RTL Support'] },
    { title: 'Customization', desc: 'Brand theming, feature toggles, custom pipelines, and extending the Prisma schema for your needs.', links: ['Theming & Colors', 'Feature Flags', 'Extending Models'] },
  ];
  const docGuidesMk = [
    { title: 'Брз почеток', desc: 'Пуштете ATS и HRMS локално за под 15 минути со automated setup script.', links: ['One-Command Setup', 'Environment Variables', 'Seeding Demo Data'] },
    { title: 'Database и Schema', desc: 'Prisma schema reference, migration workflows, seed scripts и multi-tenant data model објаснети.', links: ['Schema Overview', 'Multi-Tenant Design', 'Migration Guide'] },
    { title: 'API Reference', desc: 'REST endpoint документација за кандидати, работни места, вработени, плата, отсуства и автентикација.', links: ['ATS API Endpoints', 'HRMS API Endpoints', 'Webhook Signatures'] },
    { title: 'Security и Auth', desc: 'Session auth, RBAC middleware, rate limiting, CSP headers и multi-tenant isolation patterns.', links: ['Authentication Flow', 'Role-Based Access', 'Deployment Hardening'] },
    { title: 'Internationalization', desc: 'Како да додадете нови јазици, преведете UI strings и конфигурирате RTL layouts за Arabic и Hebrew.', links: ['i18n File Structure', 'Adding a Language', 'RTL Support'] },
    { title: 'Customization', desc: 'Brand theming, feature toggles, custom pipelines и проширување на Prisma schema за вашите потреби.', links: ['Theming & Colors', 'Feature Flags', 'Extending Models'] },
  ];
  docGuides.forEach((g, i) => {
    pair(`docsPage.guides.${i}.title`, g.title, docGuidesMk[i].title);
    pair(`docsPage.guides.${i}.desc`, g.desc, docGuidesMk[i].desc);
    list(`docsPage.guides.${i}.links`, g.links, docGuidesMk[i].links);
  });
}
