import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/with-permission';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { isAIEnabledForOrg, mergeResumeResults, parseResumeWithAI, type AIResumeResult } from '@/lib/ai';
import { hasFeature } from '@/lib/plan-limits';
import { getPlanContext } from '@/lib/with-plan';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);
const ALLOWED_EXT = new Set(['.pdf', '.doc', '.docx', '.txt']);

// ─────────────────────────────────────────────────────────────────────────────
// Skill taxonomy — 150+ keywords across tech, business, design, data
// ─────────────────────────────────────────────────────────────────────────────
const SKILL_KEYWORDS = [
  // Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'C', 'Go', 'Rust',
  'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala', 'R', 'MATLAB', 'Perl', 'Shell',
  'Bash', 'Groovy', 'Dart', 'Lua', 'Haskell', 'Elixir', 'Clojure',
  // Frontend
  'React', 'Angular', 'Vue', 'Next.js', 'Nuxt', 'Svelte', 'Tailwind CSS',
  'SASS', 'SCSS', 'CSS', 'HTML', 'HTML5', 'CSS3', 'Bootstrap', 'Material UI',
  'shadcn/ui', 'Redux', 'Zustand', 'MobX', 'RxJS', 'GraphQL', 'Apollo',
  'Webpack', 'Vite', 'Babel', 'ESLint', 'Storybook', 'Cypress', 'Playwright',
  'Jest', 'Vitest', 'Testing Library',
  // Backend
  'Node.js', 'Express', 'NestJS', 'Fastify', 'Hapi', 'Django', 'FastAPI',
  'Flask', 'Spring Boot', 'Laravel', '.NET', 'ASP.NET', 'Rails', 'Gin', 'Echo',
  'gRPC', 'REST', 'WebSocket', 'Socket.io', 'Kafka', 'RabbitMQ', 'Celery',
  'Prisma', 'TypeORM', 'Sequelize', 'Mongoose', 'SQLAlchemy',
  // Cloud & DevOps
  'AWS', 'Azure', 'GCP', 'Google Cloud', 'Vercel', 'Netlify', 'Heroku',
  'Docker', 'Kubernetes', 'Helm', 'Terraform', 'Ansible', 'Pulumi',
  'CI/CD', 'Jenkins', 'GitHub Actions', 'CircleCI', 'GitLab CI',
  'Linux', 'Nginx', 'Apache', 'CloudFormation', 'CDK', 'Serverless',
  // Databases
  'PostgreSQL', 'MySQL', 'SQLite', 'SQL Server', 'Oracle', 'MongoDB',
  'Redis', 'Elasticsearch', 'DynamoDB', 'Cassandra', 'CockroachDB',
  'Supabase', 'Firebase', 'Neo4j', 'InfluxDB', 'BigQuery', 'Snowflake',
  'Redshift', 'dbt', 'Airflow',
  // Mobile
  'iOS', 'Android', 'React Native', 'Flutter', 'SwiftUI', 'Jetpack Compose',
  'Expo', 'Xcode', 'Android Studio',
  // AI / ML / Data
  'Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'LLM',
  'TensorFlow', 'PyTorch', 'Keras', 'Scikit-learn', 'HuggingFace',
  'OpenAI', 'LangChain', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn',
  'Power BI', 'Tableau', 'Looker', 'Excel', 'Spark', 'Hadoop',
  'MLflow', 'Weights & Biases', 'Jupyter', 'MLOps',
  // Design
  'Figma', 'Sketch', 'Adobe XD', 'Photoshop', 'Illustrator', 'InDesign',
  'After Effects', 'Canva', 'UX Research', 'Prototyping', 'Wireframing',
  'User Research', 'Design Systems', 'Accessibility', 'WCAG',
  // Business / PM
  'Agile', 'Scrum', 'Kanban', 'SAFe', 'Jira', 'Confluence', 'Notion',
  'Asana', 'Trello', 'Monday.com', 'Product Management', 'Roadmapping',
  'OKRs', 'Stakeholder Management', 'Project Management', 'PMP',
  'Salesforce', 'HubSpot', 'Zendesk', 'Intercom',
  // Security
  'Cybersecurity', 'Penetration Testing', 'OWASP', 'SOC 2', 'ISO 27001',
  'SIEM', 'Zero Trust', 'IAM', 'SSO', 'OAuth', 'JWT', 'TLS', 'PKI',
  // Soft skills
  'Leadership', 'Mentoring', 'Team Management', 'Communication',
  'Problem Solving', 'Critical Thinking', 'Cross-functional',
];

