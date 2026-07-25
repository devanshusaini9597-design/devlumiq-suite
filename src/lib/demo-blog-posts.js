/**
 * Default published blog posts seeded when the CMS database is empty.
 * Shared by ensure-blog-posts (runtime) and scripts/seed-blog-posts.js (setup).
 */

/** @type {Array<{slug:string,title:string,excerpt:string,content:string,coverGradient:string,category:string,readTime:string,featured:boolean,daysAgo:number}>} */
const DEMO_BLOG_POSTS = [
  {
    slug: 'getting-started-with-devlumiq-suite',
    title: 'Getting Started with DevLumiq Suite',
    excerpt:
      'A practical walkthrough for deploying ATS + HRMS together — from first login to your first hire.',
    category: 'Guides',
    readTime: '8 min read',
    coverGradient: 'from-teal-500 to-cyan-600',
    featured: true,
    daysAgo: 3,
    content: `
<h2>Why a unified ATS + HRMS?</h2>
<p>Most teams stitch together separate recruiting and HR tools. DevLumiq Suite ships both apps in one codebase with shared identity, demo workspaces, and cross-app provisioning.</p>
<h3>Step 1 — Run setup</h3>
<p>From the repo root, run <code>npm run setup</code> to configure environment files, generate Prisma clients, and push databases for the landing site, ATS, and HRMS.</p>
<h3>Step 2 — Explore the demo</h3>
<p>Use the read-only demo accounts on the landing page to explore recruiter and HR admin workflows without touching production data.</p>
<h3>Step 3 — Create your workspace</h3>
<p>Register from the landing site to provision a tenant in both apps. Your team gets ATS and HRMS URLs in one step.</p>
<h2>Next steps</h2>
<ul>
<li>Customize branding in each app's settings</li>
<li>Connect email (SMTP) for invites and notifications</li>
<li>Review the deployment checklist before going live</li>
</ul>
`,
  },
  {
    slug: 'ats-hrms-integration-guide',
    title: 'ATS + HRMS Integration: How Data Flows',
    excerpt:
      'Understand how candidates become employees, how org IDs link, and what syncs automatically between apps.',
    category: 'Best Practices',
    readTime: '10 min read',
    coverGradient: 'from-violet-500 to-purple-600',
    featured: true,
    daysAgo: 7,
    content: `
<h2>One identity, two products</h2>
<p>DevLumiq Suite uses a platform layer on the landing site to register tenants and users once. ATS and HRMS each maintain their own operational data while sharing tenant linkage fields.</p>
<h3>Candidate → employee handoff</h3>
<p>When a candidate is marked hired in ATS, HRMS can onboard them as an employee using the same email and org context — reducing duplicate data entry.</p>
<h3>Demo org linking</h3>
<p>The suite includes scripts to link demo organizations across apps so evaluators can see an end-to-end flow during sales demos.</p>
<h2>Configuration tips</h2>
<p>Keep <code>HRMS_SYNC_SECRET</code> and platform service secrets aligned across all three deployments. Mismatched secrets are the most common cause of cross-app provisioning failures.</p>
`,
  },
  {
    slug: 'modern-recruitment-trends-2026',
    title: 'Modern Recruitment Trends for 2026',
    excerpt:
      'Structured hiring, AI-assisted screening, and compliance-first workflows — what high-performing teams prioritize.',
    category: 'Industry Insights',
    readTime: '6 min read',
    coverGradient: 'from-amber-500 to-orange-600',
    featured: false,
    daysAgo: 14,
    content: `
<h2>Speed without sacrificing quality</h2>
<p>Teams that win in 2026 combine fast pipelines with clear stage definitions, scorecards, and audit trails. DevLumiq ATS supports pipeline stages, notes, and role-based access out of the box.</p>
<h3>AI as an assistant, not a black box</h3>
<p>Use AI for drafting, summarizing, and ranking — but keep humans in the loop for final decisions. Document your policy in the job description and candidate communications.</p>
<h2>Compliance by design</h2>
<p>Store consent, retention preferences, and export/delete workflows early. Your future self (and your legal team) will thank you.</p>
`,
  },
  {
    slug: 'building-a-hiring-pipeline',
    title: 'Building a Hiring Pipeline That Scales',
    excerpt:
      'Define stages, SLAs, and handoffs so recruiters and hiring managers stay aligned as volume grows.',
    category: 'Best Practices',
    readTime: '7 min read',
    coverGradient: 'from-emerald-500 to-teal-600',
    featured: false,
    daysAgo: 21,
    content: `
<h2>Start with outcomes</h2>
<p>Each pipeline stage should answer: <em>What decision happens here?</em> Typical stages include Applied, Screen, Interview, Offer, and Hired — customize to match your process.</p>
<h3>Measure what matters</h3>
<ul>
<li>Time-in-stage per role</li>
<li>Source quality (referral vs job board)</li>
<li>Offer acceptance rate</li>
</ul>
<h2>Keep managers in the loop</h2>
<p>Share a lightweight dashboard or weekly digest. DevLumiq ATS dashboards surface open roles, active candidates, and bottlenecks without exporting spreadsheets.</p>
`,
  },
  {
    slug: 'hr-compliance-checklist',
    title: 'HR Compliance Checklist for Growing Teams',
    excerpt:
      'Core policies, document retention, and payroll readiness — a starter checklist before your next audit.',
    category: 'Guides',
    readTime: '9 min read',
    coverGradient: 'from-cyan-500 to-blue-600',
    featured: false,
    daysAgo: 28,
    content: `
<h2>Foundational policies</h2>
<p>Document employment terms, leave policies, and data handling before you scale past a handful of employees. HRMS settings modules help centralize this information.</p>
<h3>Records to keep</h3>
<ul>
<li>Signed contracts and amendments</li>
<li>Tax and payroll filings</li>
<li>Performance reviews and disciplinary notes (where applicable)</li>
</ul>
<h2>Access control</h2>
<p>Limit HR admin permissions to people who need them. DevLumiq HRMS supports role-based access so managers see only their team.</p>
`,
  },
  {
    slug: 'devlumiq-suite-v10-release',
    title: "DevLumiq Suite v10 — What's New",
    excerpt:
      'Unified platform identity, Macedonian UI, blog CMS, demo workspaces, and production-ready deployment scripts.',
    category: 'Product Updates',
    readTime: '5 min read',
    coverGradient: 'from-rose-500 to-pink-600',
    featured: false,
    daysAgo: 1,
    content: `
<h2>Highlights</h2>
<ul>
<li><strong>Unified identity</strong> — register once, access ATS + HRMS</li>
<li><strong>Demo workspaces</strong> — instant evaluation for buyers</li>
<li><strong>Blog CMS</strong> — manage posts from <code>/admin/blog</code></li>
<li><strong>EN + MK UI</strong> — landing pages localized for Macedonian teams</li>
</ul>
<h2>Deployment</h2>
<p>Each app deploys independently to Vercel (or your own Node host). See <code>PRODUCTION_DEPLOY.md</code> and <code>INSTALLATION.md</code> in the repo root for step-by-step instructions.</p>
`,
  },
];

module.exports = { DEMO_BLOG_POSTS };
