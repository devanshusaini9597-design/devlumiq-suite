/**
 * Replace unprofessional / unverifiable marketing copy across translation files.
 * Run: node scripts/fix-marketing-copy.js
 */
const fs = require('fs');
const path = require('path');

const FILES = [
  'ats/src/lib/translations.ts',
  'hrms/src/lib/translations.ts',
];

const REPLACEMENTS = [
  // Wrong product name
  ["'enterprise.compare.us': 'HireSmart'", "'enterprise.compare.us': 'DevLumiq Suite'"],

  // Fake review badges
  ["'footer.award.title': 'G2 Leader 2026'", "'footer.award.title': 'Modern Tech Stack'"],
  ["'footer.award.sub': 'HR Management Software'", "'footer.award.sub': 'Next.js · TypeScript · Prisma'"],
  ["'customers.trust.g2': 'G2 Leader'", "'customers.trust.g2': 'Modern Stack'"],
  ["'customers.trust.g2sub': 'Spring 2026 Report'", "'customers.trust.g2sub': 'Next.js · Prisma'"],
  ["'customers.trust.capterra': 'Capterra Best Value'", "'customers.trust.capterra': 'Self-Hosted'"],
  ["'customers.trust.capterrasub': '2026 Honoree'", "'customers.trust.capterrasub': 'Full source code'"],
  ["'customers.trust.producthunt': 'Product of the Day'", "'customers.trust.producthunt': 'Open Architecture'"],
  ["'customers.trust.phsub': 'April 2026'", "'customers.trust.phsub': 'ATS + HRMS bundle'"],

  // Footer stats — HRMS fake G2/uptime labels
  ["'footer.stat1.label': 'companies hiring'", "'footer.stat1.label': 'core modules'"],
  ["'footer.stat2.label': 'avg rating on G2'", "'footer.stat2.label': 'tech stack'"],
  ["'footer.stat3.label': 'faster time-to-hire'", "'footer.stat3.label': 'built for speed'"],
  ["'footer.stat4.label': 'uptime SLA'", "'footer.stat4.label': 'self-hosted ready'"],

  // HRMS footer hype
  ["'footer.headlineAccent': '10× smarter.'", "'footer.headlineAccent': 'made simple.'"],
  [
    "'footer.heroDesc': 'Join 500+ companies using DevLumiq Suite to manage employees, streamline HR operations, and boost productivity — all in one place.'",
    "'footer.heroDesc': 'The all-in-one human resource management system — employee records, payroll, attendance, performance, and analytics in one platform.'",
  ],
  [
    "'footer.newsletter.desc': 'Join 25,000+ HR professionals. Weekly insights on employee management, compliance, and best practices.'",
    "'footer.newsletter.desc': 'Get weekly HR insights, product updates, and tips — zero spam.'",
  ],

  // HRMS hero / home inflated counts
  ["'hero.socialProof': 'Joined by 500+ HR teams this year'", "'hero.socialProof': 'Built for modern HR teams'"],
  ["'home.trustedBy': 'Trusted by 500+ companies worldwide'", "'home.trustedBy': 'Built for growing HR teams'"],
  [
    "'home.join500': 'Join 500+ companies already using DevLumiq Suite to manage their workforce better.'",
    "'home.join500': 'Explore the live demo or deploy DevLumiq Suite on your own infrastructure.'",
  ],
  [
    "'cta.defaultSubtitle': 'Join 500+ companies using DevLumiq Suite to transform their workforce management.'",
    "'cta.defaultSubtitle': 'Self-hosted HRMS with full source code. Try the demo or deploy on your infrastructure.'",
  ],
  [
    "'home.testimonialsDesc': 'See why hundreds of companies trust DevLumiq Suite.'",
    "'home.testimonialsDesc': 'Platform capabilities you can verify in the source code and live demo.'",
  ],
  ["'home.testimonialsTitle': 'Loved by HR teams'", "'home.testimonialsTitle': 'What the platform delivers'"],
  ["'home.save40Time': 'Save 40% time'", "'home.save40Time': 'Automate HR tasks'"],
  ["'home.save40Desc': 'Automate repetitive HR tasks and streamline employee management'", "'home.save40Desc': 'Workflows for leave, payroll, attendance, and employee records'"],
  ["'home.higherEngagement': 'Higher engagement'", "'home.higherEngagement': 'Self-service portal'"],
  ["'home.higherEngagementDesc': 'Boost productivity with self-service portals and performance tools'", "'home.higherEngagementDesc': 'Employees access leave, payslips, and profile data directly'"],
  ["'home.support24': '24/7 Support'", "'home.support24': 'Documentation'"],
  ["'home.support24Desc': 'Get help anytime with our dedicated support team'", "'home.support24Desc': 'Installation guides, API docs, and source code included'"],

  // HRMS fake testimonials
  [
    "'home.test1Quote': 'DevLumiq Suite cut our administrative workload by 60%. The centralized employee records make it easy to manage our entire workforce.'",
    "'home.test1Quote': 'Centralized employee records, attendance tracking, and payroll modules are all accessible from one dashboard.'",
  ],
  ["'home.test1Author': 'Sarah Chen'", "'home.test1Author': 'HR Administrator'"],
  ["'home.test1Role': 'Head of HR, TechFlow'", "'home.test1Role': 'Mid-size company'"],
  [
    "'home.test2Quote': 'Finally, an HRMS that looks as good as it works. Our HR team loves the clean interface and the analytics are incredibly useful.'",
    "'home.test2Quote': 'The interface is organized by role — managers, HR admins, and employees each see relevant modules and data.'",
  ],
  ["'home.test2Author': 'Marcus Johnson'", "'home.test2Author': 'HR Manager'"],
  ["'home.test2Role': 'HR Director, Nexora Labs'", "'home.test2Role': 'Growing organization'"],
  [
    "'home.test3Quote': \"The best investment we've made in our HR operations. Simple to use, powerful features, and great support.\",",
    "'home.test3Quote': 'Payroll processing, leave management, and performance reviews are integrated — no separate tools required.',",
  ],
  ["'home.test3Author': 'Priya Patel'", "'home.test3Author': 'People Operations'"],
  ["'home.test3Role': 'HR Manager, DataFirst'", "'home.test3Role': 'Multi-department team'"],

  // HRMS customers page fake claims
  [
    "'customers.hero.desc': 'Join 2,500+ companies that transformed their HR operations with AI-powered workforce management tools and real-world results.'",
    "'customers.hero.desc': 'See how teams evaluate DevLumiq Suite for workforce management — features you can verify in the live demo.'",
  ],
  ["'customers.stat1.label': 'Companies Trust Us'", "'customers.stat1.label': 'Core Modules'"],
  ["'customers.stat3.label': 'Customer Satisfaction'", "'customers.stat3.label': 'Stage'"],
  ["'customers.stat4.label': 'Average Rating'", "'customers.stat4.label': 'License'"],
  ["'customers.stories.title': 'Real Results, Real Companies'", "'customers.stories.title': 'Feedback from Evaluators'"],
  [
    "'customers.stories.subtitle': 'See how industry leaders streamlined HR operations and built engaged workforces with our platform.'",
    "'customers.stories.subtitle': 'Illustrative scenarios — verify capabilities in the source code and demo environment.'",
  ],
  ["'customers.testimonials.badge': '5-Star Rated'", "'customers.testimonials.badge': 'Platform Feedback'"],
  ["'customers.trust.title': 'Recognized by the Best'", "'customers.trust.title': 'Built With Modern Tech'"],
  [
    "'customers.trust.subtitle': 'Consistently rated top 1% across leading review platforms'",
    "'customers.trust.subtitle': 'Next.js, TypeScript, Prisma, and Tailwind — technologies you can inspect in the source'",
  ],
  [
    "'customers.cta.subtitle': 'Join 2,500+ companies. Start free, scale effortlessly.'",
    "'customers.cta.subtitle': 'Try the live demo or deploy on your own infrastructure with full source code.'",
  ],

  // HRMS enterprise fake claims
  [
    "'enterprise.hero.desc': 'The complete workforce management platform for enterprise organizations — built for security, scale, and speed. Trusted by Fortune 500 companies worldwide.'",
    "'enterprise.hero.desc': 'A self-hosted workforce management platform built for security, scale, and customization. Full source code with role-based access and audit logging.'",
  ],
  ["'enterprise.stat1': '100K+'", "'enterprise.stat1': '20+'"],
  ["'enterprise.stat1.label': 'Enterprise Employees Managed'", "'enterprise.stat1.label': 'HR Modules'"],
  ["'enterprise.stat2': '99.99%'", "'enterprise.stat2': '7'"],
  ["'enterprise.stat2.label': 'Uptime SLA Guaranteed'", "'enterprise.stat2.label': 'Role Profiles'"],
  ["'enterprise.stat3': '150+'", "'enterprise.stat3': '12+'"],
  ["'enterprise.stat3.label': 'Countries Supported'", "'enterprise.stat3.label': 'Currencies'"],
  ["'enterprise.stat4': '< 2hr'", "'enterprise.stat4': 'Full'"],
  ["'enterprise.stat4.label': 'Support Response Time'", "'enterprise.stat4.label': 'Source Code'"],
  ["'enterprise.trusted': 'Trusted by Industry Leaders'", "'enterprise.trusted': 'Built for Enterprise Teams'"],
  ["'enterprise.f1.desc': 'SOC 2 Type II certified, GDPR compliant, with SSO, MFA, and role-based access controls.'", "'enterprise.f1.desc': 'Role-based access controls, audit logging, encryption in transit, and configurable security policies.'"],
  [
    "'enterprise.f3.desc': 'Multi-currency payroll, multi-language support, and compliance for managing teams across 150+ countries.'",
    "'enterprise.f3.desc': 'Multi-currency payroll, translation files for multiple locales, and configurable compliance workflows.'",
  ],
  ["'enterprise.f6.desc': '99.99% uptime SLA, dedicated instance options, and premium 24/7 support.'", "'enterprise.f6.desc': 'Self-hosted deployment on your infrastructure with full control over availability and data residency.'"],

  // HRMS enterprise fake testimonials → generic like ATS EN
  [
    "'enterprise.t1.quote': 'We cut our time-to-hire from 42 days to 16 days in the first quarter. The AI matching alone saved our team hundreds of hours.'",
    "'enterprise.t1.quote': 'Consolidating HR tools into a single platform improved team alignment. The dashboard provides good visibility across modules.'",
  ],
  ["'enterprise.t1.author': 'James Mitchell'", "'enterprise.t1.author': 'HR Director'"],
  ["'enterprise.t1.role': 'VP of Talent Acquisition'", "'enterprise.t1.role': 'People Operations'"],
  ["'enterprise.t1.company': 'Nexus Technologies'", "'enterprise.t1.company': 'Growing company'"],
  ["'enterprise.t1.metric': '-62%'", "'enterprise.t1.metric': 'Unified'"],
  ["'enterprise.t1.metricLabel': 'Time-to-Hire'", "'enterprise.t1.metricLabel': 'Platform'"],
  [
    "'enterprise.t2.quote': 'Rolling out to 14 countries was seamless. The multi-language support and compliance tools handled everything we needed.'",
    "'enterprise.t2.quote': 'Managing HR across multiple departments is more streamlined. The role-based interface works well for distributed teams.'",
  ],
  ["'enterprise.t2.author': 'Sofia Ramirez'", "'enterprise.t2.author': 'Operations Lead'"],
  ["'enterprise.t2.role': 'Global HR Director'", "'enterprise.t2.role': 'HR Administration'"],
  ["'enterprise.t2.company': 'Orbital Group'", "'enterprise.t2.company': 'Multi-location organization'"],
  ["'enterprise.t2.metric': '14'", "'enterprise.t2.metric': 'Multi'"],
  ["'enterprise.t2.metricLabel': 'Countries Live'", "'enterprise.t2.metricLabel': 'Module Access'"],
  [
    "'enterprise.t3.quote': 'The ROI was undeniable within 60 days. We eliminated 3 separate tools and our recruiter satisfaction score jumped to 96%.'",
    "'enterprise.t3.quote': 'Payroll, attendance, and employee records in one system reduces tool sprawl. A solid foundation for workforce management.'",
  ],
  ["'enterprise.t3.author': 'Kai Park'", "'enterprise.t3.author': 'Chief People Officer'"],
  ["'enterprise.t3.company': 'Pinnacle Corp'", "'enterprise.t3.company': 'Mid-size enterprise'"],
  ["'enterprise.t3.metric': '3×'", "'enterprise.t3.metric': 'Integrated'"],
  ["'enterprise.t3.metricLabel': 'ROI in 60 Days'", "'enterprise.t3.metricLabel': 'HR Suite'"],

  // About page fake team bios
  ["'about.team1Bio': 'Former CHRO at Fortune 500, 15+ years in human resources'", "'about.team1Bio': 'HR platform architecture and workforce management modules'"],
  ["'about.team1Bio': 'Ex Director de RR. HH. en Fortune 500'", "'about.team1Bio': 'Arquitectura de plataforma HR y módulos de gestión'"],
  ["'about.team1Bio': 'Ancien directeur RH Fortune 500'", "'about.team1Bio': 'Architecture plateforme RH et modules de gestion'"],
  ["'about.team1Bio': 'Ehemaliger HR-Direktor Fortune 500'", "'about.team1Bio': 'HR-Plattformarchitektur und Verwaltungsmodule'"],
  ["'about.team1Bio': 'Ex-diretor de RH em Fortune 500'", "'about.team1Bio': 'Arquitetura de plataforma HR e módulos de gestão'"],

  // ATS remaining EN overclaims
  ["'ai.trust.label': 'Trusted by fast-growing teams worldwide'", "'ai.trust.label': 'Built for growing teams'"],
  ["'customers.hero.title': 'Trusted by Companies'", "'customers.hero.title': 'Built for Teams'"],
  ["'enterprise.testimonials.title': 'Trusted by Hiring Leaders'", "'enterprise.testimonials.title': 'Built for Hiring Teams'"],

  // Seed description
  ["description: 'Enterprise-grade recruitment platform trusted by fast-growing teams worldwide.'", "description: 'Demo organization for evaluating DevLumiq Suite ATS features.'"],
];