// ─────────────────────────────────────────────────────────────────────────────
// Certification keywords
// ─────────────────────────────────────────────────────────────────────────────
const CERT_PATTERNS = [
  /AWS\s+Certified[^,\n]*/i,
  /Google\s+(Cloud\s+)?Certified[^,\n]*/i,
  /Microsoft\s+(Certified|Azure)[^,\n]*/i,
  /Certified\s+Kubernetes\s+(Administrator|Developer)[^,\n]*/i,
  /CKA|CKAD|CKS/,
  /Cisco\s+(CCNA|CCNP|CCIE)[^,\n]*/i,
  /CCNA|CCNP|CCIE/,
  /PMP(\s+Certified)?/,
  /Certified\s+Scrum\s+(Master|Product\s+Owner)[^,\n]*/i,
  /CSM|CSPO|SAFe/,
  /CISSP|CISM|CEH|CompTIA\s+(Security\+|Network\+|A\+)[^,\n]*/i,
  /Security\+|Network\+/,
  /Oracle\s+Certified[^,\n]*/i,
  /Salesforce\s+Certified[^,\n]*/i,
  /Professional\s+(Data\s+)?Engineer[^,\n]*/i,
  /Terraform\s+Associate/i,
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const PDF_JUNK_RE =
  /\b(Type\s*Catalog|endobj|startxref|xref|trailer|obj\b|stream\b|endstream|\/Type|\/Catalog|\/Pages|\/Font|\/Length|\/Filter|FlateDecode|obj\s*<<|<<\s*\/)\b/i;

const NAME_BLACKLIST = new Set([
  'type', 'catalog', 'page', 'pages', 'font', 'object', 'stream', 'filter', 'length',
  'resume', 'curriculum', 'vitae', 'curriculum vitae', 'cv', 'profile', 'summary',
  'experience', 'education', 'skills', 'contact', 'objective', 'references',
  'personal details', 'work experience', 'technical skills', 'software engineer',
  'full stack', 'phone', 'email', 'address', 'linkedin', 'github', 'portfolio',
]);

const COMMON_TLDS = new Set([
  'com', 'org', 'net', 'edu', 'gov', 'io', 'co', 'in', 'uk', 'us', 'au', 'ca', 'de',
  'fr', 'jp', 'cn', 'br', 'za', 'ae', 'sg', 'nl', 'info', 'biz', 'me', 'app', 'dev',
  'ai', 'tech', 'online', 'xyz',
]);

function isCleanText(text: string): boolean {
  if (!text || text.length < 30) return false;
  if (PDF_JUNK_RE.test(text) && (text.match(PDF_JUNK_RE) || []).length > 2) return false;
  const words = text.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length < 5) return false;
  const readable = words.filter((w) => /^[a-zA-Z'.,@+\-0-9]+$/.test(w));
  return readable.length / words.length > 0.35;
}

/** Strip PDF dictionary / operator noise that leaks into extracted text */
function cleanExtractedText(raw: string): string {
  let text = raw || '';
  // Drop lines that are clearly PDF structure
  text = text
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trim();
      if (!t) return false;
      if (PDF_JUNK_RE.test(t)) return false;
      if (/^[\d\s.]+$/.test(t)) return false;
      if (/^[\/\\<>\[\]()]+/.test(t) && t.length < 40) return false;
      if (/^(obj|endobj|stream|endstream|xref|trailer|startxref)$/i.test(t)) return false;
      return true;
    })
    .join('\n');

  // Remove inline PDF tokens
  text = text
    .replace(/\bType\s*Catalog\b/gi, ' ')
    .replace(/\/[A-Z][A-Za-z0-9]+\b/g, ' ')
    .replace(/\bendobj\b/gi, ' ')
    .replace(/\bstartxref\b/gi, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Re-join emails split across lines: name@\ngmail.com → name@gmail.com
  text = text.replace(
    /([a-zA-Z0-9._%+\-]+)\s*@\s*\n?\s*([a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/g,
    '$1@$2',
  );
  // Re-join emails broken mid-domain: name@gma\nil.com or name@gmail.\ncom
  text = text.replace(
    /([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]{1,40})\s*\n\s*([a-zA-Z0-9.\-]*\.[a-zA-Z]{2,})/g,
    '$1$2',
  );

  return text;
}

function titleCase(s: string) {
  return s
    .split(' ')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ')
    .trim();
}

function isValidName(name: string): boolean {
  if (!name || name.length < 3 || name.length > 60) return false;
  const lower = name.toLowerCase().trim();
  if (NAME_BLACKLIST.has(lower)) return false;
  if (PDF_JUNK_RE.test(name)) return false;
  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 5) return false;
  if (words.some((w) => NAME_BLACKLIST.has(w))) return false;
  // Reject all-caps tech / PDF words like "TYPE CATALOG"
  if (words.every((w) => /^(type|catalog|object|font|page|stream|filter)$/i.test(w))) return false;
  const alpha = name.replace(/[^a-zA-Z]/g, '');
  if (alpha.length < name.replace(/\s/g, '').length * 0.65) return false;
  if (!/[aeiouAEIOU]/.test(name)) return false;
  // Each word should look like a name token (not "Javascript", "Catalog")
  if (words.some((w) => w.length <= 1)) return false;
  return true;
}

function scoreEmail(email: string): number {
  const m = email.toLowerCase().match(/^([a-z0-9._%+\-]+)@([a-z0-9.\-]+)\.([a-z]{2,})$/);
  if (!m) return 0;
  const [, local, domain, tld] = m;
  let score = 10;
  if (COMMON_TLDS.has(tld)) score += 40;
  else if (tld.length >= 2) score += 10;
  if (domain.length >= 3) score += 15;
  if (local.length >= 3) score += 10;
  if (tld.length <= 2 && !COMMON_TLDS.has(tld)) score -= 30; // e.g. @gr
  if (/^(test|example|email|mail|domain)$/i.test(domain)) score -= 50;
  return score;
}

/** Find the best email in text; reject truncated junk like name@gr */
function extractBestEmail(text: string): string {
  const compact = text.replace(/\s+/g, ' ');
  const candidates = new Set<string>();
  const re = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,24}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) candidates.add(m[0].toLowerCase());
  while ((m = re.exec(compact)) !== null) candidates.add(m[0].toLowerCase());

  // Heuristic: local@partial + nearby tld fragment in same blob
  const frag = text.match(/([a-zA-Z0-9._%+\-]+)@([a-zA-Z0-9\-]+)\b/g) || [];
  for (const f of frag) {
    const local = f.split('@')[0];
    const partial = f.split('@')[1];
    if (!local || !partial) continue;
    // Look for gmail/yahoo/outlook completion near the fragment
    const near = text.slice(Math.max(0, text.indexOf(f) - 5), text.indexOf(f) + f.length + 30);
    const completion = near.match(
      new RegExp(`${partial}(ail\\.com|mail\\.com|outlook\\.com|yahoo\\.com|hotmail\\.com|icloud\\.com|proton\\.me)`, 'i'),
    );
    if (completion) candidates.add(`${local}@${partial}${completion[1]}`.toLowerCase());
    // g + mail.com when we only got @g or @gm or @gma
    const gm = near.match(/@(g(?:m(?:a(?:i(?:l)?)?)?)?)\s*\.?\s*(com)\b/i);
    if (gm && /^g/i.test(partial)) candidates.add(`${local}@gmail.com`);
  }

  let best = '';
  let bestScore = 0;
  for (const c of candidates) {
    const s = scoreEmail(c);
    if (s > bestScore) {
      bestScore = s;
      best = c;
    }
  }
  return bestScore >= 35 ? best : '';
}

