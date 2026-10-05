/**
 * Landing CMS types and defaults (safe for client components).
 */
export const LANDING_CMS_KEY = 'landing.content';

export type CmsLocaleCopy = {
  badge: string;
  headline: string;
  sub: string;
  ctaPrimary: string;
  ctaSecondary: string;
  finalTitle: string;
  finalSub: string;
  demoTitle: string;
  demoSub: string;
};

export type CmsService = { title: string; description: string };
export type CmsStep = { title: string; description: string };
export type CmsFaq = { q: string; a: string };
export type CmsStat = { value: number; suffix: string; label: string };
export type CmsTestimonial = { quote: string; name: string; role: string };

export type LandingCmsContent = {
  brandName: string;
  primaryCtaHref: string;
  secondaryCtaHref: string;
  showDemo: boolean;
  contactEmail: string;
  contactPhone: string;
  contactCity: string;
  en: CmsLocaleCopy;
  mk: CmsLocaleCopy;
  servicesEn: CmsService[];
  servicesMk: CmsService[];
  stepsEn: CmsStep[];
  stepsMk: CmsStep[];
  faqEn: CmsFaq[];
  faqMk: CmsFaq[];
  statsEn: CmsStat[];
  statsMk: CmsStat[];
  industriesEn: CmsService[];
  industriesMk: CmsService[];
  testimonialsEn: CmsTestimonial[];
  testimonialsMk: CmsTestimonial[];
};

