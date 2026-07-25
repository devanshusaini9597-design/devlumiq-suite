/**
 * Careers chatbot FAQ matching + job suggestion helpers (pure, unit-tested).
 */

export type FaqItem = { q: string; a: string; keywords: string[] };

export const DEFAULT_CAREERS_FAQ: FaqItem[] = [
  {
    q: 'How do I apply?',
    a: 'I can walk you through applying here in chat — say “help me apply” — or open any role and submit your resume on the job page.',
    keywords: ['apply', 'application', 'submit', 'how to apply'],
  },
  {
    q: 'What is the hiring process?',
    a: 'Typical steps: application review → recruiter screen → interviews → offer. Timing varies by role; I can help you find a matching open position to get started.',
    keywords: ['process', 'hiring', 'interview', 'timeline', 'steps'],
  },
  {
    q: 'Do you offer remote roles?',
    a: 'Some roles are remote or hybrid. Check the location field on each job listing, or tell me you want remote and I will list matching openings.',
    keywords: ['remote', 'hybrid', 'work from home', 'wfh'],
  },
  {
    q: 'Can I update my application?',
    a: 'Reply to your confirmation email or use the contact link on this page with your name and the role you applied for. A recruiter will help update your materials.',
    keywords: ['update', 'change', 'edit application', 'resume'],
  },
];

export function parseCompanyFaq(raw: unknown): FaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const q = typeof o.q === 'string' ? o.q : typeof o.question === 'string' ? o.question : '';
      const a = typeof o.a === 'string' ? o.a : typeof o.answer === 'string' ? o.answer : '';
      const keywords = Array.isArray(o.keywords)
        ? o.keywords.filter((k): k is string => typeof k === 'string')
        : [];
      if (!q || !a) return null;
      return { q, a, keywords };
    })
    .filter((x): x is FaqItem => x != null);
}

export function matchFaq(message: string, faq: FaqItem[]): string | null {
  const lower = message.toLowerCase();
  for (const item of faq) {
    if (item.keywords.some((k) => lower.includes(k.toLowerCase()))) return item.a;
    if (item.q && lower.includes(item.q.toLowerCase().slice(0, 24))) return item.a;
  }
  return null;
}

export function suggestJobs(
  jobs: Array<{
    id: string;
    title: string;
    department: string;
    location: string;
    type: string;
    description: string | null;
    requirements: string | null;
  }>,
  message: string,
  limit = 5,
) {
  const tokens = message
    .toLowerCase()
    .split(/[^a-z0-9+#.]/i)
    .filter((t) => t.length > 2);
  const scored = jobs.map((j) => {
    const hay = `${j.title} ${j.department} ${j.location} ${j.type} ${j.description || ''} ${j.requirements || ''}`.toLowerCase();
    const score = tokens.reduce((s, t) => (hay.includes(t) ? s + 1 : s), 0);
    return { job: j, score };
  });
  const matched = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.job);
  if (matched.length) return matched;
  return jobs.slice(0, limit);
}