/** Infer a display name from email local-part when resume name is missing */
function nameFromEmail(email: string): string {
  const local = email.split('@')[0] || '';
  const cleaned = local.replace(/[0-9]+/g, '').replace(/[._\-]+/g, ' ').trim();
  if (!cleaned || cleaned.length < 4) return '';
  const camel = cleaned.replace(/([a-z])([A-Z])/g, '$1 $2');
  const parts = camel.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && isValidName(parts.join(' '))) return titleCase(parts.join(' '));
  if (parts.length === 1 && parts[0].length >= 8) {
    const s = parts[0].toLowerCase();
    let best = '';
    let bestScore = -1;
    for (let i = 4; i <= s.length - 4; i++) {
      const a = s.slice(0, i);
      const b = s.slice(i);
      if (!/[aeiou]/.test(a) || !/[aeiou]/.test(b)) continue;
      const guess = `${a} ${b}`;
      if (!isValidName(guess)) continue;
      // Prefer balanced splits (e.g. devanshu/saini over dev/anshusaini)
      const balance = 10 - Math.abs(a.length - b.length);
      const score = balance + (a.length >= 5 ? 3 : 0) + (b.length >= 4 ? 3 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = guess;
      }
    }
    if (best) return titleCase(best);
  }
  return '';
}

// Convert month name/abbreviation to 1-indexed number
const MONTHS: Record<string, number> = {
  jan:1, feb:2, mar:3, apr:4, may:5, jun:6,
  jul:7, aug:8, sep:9, oct:10, nov:11, dec:12,
  january:1, february:2, march:3, april:4, june:6,
  july:7, august:8, september:9, october:10, november:11, december:12,
};

function parseDate(raw: string): Date | null {
  const s = raw.trim().toLowerCase();
  if (/present|current|now|till date|to date/.test(s)) return new Date();
  // "Jan 2021" or "January 2021"
  const m1 = s.match(/^([a-z]+)[\s,.-]+(\d{4})$/);
  if (m1) {
    const mo = MONTHS[m1[1]];
    if (mo) return new Date(parseInt(m1[2]), mo - 1, 1);
  }
  // "2021" only
  const m2 = s.match(/^(\d{4})$/);
  if (m2) return new Date(parseInt(m2[1]), 0, 1);
  // "03/2021" or "2021/03"
  const m3 = s.match(/^(\d{1,2})[/](\d{4})$/) ?? s.match(/^(\d{4})[/](\d{1,2})$/);
  if (m3) return new Date(parseInt(m3[2] || m3[1]), (parseInt(m3[1] || m3[2]) || 1) - 1, 1);
  return null;
}