export const DEFAULT_LANDING_CMS: LandingCmsContent = {
  brandName: process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || 'Workflow',
  primaryCtaHref: '/register',
  secondaryCtaHref: '/register',
  showDemo: false,
  contactEmail: 'hello@workflow.mk',
  contactPhone: '',
  contactCity: 'Skopje',
  en: {
    badge: 'ATS + HR for Macedonian companies',
    headline: 'Hire smarter. Manage people in one place.',
    sub: 'Create your company workspace, recruit in ATS, and run HR in HRMS — with English and Macedonian.',
    ctaPrimary: 'Create workspace',
    ctaSecondary: 'See pricing',
    finalTitle: 'Ready to run hiring and HR together?',
    finalSub: 'Register once. Your ATS and HRMS workspaces are linked from day one.',
    demoTitle: 'ATS and HRMS for your company',
    demoSub: 'Create a workspace — no public demo accounts on this site.',
  },
  mk: {
    badge: 'ATS + HR за компании во Македонија',
    headline: 'Вработувај попаметно. Управувај со луѓето на едно место.',
    sub: 'Креирајте компаниски workspace, регрутирајте во ATS и водете HR во HRMS — на македонски и англиски.',
    ctaPrimary: 'Креирај простор',
    ctaSecondary: 'Погледни цени',
    finalTitle: 'Спремни за вработување и HR заедно?',
    finalSub: 'Регистрирајте се еднаш. ATS и HRMS се поврзани од првиот ден.',
    demoTitle: 'ATS и HRMS за вашата компанија',
    demoSub: 'Креирајте workspace. Нема јавни демо сметки на оваа страница.',
  },
  servicesEn: [
    { title: 'Recruitment (ATS)', description: 'Jobs, pipeline, interviews, and careers pages for candidates.' },
    { title: 'People operations (HRMS)', description: 'Employees, leave, attendance, payroll-adjacent workflows, and onboarding.' },
    { title: 'One company login', description: 'Customers sign up once on this site. Super Admin manages tenants, plans, and modules.' },
  ],
  servicesMk: [
    { title: 'Регрутација (ATS)', description: 'Огласи, pipeline, интервјуа и кариерна страница за кандидати.' },
    { title: 'HR операции (HRMS)', description: 'Вработени, отсуства, присуство, плата и onboarding.' },
    { title: 'Една најава за компанијата', description: 'Клиентите се регистрираат еднаш. Super Admin управува со тенанти, планови и модули.' },
  ],
  stepsEn: [
    { title: 'Create the company', description: 'Register on this site, or Super Admin provisions the tenant.' },
    { title: 'Open ATS and HRMS', description: 'Portal launches both apps with the same company admin.' },
    { title: 'Hire, then onboard', description: 'Move a candidate to Hired in ATS — a draft employee appears in HRMS.' },
    { title: 'Grow with a plan', description: 'Upgrade from Billing, Stripe, or Super Admin plan override.' },
  ],
  stepsMk: [
    { title: 'Креирајте ја компанијата', description: 'Регистрација на оваа страница, или Super Admin ја креира организацијата.' },
    { title: 'Отворете ATS и HRMS', description: 'Порталот ги отвора двете апликации со истиот админ.' },
    { title: 'Вработете, па onboard', description: 'Hired во ATS создава нацрт-вработен во HRMS.' },
    { title: 'Надградете план', description: 'Billing, Stripe, или Super Admin override.' },
  ],
  faqEn: [
    { q: 'What is Workflow?', a: 'A cloud ATS + HRMS for your company: post jobs, hire candidates, and manage employees from one workspace. Sign in at workflow.mk, then open ATS and HR on their apps.' },
    { q: 'How do we get started?', a: 'Create a company workspace at /register. You get a portal login plus linked ATS and HRMS. Invite your team from the portal.' },
    { q: 'Do recruiting and HR share the same company?', a: 'Yes. One signup links both products. Hire a candidate in ATS and a draft employee can appear in HRMS.' },
    { q: 'Is there a public demo login?', a: 'No. This is a live customer platform. Create your own workspace or sign in with the account your administrator invited.' },
    { q: 'Which languages are supported?', a: 'The marketing site is English and Macedonian. ATS and HRMS include additional in-app languages.' },
    { q: 'How does billing work?', a: 'Start free, then upgrade from Pricing or the portal when you need more seats and modules.' },
  ],
  faqMk: [
    { q: 'Што е Workflow?', a: 'Облачен ATS + HRMS за вашата компанија: огласи, вработување и управување со вработени од еден workspace. Најава на workflow.mk, потоа ATS и HR.' },
    { q: 'Како започнуваме?', a: 'Креирајте компаниски workspace на /register. Добивате портал плус поврзани ATS и HRMS. Поканете го тимот од порталот.' },
    { q: 'Дали регрутацијата и HR ја делат истата компанија?', a: 'Да. Една регистрација ги поврзува двата производи. Hired во ATS може да создаде нацрт-вработен во HRMS.' },
    { q: 'Дали има јавна демо најава?', a: 'Не. Ова е платформа за клиенти. Креирајте свој workspace или најавете се со поканата од администраторот.' },
    { q: 'Кои јазици се поддржани?', a: 'Маркетинг страницата е на англиски и македонски. ATS и HRMS имаат додатни јазици во апликацијата.' },
    { q: 'Како работи наплатата?', a: 'Започнете бесплатно, потоа надградете од Цени или порталот кога ви требаат повеќе места и модули.' },
  ],
  statsEn: [
    { value: 1, suffix: '', label: 'Signup for ATS + HRMS' },
    { value: 2, suffix: '', label: 'Linked products' },
    { value: 11, suffix: '+', label: 'Languages in the apps' },
    { value: 24, suffix: '/7', label: 'Cloud access' },
  ],
  statsMk: [
    { value: 1, suffix: '', label: 'Регистрација за ATS + HRMS' },
    { value: 2, suffix: '', label: 'Поврзани производи' },
    { value: 11, suffix: '+', label: 'Јазици во апликациите' },
    { value: 24, suffix: '/7', label: 'Пристап во облак' },
  ],
  industriesEn: [
    { title: 'Technology', description: 'Scale hiring pipelines and onboard engineers quickly.' },
    { title: 'Healthcare', description: 'Credential-aware recruiting and staff scheduling.' },
    { title: 'Retail & services', description: 'High-volume hiring plus shift and leave management.' },
    { title: 'Public sector', description: 'Structured processes, audit trails, and bilingual UI.' },
  ],
  industriesMk: [
    { title: 'Технологија', description: 'Pipeline за вработување и брз onboarding на инженери.' },
    { title: 'Здравство', description: 'Регрутација со лиценци и распоред на персонал.' },
    { title: 'Трговија и услуги', description: 'Голем обем на вработувања, смени и отсуства.' },
    { title: 'Јавен сектор', description: 'Структурирани процеси, ревизија и двојазичен интерфејс.' },
  ],
  testimonialsEn: [
    { quote: 'One signup gave us both recruiting and HR. We stopped juggling two vendors.', name: 'Ops lead', role: 'Mid-size company, Skopje' },
    { quote: 'Macedonian on login and the pipeline made adoption easy for the team.', name: 'HR manager', role: 'Services company' },
  ],
  testimonialsMk: [
    { quote: 'Една регистрација ни даде и регрутација и HR. Престанавме да користиме двајца добавувачи.', name: 'Ops водич', role: 'Средна компанија, Скопје' },
    { quote: 'Македонски на најава и pipeline-от ја олеснија употребата за тимот.', name: 'HR менаџер', role: 'Услужнa компанија' },
  ],
};

function clip(s: unknown, max: number): string {
  return String(s ?? '').trim().slice(0, max);
}

function services(raw: unknown, fallback: CmsService[]): CmsService[] {
  if (!Array.isArray(raw) || !raw.length) return fallback;
  return raw
    .slice(0, 6)
    .map((row) => {
      const o = row as Record<string, unknown>;
      return { title: clip(o.title, 80), description: clip(o.description, 400) };
    })
    .filter((s) => s.title);
}