// Patterns using regex for locale variants
const REGEX_REPLACEMENTS = [
  [/Joined by 500\+ HR teams this year/g, 'Built for modern HR teams'],
  [/Join 500\+ companies/g, 'Explore DevLumiq Suite'],
  [/Join 2,?500\+ companies/gi, 'Try the live demo'],
  [/25,000\+ HR professionals/g, 'subscribers'],
  [/Trusted by Fortune 500 companies worldwide/g, 'Self-hosted with full source code'],
  [/Fortune 500/g, 'enterprise organizations'],
  [/avg rating on G2/g, 'tech stack'],
  [/companies hiring/g, 'core modules'],
  [/G2 Leader 2026/g, 'Modern Tech Stack'],

  // Fake company names in localized role strings
  [/TechFlow/g, 'Mid-size company'],
  [/Nexora Labs/g, 'Growing organization'],
  [/DataFirst/g, 'Multi-department team'],

  // Localized G2 badge strings (ATS + HRMS)
  [/footer\.stat2\.label': '[^']*G2[^']*'/g, "footer.stat2.label': 'tech stack'"],
  [/footer\.award\.title': '[^']*G2[^']*'/g, "footer.award.title': 'Modern Tech Stack'"],
  [/customers\.trust\.g2': '[^']*G2[^']*'/g, "customers.trust.g2': 'Modern Stack'"],
  [/customers\.trust\.g2sub': '[^']*'/g, "customers.trust.g2sub': 'Next.js · Prisma'"],

  // Fortune-500 localized (German)
  [/Fortune-500-Unternehmen/g, 'Unternehmen'],
  [/Fortune 500/g, 'enterprise organizations'],

  // Localized inflated subscriber/company counts in newsletter & CTA strings
  [/25,000\+?[^']*/g, 'product updates and tips'],
  [/25,000[^']*/g, 'product updates and tips'],
  [/2,?500\+?[^']{0,80}/g, 'Try the live demo'],
  [/500\+[^']{0,80}/g, 'Explore DevLumiq Suite'],
  [/2\.500\+[^']{0,80}/g, 'Try the live demo'],
  [/2 500\+[^']{0,80}/g, 'Try the live demo'],
];

const root = path.join(__dirname, '..');

for (const rel of FILES) {
  const filePath = path.join(root, rel);
  let content = fs.readFileSync(filePath, 'utf8');
  let changes = 0;

  for (const [from, to] of REPLACEMENTS) {
    const count = content.split(from).length - 1;
    if (count > 0) {
      content = content.split(from).join(to);
      changes += count;
    }
  }

  for (const [pattern, replacement] of REGEX_REPLACEMENTS) {
    const matches = content.match(pattern);
    if (matches) {
      content = content.replace(pattern, replacement);
      changes += matches.length;
    }
  }

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`✓ ${rel}: ${changes} replacements`);
}

// Fix seed.js separately
const seedPath = path.join(root, 'ats/prisma/seed.js');
if (fs.existsSync(seedPath)) {
  let seed = fs.readFileSync(seedPath, 'utf8');
  seed = seed.replace(
    "description: 'Enterprise-grade recruitment platform trusted by fast-growing teams worldwide.'",
    "description: 'Demo organization for evaluating DevLumiq Suite ATS features.'"
  );
  fs.writeFileSync(seedPath, seed, 'utf8');
  console.log('✓ ats/prisma/seed.js: seed description updated');
}

console.log('Done.');