/** Extract total years of experience by merging overlapping date ranges */
function calcTotalYears(text: string): number {
  // Match patterns like: "Jan 2018 – Mar 2022", "2016 - Present", "March 2015 to Current"
  const rangeRe = /([A-Za-z]*\.?\s*\d{4})\s*[-–—to]+\s*([A-Za-z]*\.?\s*\d{4}|present|current|now|till date|to date)/gi;
  const ranges: { start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = rangeRe.exec(text)) !== null) {
    const start = parseDate(m[1]);
    const end = parseDate(m[2]);
    if (start && end && end >= start) {
      ranges.push({ start: start.getTime(), end: end.getTime() });
    }
  }
  if (!ranges.length) return 0;
  ranges.sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [{ ...ranges[0] }];
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1];
    const cur = ranges[i];
    if (cur.start <= last.end) last.end = Math.max(last.end, cur.end);
    else merged.push({ ...cur });
  }
  const totalMs = merged.reduce((s, r) => s + (r.end - r.start), 0);
  const years = totalMs / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 10) / 10;
}

// ─────────────────────────────────────────────────────────────────────────────
// Section detector
// ─────────────────────────────────────────────────────────────────────────────
const SECTION_HEADERS: Record<string, RegExp> = {
  summary:     /^(summary|profile|about|objective|professional\s*summary|career\s*objective|personal\s*statement)/i,
  experience:  /^(experience|employment|work\s*history|professional\s*experience|career\s*history|work\s*experience|positions\s*held)/i,
  education:   /^(education|academic|qualification|schooling|studies|degrees?)/i,
  skills:      /^(skills|technical\s*skills|core\s*competenc|technologies|tech\s*stack|proficienc|expertise)/i,
  certif:      /^(certif|licens|accreditation|credentials|award)/i,
  projects:    /^(projects?|portfolio|open[\s-]*source|side\s*projects?)/i,
  languages:   /^(languages?|spoken\s*languages?)/i,
  contact:     /^(contact|reach\s*me|get\s*in\s*touch)/i,
};

