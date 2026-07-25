/**
 * Macedonian translations for demo blog posts (keyed by slug).
 * Used when locale is MK — including for DB-seeded copies of these demo slugs.
 */
const DEMO_BLOG_POSTS_MK = {
  'getting-started-with-devlumiq-suite': {
    title: 'Започнување со DevLumiq Suite',
    excerpt:
      'Практичен водич за поставување на ATS + HRMS заедно — од првата најава до првото вработување.',
    category: 'Водичи',
    readTime: '8 мин читање',
    content: `
<h2>Зошто обединет ATS + HRMS?</h2>
<p>Повеќето тимови ги спојуваат одделни алатки за регрутирање и HR. DevLumiq Suite ги нуди двата апликации во еден codebase со заеднички идентитет, демо работни простори и cross-app provisioning.</p>
<h3>Чекор 1 — Пушти setup</h3>
<p>Од root на репото, изврши <code>npm run setup</code> за конфигурација на environment датотеки, генерирање Prisma клиенти и push на базите за landing, ATS и HRMS.</p>
<h3>Чекор 2 — Истражи го демото</h3>
<p>Користи ги read-only демо сметките на landing страницата за да ги истражиш recruiter и HR admin работните текови без да ги допираш production податоците.</p>
<h3>Чекор 3 — Креирај работен простор</h3>
<p>Регистрирај се од landing страницата за да се provision-ира tenant во двата апликации. Тимот добива ATS и HRMS URL-и во еден чекор.</p>
<h2>Следни чекори</h2>
<ul>
<li>Прилагоди брендирање во settings на секоја апликација</li>
<li>Поврзи email (SMTP) за покани и нотификации</li>
<li>Прегледај го deployment checklist-от пред да одиш live</li>
</ul>
`,
  },
  'ats-hrms-integration-guide': {
    title: 'ATS + HRMS интеграција: како течат податоците',
    excerpt:
      'Разбери како кандидатите стануваат вработени, како се поврзуваат org ID-јата и што се синхронизира автоматски помеѓу апликациите.',
    category: 'Најдобри практики',
    readTime: '10 мин читање',
    content: `
<h2>Еден идентитет, два производи</h2>
<p>DevLumiq Suite користи platform слој на landing страницата за регистрација на tenants и корисници еднаш. ATS и HRMS го одржуваат сопствениот оперативен податок додека споделуваат tenant linkage полиња.</p>
<h3>Кандидат → вработен handoff</h3>
<p>Кога кандидатот е означен како вработен во ATS, HRMS може да го onboard-ира како вработен со ист email и org контекст — намалување на дуплирање на податоци.</p>
<h3>Demo org linking</h3>
<p>Suite-от вклучува скрипти за поврзување на demo организации низ апликациите за evaluators да го видат end-to-end текот при sales дема.</p>
<h2>Совети за конфигурација</h2>
<p>Држи ги <code>HRMS_SYNC_SECRET</code> и platform service secrets усогласени низ сите три deployments. Неусогласени secrets се најчеста причина за cross-app provisioning неуспеси.</p>
`,
  },
  'modern-recruitment-trends-2026': {
    title: 'Модерни трендови во регрутирање за 2026',
    excerpt:
      'Структурирано вработување, AI-assisted screening и compliance-first работни текови — што ги приоритизираат успешните тимови.',
    category: 'Индустриски увиди',
    readTime: '6 мин читање',
    content: `
<h2>Брзина без жртвување на квалитет</h2>
<p>Тимовите кои победуваат во 2026 комбинираат брзи pipeline-и со јасни дефиниции на фази, scorecards и audit trails. DevLumiq ATS поддржува pipeline stages, белешки и role-based access out of the box.</p>
<h3>AI како асистент, не black box</h3>
<p>Користи AI за draft, сумирање и рангирање — но држи луѓе во loop за финални одлуки. Документирај ја политиката во job description и комуникација со кандидати.</p>
<h2>Compliance by design</h2>
<p>Чувај consent, retention preferences и export/delete работни текови рано. Идната верзија на тебе (и legal тимот) ќе ти биде благодарна.</p>
`,
  },
  'building-a-hiring-pipeline': {
    title: 'Градење hiring pipeline што скалира',
    excerpt:
      'Дефинирај фази, SLA-и и handoffs за recruiters и hiring managers да останат усогласени како расте волуменот.',
    category: 'Најдобри практики',
    readTime: '7 мин читање',
    content: `
<h2>Почни со outcomes</h2>
<p>Секоја pipeline фаза треба да одговори: <em>Која одлука се случува тука?</em> Типични фази вклучуваат Applied, Screen, Interview, Offer и Hired — прилагоди според твојот процес.</p>
<h3>Мери што е важно</h3>
<ul>
<li>Време во фаза по улога</li>
<li>Квалитет на извор (referral vs job board)</li>
<li>Стапка на прифаќање понуда</li>
</ul>
<h2>Држи ги менаџерите во тек</h2>
<p>Сподели lightweight dashboard или неделен digest. DevLumiq ATS dashboards ги прикажуваат отворени улоги, активни кандидати и bottlenecks без export на spreadsheets.</p>
`,
  },
  'hr-compliance-checklist': {
    title: 'HR compliance checklist за растечки тимови',
    excerpt:
      'Основни политики, задржување документи и payroll подготвеност — стартер checklist пред следниот audit.',
    category: 'Водичи',
    readTime: '9 мин читање',
    content: `
<h2>Основни политики</h2>
<p>Документирај услови на вработување, политики за отсуство и handling на податоци пред да скалираш над неколку вработени. HRMS settings модулите помагаат да се централизира оваа информација.</p>
<h3>Записи за чување</h3>
<ul>
<li>Потпишани договори и измени</li>
<li>Даночни и payroll поднесувања</li>
<li>Performance reviews и дисциплински белешки (кде е применливо)</li>
</ul>
<h2>Контрола на пристап</h2>
<p>Ограничи HR admin дозволи на луѓе кои ги требаат. DevLumiq HRMS поддржува role-based access за менаџерите да ја гледаат само нивната екипа.</p>
`,
  },
  'devlumiq-suite-v10-release': {
    title: 'DevLumiq Suite v10 — Што е ново',
    excerpt:
      'Обединет platform идентитет, македонски UI, blog CMS, demo работни простори и production-ready deployment скрипти.',
    category: 'Ажурирања на производот',
    readTime: '5 мин читање',
    content: `
<h2>Најважно</h2>
<ul>
<li><strong>Обединет идентитет</strong> — регистрирај се еднаш, пристап до ATS + HRMS</li>
<li><strong>Demo работни простори</strong> — instant evaluation за купувачи</li>
<li><strong>Blog CMS</strong> — управувај со написи од <code>/admin/blog</code></li>
<li><strong>EN + MK UI</strong> — landing страници локализирани за македонски тимови</li>
</ul>
<h2>Deployment</h2>
<p>Секоја апликација се deploy-ира независно на Vercel (или сопствен Node host). Погледни <code>PRODUCTION_DEPLOY.md</code> и <code>INSTALLATION.md</code> во root на репото за чекор-по-чекор инструкции.</p>
`,
  },
};

module.exports = { DEMO_BLOG_POSTS_MK };