function steps(raw: unknown, fallback: CmsStep[]): CmsStep[] {
  if (!Array.isArray(raw) || !raw.length) return fallback;
  return raw.slice(0, 4).map((row) => {
    const o = row as Record<string, unknown>;
    return { title: clip(o.title, 80), description: clip(o.description, 400) };
  });
}

function faqs(raw: unknown, fallback: CmsFaq[]): CmsFaq[] {
  if (!Array.isArray(raw) || !raw.length) return fallback;
  return raw
    .slice(0, 12)
    .map((row) => {
      const o = row as Record<string, unknown>;
      return { q: clip(o.q, 200), a: clip(o.a, 800) };
    })
    .filter((f) => f.q && f.a);
}

function statsList(raw: unknown, fallback: CmsStat[]): CmsStat[] {
  if (!Array.isArray(raw) || !raw.length) return fallback;
  return raw.slice(0, 8).map((row) => {
    const o = row as Record<string, unknown>;
    const n = Number(o.value);
    return {
      value: Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0,
      suffix: clip(o.suffix, 8),
      label: clip(o.label, 80),
    };
  }).filter((s) => s.label);
}

function quotes(raw: unknown, fallback: CmsTestimonial[]): CmsTestimonial[] {
  if (!Array.isArray(raw) || !raw.length) return fallback;
  return raw
    .slice(0, 8)
    .map((row) => {
      const o = row as Record<string, unknown>;
      return { quote: clip(o.quote, 400), name: clip(o.name, 80), role: clip(o.role, 80) };
    })
    .filter((t) => t.quote);
}

function localeCopy(raw: unknown, fallback: CmsLocaleCopy): CmsLocaleCopy {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    badge: clip(o.badge, 80) || fallback.badge,
    headline: clip(o.headline, 160) || fallback.headline,
    sub: clip(o.sub, 500) || fallback.sub,
    ctaPrimary: clip(o.ctaPrimary, 40) || fallback.ctaPrimary,
    ctaSecondary: clip(o.ctaSecondary, 40) || fallback.ctaSecondary,
    finalTitle: clip(o.finalTitle, 120) || fallback.finalTitle,
    finalSub: clip(o.finalSub, 400) || fallback.finalSub,
    demoTitle: clip(o.demoTitle, 160) || fallback.demoTitle,
    demoSub: clip(o.demoSub, 400) || fallback.demoSub,
  };
}

export function sanitizeLandingCms(raw: unknown): LandingCmsContent {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_LANDING_CMS;
  const href = clip(o.primaryCtaHref, 120) || d.primaryCtaHref;
  const href2 = clip(o.secondaryCtaHref, 120) || d.secondaryCtaHref;
  return {
    brandName: clip(o.brandName, 40) || d.brandName,
    primaryCtaHref: href.startsWith('/') || href.startsWith('http') ? href : d.primaryCtaHref,
    secondaryCtaHref: href2.startsWith('/') || href2.startsWith('http') ? href2 : d.secondaryCtaHref,
    showDemo: o.showDemo === true,
    contactEmail: clip(o.contactEmail, 120),
    contactPhone: clip(o.contactPhone, 40),
    contactCity: clip(o.contactCity, 80),
    en: localeCopy(o.en, d.en),
    mk: localeCopy(o.mk, d.mk),
    servicesEn: services(o.servicesEn, d.servicesEn),
    servicesMk: services(o.servicesMk, d.servicesMk),
    stepsEn: steps(o.stepsEn, d.stepsEn),
    stepsMk: steps(o.stepsMk, d.stepsMk),
    faqEn: faqs(o.faqEn, d.faqEn),
    faqMk: faqs(o.faqMk, d.faqMk),
    statsEn: statsList(o.statsEn, d.statsEn),
    statsMk: statsList(o.statsMk, d.statsMk),
    industriesEn: services(o.industriesEn, d.industriesEn),
    industriesMk: services(o.industriesMk, d.industriesMk),
    testimonialsEn: quotes(o.testimonialsEn, d.testimonialsEn),
    testimonialsMk: quotes(o.testimonialsMk, d.testimonialsMk),
  };
}

export function cmsLocale(content: LandingCmsContent, locale: string) {
  const isMk = locale === 'mk';
  return {
    copy: isMk ? content.mk : content.en,
    services: isMk ? content.servicesMk : content.servicesEn,
    steps: isMk ? content.stepsMk : content.stepsEn,
    faq: isMk ? content.faqMk : content.faqEn,
    stats: isMk ? content.statsMk : content.statsEn,
    industries: isMk ? content.industriesMk : content.industriesEn,
    testimonials: isMk ? content.testimonialsMk : content.testimonialsEn,
  };
}

