import type { LandingLocale } from './i18n';
export { defaultLandingLocale } from './i18n';
import { landingSectionEn, landingSectionMk } from './landing-section-translations';

type TranslationMap = Record<string, string>;

const baseEn: TranslationMap = {
  // Nav
  'nav.home': 'Home',
  'nav.features': 'Features',
  'nav.pricing': 'Pricing',
  'nav.blog': 'Blog',
  'nav.docs': 'Docs',
  'nav.about': 'About',
  'nav.contact': 'Contact',
  'nav.login': 'Login',
  'nav.getStarted': 'Create Workspace',
  'nav.liveDemo': 'Try Demo',

  // Hero
  'hero.badge': 'Full-Stack HR & Recruitment Platform',
  'hero.headline1': 'Hire Smarter.',
  'hero.headline2': 'Manage Better.',
  'hero.sub': 'One signup for linked ATS + HRMS workspaces — hiring pipeline, AI screening, attendance, payroll, and people ops in one suite.',
  'hero.cta.start': 'Create Workspace',
  'hero.cta.demo': 'Try Demo',
  'hero.pill.ai': 'AI-Powered',
  'hero.pill.tenant': 'Multi-Tenant',
  'hero.pill.i18n': 'EN + MK',

  // Footer
  'footer.copyright': '© {year} DevLumiq Suite. All rights reserved.',
  'footer.privacy': 'Privacy',
  'footer.terms': 'Terms',
  'footer.status': 'Status',

  // Pricing page
  'pricing.title': 'Simple, Transparent Pricing',
  'pricing.sub': 'One license. Full source code. No recurring license fees.',
  'pricing.cta': 'Get Instant Access',

  // Features page
  'features.title': 'Everything You Need to Hire & Manage',
  'features.sub': 'A fully-featured ATS and HRMS — BYOK integrations, SSO/MFA, payroll disbursement, and OpenAPI included.',

  // Blog
  'blog.title': 'Latest from the Blog',
  'blog.readMore': 'Read More',
  'blog.back': '← Back to Blog',

  // Blog page
  'blogPage.badge': 'Blog',
  'blogPage.title': 'Insights & Resources',
  'blogPage.subtitle': 'HR tech guides, product updates, and best practices for modern teams.',
  'blogPage.noPosts': 'No posts published yet.',
  'blogPage.featured': 'Featured',
  'blogPage.allPosts': 'All Posts',
  'blogPage.backToBlog': 'Back to blog',
  'blogPage.allPostsLink': 'All posts',
  'blogPage.writtenBy': 'DevLumiq Team',
  'blogPage.sampleNotice': 'Starter sample content — edit or replace any time in /admin/blog',
  'blogPage.relatedPosts': 'Related posts',
  'blogPage.readArticle': 'Read article',
  'blogPage.ctaTitle': 'Ready to try DevLumiq Suite?',
  'blogPage.ctaSub': 'Explore the live demo or create your own ATS + HRMS workspace.',
  'blogPage.ctaDemo': 'Try Demo',
  'blogPage.ctaRegister': 'Create Workspace',
  'blogPage.dbConnected': 'Posts loaded from Blog CMS database',
  'blogPage.dbFallback': 'Blog CMS database not reachable — showing bundled demo posts',

  // Docs
  'docs.title': 'Documentation',
  'docs.sub': 'Everything you need to deploy and configure DevLumiq Suite.',

  // About
  'about.title': 'About DevLumiq Suite',
  'about.sub': 'Built by developers, for developers and HR teams.',

  // Contact
  'contact.title': 'Get in Touch',
  'contact.sub': 'We\'d love to hear from you.',
  'contact.name': 'Name',
  'contact.email': 'Email',
  'contact.message': 'Message',
  'contact.send': 'Send Message',

  // CTA section
  'cta.title': 'Ready to explore DevLumiq Suite?',
  'cta.sub': 'Try the read-only demo or create a unified ATS + HRMS workspace at /register.',
  'cta.button': 'Create Workspace',

  // Language switcher
  'lang.label': 'Language',

  // Page-specific keys
  'careers.title': 'We\'re Hiring',
  'careers.sub': 'Join the team building the future of HR software.',
  'careers.noRoles': 'No open roles right now — check back soon.',
  'careers.roles': 'Open Roles',
  'roadmap.title': 'Product Roadmap',
  'roadmap.sub': 'What we\'re building next for DevLumiq Suite.',
  'status.title': 'System Status',
  'status.sub': 'Live uptime and incident history for all DevLumiq Suite services.',
  'status.operational': 'All systems operational',
  'changelog.title': 'Changelog',
  'changelog.sub': 'Every update, fix and improvement to DevLumiq Suite.',
  'caseStudies.title': 'Use Cases',
  'caseStudies.sub': 'Honest deployment scenarios — no fake companies or metrics.',
  'privacy.title': 'Privacy Policy',
  'privacy.sub': 'How we collect, use, and protect your data.',
  'terms.title': 'Terms of Service',
  'terms.sub': 'The rules that govern your use of DevLumiq Suite.',
  'error.title': 'Something went wrong',
  'error.sub': 'An unexpected error occurred. Please try refreshing the page.',
  'error.back': 'Go back home',

  // Register page
  'register.title': 'Create Your Account',
  'register.sub': 'Start your journey with DevLumiq Suite',
  'register.companyName': 'Company Name',
  'register.fullName': 'Full Name',
  'register.email': 'Email Address',
  'register.password': 'Password',
  'register.submit': 'Create Account',
  'register.submitting': 'Creating...',
  'register.haveAccount': 'Already have an account?',
  'register.login': 'Log in',
  'register.success': 'Account created successfully!',
  'register.error': 'Registration failed. Please try again.',
};