function detectSections(lines: string[]): Map<string, number> {
  const map = new Map<string, number>();
  lines.forEach((line, idx) => {
    const trimmed = line.replace(/[:\-_=*#•]+$/, '').trim();
    if (trimmed.length < 3 || trimmed.length > 60) return;
    for (const [key, re] of Object.entries(SECTION_HEADERS)) {
      if (re.test(trimmed) && !map.has(key)) map.set(key, idx);
    }
  });
  return map;
}

function extractSectionText(lines: string[], startIdx: number, sections: Map<string, number>): string {
  const nextSection = Math.min(
    ...[...sections.values()].filter(v => v > startIdx),
    lines.length,
  );
  return lines.slice(startIdx + 1, nextSection).filter(l => l.length > 2).join('\n').trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// Work experience item parser
// ─────────────────────────────────────────────────────────────────────────────
interface WorkItem { title: string; company: string; startDate: string; endDate: string; current: boolean; description: string }

function parseWorkItems(text: string): WorkItem[] {
  const items: WorkItem[] = [];
  const dateRe = /([A-Za-z]{3,9}\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*[-–—to]+\s*([A-Za-z]{3,9}\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|present|current|now|till date)/i;
  // Prefer blank-line blocks, then single-line starts
  const blocks = text
    .split(/\n\s*\n/)
    .flatMap((chunk) => (chunk.includes('\n') ? [chunk] : chunk.split(/\n(?=[A-Z])/)))
    .map((b) => b.trim())
    .filter((b) => b.length > 8);

  for (const block of blocks) {
    const dateMatch = block.match(dateRe);
    if (!dateMatch) continue;
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const header = lines[0] || '';
    const isCurrent = /present|current|now|till date/i.test(dateMatch[2]);

    // Patterns: "Title at Company", "Title | Company", "Title — Company"
    let title = '';
    let company = '';
    const atMatch = header.replace(dateRe, '').match(/^(.+?)\s+(?:at|@|\||–|—|-)\s+(.+)$/i);
    if (atMatch) {
      title = atMatch[1].replace(/[|•].*$/, '').trim();
      company = atMatch[2].replace(dateRe, '').replace(/[|•].*$/, '').trim();
    } else {
      title = header.replace(dateRe, '').replace(/\|.*$/, '').replace(/[•·].*$/, '').trim();
      const companyLine = (lines[1] || '').replace(dateRe, '').replace(/\|.*$/, '').trim();
      company = companyLine && !dateRe.test(companyLine) ? companyLine : '';
    }

    // Drop junk / section headers mistaken as roles
    if (!title || /^(experience|education|skills|summary|projects?)$/i.test(title)) continue;
    if (title.length > 120) title = title.slice(0, 120);

    const descStart = lines.findIndex((l, i) => i > 0 && (l.startsWith('•') || l.startsWith('-') || l.startsWith('*') || /^[A-Z]/.test(l) && l.length > 40));
    const description = (descStart >= 0 ? lines.slice(descStart) : lines.slice(2))
      .join(' ')
      .replace(/\s+/g, ' ')
      .slice(0, 500)
      .trim();

    items.push({
      title,
      company,
      startDate: dateMatch[1].trim(),
      endDate: isCurrent ? 'Present' : dateMatch[2].trim(),
      current: isCurrent,
      description,
    });
    if (items.length >= 8) break;
  }
  return items;
}

// ─────────────────────────────────────────────────────────────────────────────
// Education item parser
// ─────────────────────────────────────────────────────────────────────────────
interface EduItem { degree: string; institution: string; year: string; gpa: string }

function parseEducationItems(text: string): EduItem[] {
  const items: EduItem[] = [];
  const blocks = text.split(/\n\s*\n|\n(?=\S)/);
  const degreeRe = /(Bachelor(?:'s)?|Master(?:'s)?|Ph\.?D\.?|Doctorate|B\.?S\.?|M\.?S\.?|B\.?A\.?|M\.?A\.?|B\.?E\.?|B\.?Tech\.?|M\.?Tech\.?|MBA|BBA|BCA|MCA|Associate|Diploma|Certificate)[^,\n|]{0,90}/i;
  const yearRe = /\b((?:19|20)\d{2})(?:\s*[-–—]\s*((?:19|20)\d{2}|present|current))?\b/i;
  const gpaRe = /\bgpa[:\s]+(\d+(?:\.\d+)?)\b/i;
  const uniRe = /\b(University|College|Institute|School|IIT|NIT|MIT|Stanford|Harvard|Berkeley)\b/i;
  for (const block of blocks) {
    const dm = block.match(degreeRe);
    const ym = block.match(yearRe);
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!dm && !lines.some((l) => uniRe.test(l))) continue;
    const institution =
      lines.find((l) => uniRe.test(l)) ||
      lines.find((l) => !degreeRe.test(l) && l.length > 3 && !yearRe.test(l) && !/^gpa/i.test(l)) ||
      '';
    if (!dm && !institution) continue;
    items.push({
      degree: dm ? dm[0].trim() : '',
      institution: institution.replace(yearRe, '').replace(/\|.*$/, '').trim(),
      year: ym ? (ym[2] && !/present|current/i.test(ym[2]) ? `${ym[1]}–${ym[2]}` : ym[1]) : '',
      gpa: block.match(gpaRe)?.[1] ?? '',
    });
    if (items.length >= 5) break;
  }
  return items;
}

// Soft / ambiguous tokens that cause false positives when scanning the whole resume
const AMBIGUOUS_SKILLS = new Set([
  'C', 'R', 'Go', 'Java', 'REST', 'Excel', 'Communication', 'Leadership',
  'Mentoring', 'Team Management', 'Problem Solving', 'Critical Thinking',
  'Cross-functional', 'Shell', 'Bash', 'CSS', 'HTML', 'SQL',
]);

function skillMatches(skill: string, haystack: string, inSkillsSection: boolean): boolean {
  if (AMBIGUOUS_SKILLS.has(skill) && !inSkillsSection) return false;
  const re = new RegExp(`\\b${skill.replace(/[.+]/g, '\\$&')}\\b`, 'i');
  return re.test(haystack);
}

// ─────────────────────────────────────────────────────────────────────────────
// Main parser — extract only; never invent placeholders
// ─────────────────────────────────────────────────────────────────────────────
function parseResume(text: string, fileName: string) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const sections = detectSections(lines);

  // ── Contact fields ──────────────────────────────────────────────────────────
  const email = extractBestEmail(text);

  let phone = '';
  const phonePatterns = [
    /(\+\d{1,3}[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/,
    /(\+\d{1,3}[\s.\-]?)?\d{5}[\s.\-]?\d{5}/,
    /(\+\d{1,2})[\s.\-]?\d{4,5}[\s.\-]?\d{4,6}/,
    /(\+91[\s.\-]?)?\d{5}[\s.\-]?\d{5}/,
  ];
  for (const p of phonePatterns) {
    const m = text.match(p);
    if (m) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 15) {
        phone = m[0].trim();
        break;
      }
    }
  }

  const linkedinMatch = text.match(/(?:linkedin\.com\/in\/|linkedin\.com\/profile\/)[a-zA-Z0-9\-_%]+/i);
  const linkedin = linkedinMatch ? `https://www.${linkedinMatch[0]}` : '';

  const githubMatch = text.match(/(?:github\.com\/)([a-zA-Z0-9\-]+)(?!\/[a-zA-Z0-9\-]+\/)/i);
  const github = githubMatch ? `https://github.com/${githubMatch[1]}` : '';

  const portfolioMatch = text.match(/https?:\/\/(?!linkedin|github)[a-zA-Z0-9\-_.]+\.[a-zA-Z]{2,}(?:\/[^\s,)]*)?/i);
  const portfolio = portfolioMatch ? portfolioMatch[0].replace(/[,.)]+$/, '') : '';

  // ── Location (only near top / contact area) ─────────────────────────────────
  const headerBlob = lines.slice(0, 12).join('\n');
  const locationRe = /\b([A-Z][a-zA-Z.]+(?:\s[A-Z][a-zA-Z.]+)*,\s*(?:[A-Z]{2}|[A-Za-z]{3,}(?:\s[A-Za-z]+)?)(?:,\s*[A-Z]{2,3})?)\b/;
  const locMatch = headerBlob.match(locationRe);
  let location = locMatch ? locMatch[1].trim() : '';
  if (location && PDF_JUNK_RE.test(location)) location = '';

  // ── Name — never accept PDF junk like "Type Catalog" ────────────────────────
  let name = '';
  const SECTION_STOP_RE = /^(summary|experience|education|skills|certif|project|contact|phone|email|objective|profile|employment|linkedin|github|address|type|catalog)/i;
  for (const line of lines.slice(0, 12)) {
    const clean = line.replace(/[^a-zA-Z\s.'\-]/g, '').trim();
    if (
      !line.includes('@') &&
      !/\d{3}/.test(line) &&
      !SECTION_STOP_RE.test(clean) &&
      isValidName(clean)
    ) {
      name = titleCase(clean);
      break;
    }
  }
  if (!name) {
    const fromFile = fileName
      .replace(/\.[^.]+$/, '')
      .replace(/[_\-]/g, ' ')
      .replace(/resume|cv|curriculum\s*vitae|\d+/gi, '')
      .trim();
    if (isValidName(fromFile)) name = titleCase(fromFile);
  }
  if (!name && email) {
    const inferred = nameFromEmail(email);
    if (inferred) name = inferred;
  }

  // ── Current title ───────────────────────────────────────────────────────────
  const titleRe = /^(Senior|Lead|Principal|Staff|Junior|Mid|Head of|VP|Director|Manager|Engineer|Developer|Designer|Analyst|Consultant|Specialist|Architect|Product|Software|Frontend|Backend|Full.?Stack|DevOps|Data|QA|SRE|CTO|CIO|CEO|COO)[^.\n]{3,80}/i;
  let currentTitle = '';
  for (const line of lines.slice(0, 15)) {
    if (titleRe.test(line) && !line.includes('@') && line.length < 90) {
      currentTitle = line.trim().slice(0, 80);
      break;
    }
  }

  // ── Skills (prefer skills section; never invent) ────────────────────────────
  const foundSkills: string[] = [];
  const skillsStartIdx = sections.get('skills');
  const inSkillsSection = skillsStartIdx !== undefined;
  const skillsText = inSkillsSection
    ? extractSectionText(lines, skillsStartIdx!, sections)
    : '';
  // Only scan full text for distinctive multi-word / uncommon skills when no section
  const skillHaystack = inSkillsSection ? skillsText : text;
  for (const skill of SKILL_KEYWORDS) {
    if (skillMatches(skill, skillHaystack, inSkillsSection)) foundSkills.push(skill);
  }

  // ── Experience section only (do not invent from whole doc) ──────────────────
  const expStartIdx = sections.get('experience');
  const expText = expStartIdx !== undefined ? extractSectionText(lines, expStartIdx, sections) : '';
  const workItems = expText ? parseWorkItems(expText) : [];
  const totalYears = expText ? calcTotalYears(expText) : 0;

  let experienceYears: number | null = totalYears > 0 ? totalYears : null;
  if (!experienceYears) {
    const ym = text.match(/(\d+)\+?\s*years?\s*(of\s*)?(experience|in\s)/i);
    if (ym) {
      const n = parseInt(ym[1], 10);
      if (n >= 0 && n <= 50) experienceYears = n;
    }
  }

  // ── Education section only ──────────────────────────────────────────────────
  const eduStartIdx = sections.get('education');
  const eduText = eduStartIdx !== undefined ? extractSectionText(lines, eduStartIdx, sections) : '';
  const educationItems = eduText ? parseEducationItems(eduText) : [];

  // ── Certifications ─────────────────────────────────────────────────────────
  const certs: string[] = [];
  const certIdx = sections.get('certif');
  const certText = certIdx !== undefined ? extractSectionText(lines, certIdx, sections) : '';
  if (certText) {
    for (const re of CERT_PATTERNS) {
      const m = certText.match(re);
      if (m && !certs.includes(m[0].trim())) certs.push(m[0].trim());
    }
  }

  // ── Languages — only from a Languages section (avoids "English" false hits) ─
  const LANG_LIST = ['English', 'Spanish', 'French', 'German', 'Mandarin', 'Chinese',
    'Hindi', 'Arabic', 'Portuguese', 'Russian', 'Japanese', 'Korean', 'Italian', 'Dutch',
    'Swedish', 'Polish', 'Turkish', 'Vietnamese', 'Thai', 'Indonesian', 'Malay'];
  const langIdx = sections.get('languages');
  const langText = langIdx !== undefined ? extractSectionText(lines, langIdx, sections) : '';
  const languages = langText
    ? LANG_LIST.filter(l => new RegExp(`\\b${l}\\b`, 'i').test(langText))
    : [];

  // ── Summary — copy only; never fabricate ────────────────────────────────────
  const summaryIdx = sections.get('summary');
  const summary = summaryIdx !== undefined
    ? extractSectionText(lines, summaryIdx, sections).slice(0, 600)
    : '';

  // ── Confidence score ────────────────────────────────────────────────────────
  let confidence = 0;
  if (name && isValidName(name)) confidence += 18;
  if (email) confidence += 18;
  if (phone) confidence += 12;
  if (foundSkills.length >= 3) confidence += 14;
  else if (foundSkills.length > 0) confidence += 8;
  if (workItems.length >= 2) confidence += 14;
  else if (workItems.length > 0 || experienceYears) confidence += 8;
  if (educationItems.length > 0) confidence += 10;
  if (currentTitle) confidence += 5;
  if (linkedin || github) confidence += 3;
  if (summary) confidence += 3;
  if (!text || text.length < 80) confidence = Math.min(confidence, 15);

  return {
    name,
    email,
    phone,
    location,
    linkedin,
    github,
    portfolio,
    currentTitle,
    skills: foundSkills.slice(0, 30),
    experienceYears,
    workExperience: workItems,
    education: educationItems,
    certifications: certs,
    languages,
    summary,
    _confidence: Math.min(confidence, 100),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// File → text extraction
// ─────────────────────────────────────────────────────────────────────────────
async function extractText(buffer: Buffer, mimeType: string, fileName: string): Promise<{ text: string; method: string }> {
  const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();

  const finalize = (raw: string, method: string) => {
    const text = cleanExtractedText(raw);
    if (!isCleanText(text)) return null;
    // Reject if still dominated by PDF junk after cleaning
    const junkHits = (text.match(/\b(catalog|endobj|xref|flatedecode)\b/gi) || []).length;
    if (junkHits >= 2) return null;
    return { text, method };
  };

  // DOCX / DOC
  if (ext === '.docx' || mimeType.includes('wordprocessingml') || ext === '.doc' || mimeType.includes('msword')) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      const ok = finalize(result.value || '', 'mammoth-docx');
      if (ok) return ok;
    } catch { /* ignore */ }
  }

  // TXT
  if (ext === '.txt' || mimeType === 'text/plain') {
    const ok = finalize(buffer.toString('utf-8'), 'plain-text');
    if (ok) return ok;
  }

  // PDF — pdf-parse v2
  if (ext === '.pdf' || mimeType === 'application/pdf' || mimeType === '' || mimeType === 'application/octet-stream') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PDFParse } = require('pdf-parse');
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        const ok = finalize(String(result?.text || ''), 'pdf-parse-v2');
        if (ok) return ok;
      } finally {
        try { await parser.destroy(); } catch { /* ignore */ }
      }
    } catch (err) {
      console.warn('[resume-parse] pdf-parse v2 failed:', err instanceof Error ? err.message : err);
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require('pdf-parse');
      if (typeof pdfParse === 'function') {
        const result = await pdfParse(buffer);
        const ok = finalize(String(result?.text || ''), 'pdf-parse-v1');
        if (ok) return ok;
      }
    } catch { /* ignore */ }
  }

  // Last resort ASCII — only if it does NOT look like PDF binary
  try {
    const raw = buffer.toString('utf8');
    if (!PDF_JUNK_RE.test(raw.slice(0, 2000)) && !raw.includes('%PDF')) {
      const runs = (raw.match(/[A-Za-z0-9@._+\-/#,&() ]{4,}/g) || []).filter((s) => /[a-zA-Z]{3,}/.test(s));
      const ok = finalize(runs.join('\n'), 'ascii-runs');
      if (ok && ok.text.length >= 120) return ok;
    }
  } catch { /* ignore */ }

  return { text: '', method: 'none' };
}

// ─────────────────────────────────────────────────────────────────────────────
// API Route
// ─────────────────────────────────────────────────────────────────────────────
export const POST = withAuth(async (req: NextRequest, _ctx, session) => {
  try {
    const ip = getClientIp(req);
    const rl = rateLimit(`resume-parse:${ip}`, 10, 10 * 60 * 1000);
    if (!rl.success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Try again in a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File too large. Maximum size is 5 MB.' }, { status: 413 });
    }

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_MIME.has(file.type) && !ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Upload PDF, DOCX, DOC, or TXT.' },
        { status: 415 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { text, method } = await extractText(buffer, file.type, file.name);

    const textEmail = extractBestEmail(text);
    const textPhoneMatch = text.match(/(\+\d{1,3}[\s.\-]?)?\d[\d\s.\-]{8,16}\d/);
    const textPhone = textPhoneMatch && textPhoneMatch[0].replace(/\D/g, '').length >= 10
      ? textPhoneMatch[0].trim()
      : '';

    if (!text || text.length < 40) {
      return NextResponse.json({
        name: '',
        email: textEmail,
        phone: textPhone,
        location: '',
        linkedin: '',
        github: '',
        portfolio: '',
        currentTitle: '',
        summary: '',
        skills: [],
        experienceYears: null,
        workExperience: [],
        education: [],
        certifications: [],
        languages: [],
        _confidence: 5,
        _meta: {
          parseMethod: method || 'none',
          textLength: text.length,
          fileName: file.name,
          fileSize: file.size,
          confidence: 5,
          warning:
            'Could not extract readable text. Use a text-based PDF or DOCX (not a scanned image).',
        },
      });
    }

    // ── Always run deterministic rules, then hybrid-merge AI when available ────
    const rulesParsed = parseResume(text, file.name);
    if (!rulesParsed.email && textEmail) rulesParsed.email = textEmail;
    if (!rulesParsed.phone && textPhone) rulesParsed.phone = textPhone;

    const rulesAsAI: AIResumeResult = {
      name: rulesParsed.name,
      email: rulesParsed.email,
      phone: rulesParsed.phone,
      location: rulesParsed.location,
      linkedin: rulesParsed.linkedin,
      github: rulesParsed.github,
      portfolio: rulesParsed.portfolio,
      currentTitle: rulesParsed.currentTitle,
      summary: rulesParsed.summary,
      skills: rulesParsed.skills,
      experienceYears: rulesParsed.experienceYears,
      workExperience: rulesParsed.workExperience,
      education: rulesParsed.education,
      certifications: rulesParsed.certifications,
      languages: rulesParsed.languages,
    };

    let aiResult: AIResumeResult | null = null;
    let aiAllowed = true;
    if (session?.organizationId) {
      const { plan } = await getPlanContext(session.organizationId);
      aiAllowed = hasFeature(plan, 'ai');
    }
    if (aiAllowed && (await isAIEnabledForOrg(session?.organizationId)) && text.length > 80) {
      aiResult = await parseResumeWithAI(text, session?.organizationId);
      if (aiResult) {
        if (textEmail) aiResult.email = textEmail;
        else if (aiResult.email && scoreEmail(aiResult.email) < 35) aiResult.email = '';
        if (!aiResult.phone && textPhone) aiResult.phone = textPhone;
        if (aiResult.name && !isValidName(aiResult.name)) aiResult.name = '';
      }
    }

    const merged = mergeResumeResults(aiResult, rulesAsAI);

    // Final contact grounding from source text
    if (textEmail) merged.email = textEmail;
    if (!merged.phone && textPhone) merged.phone = textPhone;
    if (merged.name && !isValidName(merged.name)) merged.name = '';
    if (!merged.name && merged.email) {
      const inferred = nameFromEmail(merged.email);
      if (inferred) merged.name = inferred;
    }
    if (!merged.name) {
      const fromFile = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[_\-]+/g, ' ')
        .replace(/resume|cv|curriculum\s*vitae|\d+/gi, '')
        .trim();
      if (isValidName(fromFile)) merged.name = titleCase(fromFile);
    }

    // Prefer current title from latest role when header title missing
    if (!merged.currentTitle && merged.workExperience?.[0]?.title) {
      merged.currentTitle = merged.workExperience[0].title;
    }

    let confidence = 35;
    if (aiResult) confidence = 55;
    if (merged.name) confidence += 12;
    if (merged.email) confidence += 15;
    if (merged.phone) confidence += 6;
    if (merged.skills.length >= 3) confidence += 8;
    else if (merged.skills.length) confidence += 4;
    if (merged.workExperience.length >= 2) confidence += 8;
    else if (merged.workExperience.length) confidence += 4;
    if (merged.education.length) confidence += 5;
    if (method === 'ascii-runs') confidence = Math.min(confidence, 40);
    if (text.length < 80) confidence = Math.min(confidence, 20);
    confidence = Math.min(98, Math.max(0, confidence));

    const parseMethod = aiResult ? 'hybrid-ai+rules' : method;

    return NextResponse.json({
      name: merged.name,
      email: merged.email,
      phone: merged.phone,
      location: merged.location,
      linkedin: merged.linkedin,
      github: merged.github,
      portfolio: merged.portfolio,
      currentTitle: merged.currentTitle,
      summary: merged.summary,
      skills: merged.skills,
      experienceYears: merged.experienceYears,
      experience: merged.experienceYears,
      workExperience: merged.workExperience,
      education: merged.education,
      certifications: merged.certifications,
      languages: merged.languages,
      _confidence: confidence,
      _meta: {
        parseMethod,
        model: aiResult ? (process.env.OPENAI_MODEL || 'gpt-4o-mini') : undefined,
        textLength: text.length,
        fileName: file.name,
        fileSize: file.size,
        confidence,
        extractMethod: method,
        aiUsed: !!aiResult,
        workCount: merged.workExperience.length,
        skillCount: merged.skills.length,
        warning:
          confidence < 40
            ? 'Low extraction quality — review every field before saving. Prefer a text PDF or DOCX.'
            : !merged.name || !merged.email
              ? 'Some contact fields need manual review before saving.'
              : undefined,
      },
    });
  } catch (error) {
    console.error('[resume-parse] Unexpected error:', error);
    return NextResponse.json({ error: 'Failed to parse resume' }, { status: 500 });
  }
});
