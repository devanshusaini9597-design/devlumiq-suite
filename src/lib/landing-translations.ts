import type { LandingLocale } from './i18n';
export { defaultLandingLocale } from './i18n';

type TranslationMap = Record<string, string>;

const en: TranslationMap = {
  // Nav
  'nav.home': 'Home',
  'nav.features': 'Features',
  'nav.pricing': 'Pricing',
  'nav.blog': 'Blog',
  'nav.docs': 'Docs',
  'nav.about': 'About',
  'nav.contact': 'Contact',
  'nav.login': 'Login',
  'nav.getStarted': 'Get Started',
  'nav.liveDemo': 'Live Demo',

  // Hero
  'hero.badge': 'Full-Stack HR & Recruitment Platform',
  'hero.headline1': 'Hire Smarter.',
  'hero.headline2': 'Manage Better.',
  'hero.sub': 'A complete Applicant Tracking System and Human Resource Management System in one unified platform.',
  'hero.cta.start': 'Get Started',
  'hero.cta.demo': 'View Live Demo',
  'hero.pill.ai': 'AI-Powered',
  'hero.pill.tenant': 'Multi-Tenant',
  'hero.pill.i18n': 'i18n Ready',

  // Footer
  'footer.copyright': '© {year} DevLumiq Suite. All rights reserved.',
  'footer.privacy': 'Privacy',
  'footer.terms': 'Terms',

  // Pricing page
  'pricing.title': 'Simple, Transparent Pricing',
  'pricing.sub': 'One license. All features. No recurring fees.',
  'pricing.cta': 'Get Instant Access',

  // Features page
  'features.title': 'Everything You Need to Hire & Manage',
  'features.sub': 'A fully-featured ATS and HRMS built for modern teams.',

  // Blog
  'blog.title': 'Latest from the Blog',
  'blog.readMore': 'Read More',
  'blog.back': '← Back to Blog',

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
  'cta.title': 'Ready to transform your hiring?',
  'cta.sub': 'Join hundreds of teams already using DevLumiq Suite.',
  'cta.button': 'Start Free Today',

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
  'caseStudies.title': 'Customer Stories',
  'caseStudies.sub': 'See how teams use DevLumiq Suite to hire and manage better.',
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

const mk: TranslationMap = {
  // Nav
  'nav.home': 'Почетна',
  'nav.features': 'Функции',
  'nav.pricing': 'Цени',
  'nav.blog': 'Блог',
  'nav.docs': 'Документација',
  'nav.about': 'За нас',
  'nav.contact': 'Контакт',
  'nav.login': 'Најава',
  'nav.getStarted': 'Започни',
  'nav.liveDemo': 'Живо демо',

  // Hero
  'hero.badge': 'Целосна HR и регрутациска платформа',
  'hero.headline1': 'Вработувај попаметно.',
  'hero.headline2': 'Управувај подобро.',
  'hero.sub': 'Комплетен систем за следење на апликанти и управување со човечки ресурси во една обединета платформа.',
  'hero.cta.start': 'Започни',
  'hero.cta.demo': 'Погледни живо демо',
  'hero.pill.ai': 'Управуван со ВИ',
  'hero.pill.tenant': 'Повеќе-клиентски',
  'hero.pill.i18n': 'Поддржува јазици',

  // Footer
  'footer.copyright': '© {year} DevLumiq Suite. Сите права задржани.',
  'footer.privacy': 'Приватност',
  'footer.terms': 'Услови',

  // Pricing page
  'pricing.title': 'Едноставни, транспарентни цени',
  'pricing.sub': 'Една лиценца. Сите функции. Без месечни надоместоци.',
  'pricing.cta': 'Добиј пристап',

  // Features page
  'features.title': 'Сè што ти треба за вработување и управување',
  'features.sub': 'Целосен ATS и HRMS изграден за современи тимови.',

  // Blog
  'blog.title': 'Најново од блогот',
  'blog.readMore': 'Прочитај повеќе',
  'blog.back': '← Назад кон блогот',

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
  'cta.title': 'Подготвен да го трансформираш вработувањето?',
  'cta.sub': 'Придружи им се на стотици тимови кои веќе го користат DevLumiq Suite.',
  'cta.button': 'Започни бесплатно денес',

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
  'caseStudies.title': 'Приказни на клиенти',
  'caseStudies.sub': 'Погледнете како тимовите го користат DevLumiq Suite за подобро вработување и управување.',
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