const baseMk: TranslationMap = {
  // Nav
  'nav.home': 'Почетна',
  'nav.features': 'Функции',
  'nav.pricing': 'Цени',
  'nav.blog': 'Блог',
  'nav.docs': 'Документација',
  'nav.about': 'За нас',
  'nav.contact': 'Контакт',
  'nav.login': 'Најава',
  'nav.getStarted': 'Креирај простор',
  'nav.liveDemo': 'Пробај демо',

  // Hero
  'hero.badge': 'Целосна HR и регрутациска платформа',
  'hero.headline1': 'Вработувај попаметно.',
  'hero.headline2': 'Управувај подобро.',
  'hero.sub': 'Една регистрација за поврзани ATS + HRMS простори — pipeline за вработување, ВИ screening, присуство, плата и people ops во еден suite.',
  'hero.cta.start': 'Креирај простор',
  'hero.cta.demo': 'Пробај демо',
  'hero.pill.ai': 'Управуван со ВИ',
  'hero.pill.tenant': 'Повеќе-клиентски',
  'hero.pill.i18n': 'EN + MK',

  // Footer
  'footer.copyright': '© {year} DevLumiq Suite. Сите права задржани.',
  'footer.privacy': 'Приватност',
  'footer.terms': 'Услови',
  'footer.status': 'Статус',

  // Pricing page
  'pricing.title': 'Едноставни, транспарентни цени',
  'pricing.sub': 'Една лиценца. Целосен изворен код. Без повторливи лиценцни надоместоци.',
  'pricing.cta': 'Добиј пристап',

  // Features page
  'features.title': 'Сè што ти треба за вработување и управување',
  'features.sub': 'Целосен ATS и HRMS — BYOK интеграции, SSO/MFA, исплата на плата и OpenAPI вклучени.',

  // Blog
  'blog.title': 'Најново од блогот',
  'blog.readMore': 'Прочитај повеќе',
  'blog.back': '← Назад кон блогот',

  // Blog page
  'blogPage.badge': 'Блог',
  'blogPage.title': 'Увиди и ресурси',
  'blogPage.subtitle': 'HR технички водичи, ажурирања на производот и најдобри практики за модерни тимови.',
  'blogPage.noPosts': 'Сè уште нема објавени написи.',
  'blogPage.featured': 'Истакнати',
  'blogPage.allPosts': 'Сите написи',
  'blogPage.backToBlog': 'Назад кон блогот',
  'blogPage.allPostsLink': 'Сите написи',
  'blogPage.writtenBy': 'DevLumiq тим',
  'blogPage.sampleNotice': 'Примерна содржина — уредете или заменете во /admin/blog',
  'blogPage.relatedPosts': 'Поврзани написи',
  'blogPage.readArticle': 'Прочитај напис',
  'blogPage.ctaTitle': 'Подготвен да го пробаш DevLumiq Suite?',
  'blogPage.ctaSub': 'Истражи го live демото или креирај сопствен ATS + HRMS работен простор.',
  'blogPage.ctaDemo': 'Пробај демо',
  'blogPage.ctaRegister': 'Креирај простор',
  'blogPage.dbConnected': 'Написите се вчитани од Blog CMS базата',
  'blogPage.dbFallback': 'Blog CMS базата не е достапна — се прикажуваат вградени демо написи',

  // Docs
  'docs.title': 'Документација',
  'docs.sub': 'Сè што ти треба за да го поставиш и конфигурираш DevLumiq Suite.',

  // About
  'about.title': 'За DevLumiq Suite',
  'about.sub': 'Изградено од програмери, за програмери и HR тимови.',

  // Contact
  'contact.title': 'Стапи во контакт',
  'contact.sub': 'Со задоволство ќе те слушнеме.',
  'contact.name': 'Име',
  'contact.email': 'Е-пошта',
  'contact.message': 'Порака',
  'contact.send': 'Испрати порака',

  // CTA section
  'cta.title': 'Подготвен да го истражиш DevLumiq Suite?',
  'cta.sub': 'Пробај read-only демо или креирај обединет ATS + HRMS работен простор.',
  'cta.button': 'Креирај простор',

  // Language switcher
  'lang.label': 'Јазик',

  // Page-specific keys
  'careers.title': 'Вработуваме',
  'careers.sub': 'Придружете му се на тимот кој го гради иднината на HR софтверот.',
  'careers.noRoles': 'Нема отворени позиции моментално — проверете повторно наскоро.',
  'careers.roles': 'Отворени позиции',
  'roadmap.title': 'Патна карта на производот',
  'roadmap.sub': 'Што градиме следно за DevLumiq Suite.',
  'status.title': 'Статус на системот',
  'status.sub': 'Историја на достапност и инциденти за сите услуги на DevLumiq Suite.',
  'status.operational': 'Сите системи работат',
  'changelog.title': 'Дневник на промени',
  'changelog.sub': 'Секое ажурирање, поправка и подобрување на DevLumiq Suite.',
  'caseStudies.title': 'Сценарија на употреба',
  'caseStudies.sub': 'Искрени deployment сценарија — без лажни компании или метрики.',
  'privacy.title': 'Политика за приватност',
  'privacy.sub': 'Како собираме, користиме и штитиме ваши податоци.',
  'terms.title': 'Услови за користење',
  'terms.sub': 'Правилата кои го регулираат вашето користење на DevLumiq Suite.',
  'error.title': 'Нешто тргна наопаку',
  'error.sub': 'Настана неочекувана грешка. Обидете се да ја освежите страницата.',
  'error.back': 'Одете на почетна',

  // Register page
  'register.title': 'Создајте сметка',
  'register.sub': 'Започнете го вашето патување со DevLumiq Suite',
  'register.companyName': 'Име на компанија',
  'register.fullName': 'Целосно име',
  'register.email': 'Е-пошта',
  'register.password': 'Лозинка',
  'register.submit': 'Создај сметка',
  'register.submitting': 'Создавање...',
  'register.haveAccount': 'Веќе имате сметка?',
  'register.login': 'Најавете се',
  'register.success': 'Сметката е успешно создадена!',
  'register.error': 'Регистрацијата не успеа. Обидете се повторно.',
};

const en: TranslationMap = { ...baseEn, ...landingSectionEn };
const mk: TranslationMap = { ...baseMk, ...landingSectionMk };

export const landingTranslations: Record<LandingLocale, TranslationMap> = { en, mk };

export function tLanding(locale: LandingLocale, key: string, vars?: Record<string, string>): string {
  let text = landingTranslations[locale]?.[key] ?? landingTranslations.en[key] ?? key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
    });
  }
  return text;
}
