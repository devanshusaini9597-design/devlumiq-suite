// ─────────────────────────────────────────────────────────────────────────────
// AI Utility — Central OpenAI integration with graceful fallback
//
// All AI features work WITHOUT an API key (rule-based fallbacks).
// When OPENAI_API_KEY is set, AI enhances every feature automatically.
//
// Supported models: gpt-4o-mini (default, cheapest), gpt-4o, gpt-3.5-turbo
// Cost: ~$0.15 per 1M input tokens with gpt-4o-mini
// ─────────────────────────────────────────────────────────────────────────────

import { resolveOpenAIKey, resolveOrgCredential } from '@/lib/org-credentials';

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';

/** Host-level AI availability (env). Prefer isAIEnabledForOrg for tenant BYOK. */
export function isAIEnabled(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

/** Org-aware: vault / IntegrationConfig / env */
export async function isAIEnabledForOrg(organizationId?: string | null): Promise<boolean> {
  const key = await resolveOpenAIKey(organizationId);
  return !!key;
}

export async function getAIEngineStatus(organizationId?: string | null): Promise<{
  enabled: boolean;
  source: 'vault' | 'integration_config' | 'env' | null;
  model: string;
}> {
  const cred = await resolveOrgCredential(organizationId, 'openai');
  return {
    enabled: !!cred?.secret,
    source: cred?.source ?? null,
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
  };
}

/** Get configured model or default */
function getModel(): string {
  return process.env.OPENAI_MODEL || DEFAULT_MODEL;
}

// ─────────────────────────────────────────────────────────────────────────────
// Core API call
// ─────────────────────────────────────────────────────────────────────────────

interface AICallOptions {
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
  /** When set, resolves OpenAI key from org BYOK vault first */
  organizationId?: string | null;
}

interface AIResponse {
  content: string;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

/** Call OpenAI API. Returns null if key is missing or call fails. */
export async function callAI(options: AICallOptions): Promise<AIResponse | null> {
  const apiKey = await resolveOpenAIKey(options.organizationId);
  if (!apiKey) return null;

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: getModel(),
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userPrompt },
        ],
        temperature: options.temperature ?? 0.1,
        max_tokens: options.maxTokens ?? 2000,
        ...(options.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      console.error('[AI] OpenAI API error:', response.status, err);
      return null;
    }

    const data = await response.json();
    return {
      content: data.choices?.[0]?.message?.content ?? '',
      usage: data.usage,
    };
  } catch (error) {
    console.error('[AI] OpenAI call failed:', error);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Resume Parser
// ─────────────────────────────────────────────────────────────────────────────

export interface AIResumeResult {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  currentTitle: string;
  summary: string;
  skills: string[];
  experienceYears: number | null;
  workExperience: { title: string; company: string; startDate: string; endDate: string; current: boolean; description: string }[];
  education: { degree: string; institution: string; year: string; gpa: string }[];
  certifications: string[];
  languages: string[];
}

const RESUME_SYSTEM_PROMPT = `You are an enterprise ATS resume parser. Extract ONLY facts that appear in the resume text.

CRITICAL RULES:
- NEVER invent, guess, or fill placeholders (no "John Doe", "example.com", "Acme Corp", fake phones, or made-up jobs).
- If a field is not clearly present in the text, use "" , [] , or null.
- Do not invent a professional summary — only copy/condense text that exists in a summary/profile/objective section.
- Skills must appear in the resume (skills section or explicit tech stack). Do not infer soft skills.
- Languages only if a Languages section (or clear fluency list) exists.
- Email/phone/URLs must match the text exactly (normalize https:// only).
- workExperience: extract every distinct role. Prefer title + company + dates. Dates as written (e.g. "Jan 2021", "2020", "Present").
- education: degree, institution, year/gpa when present.
- currentTitle: the most recent / current job title if present near the header or latest role.
- location: city/region from the contact header only.

Return JSON with these exact fields:
{
  "name": "",
  "email": "",
  "phone": "",
  "location": "",
  "linkedin": "",
  "github": "",
  "portfolio": "",
  "currentTitle": "",
  "summary": "",
  "skills": [],
  "experienceYears": null,
  "workExperience": [{"title": "", "company": "", "startDate": "", "endDate": "", "current": false, "description": ""}],
  "education": [{"degree": "", "institution": "", "year": "", "gpa": ""}],
  "certifications": [],
  "languages": []
}
For experienceYears, calculate from non-overlapping work history dates when possible; otherwise null.`

function isPlaceholderName(name: string) {
  return /^(john doe|jane doe|candidate name|your name|unnamed)$/i.test(name.trim());
}

/** Drop AI fields that are clearly not grounded in the source resume text. */
export function sanitizeAIResumeResult(parsed: AIResumeResult, sourceText: string): AIResumeResult {
  const text = sourceText || '';
  // Document-only AI (no local text) — keep fields, strip obvious placeholders
  if (text.trim().length < 80) {
    const email = (parsed.email || '').trim().toLowerCase();
    return {
      ...parsed,
      name: parsed.name && !isPlaceholderName(parsed.name) ? parsed.name.trim() : '',
      email: email && scoreEmailLocal(email) >= 35 && !/example\.com$/.test(email) ? email : '',
      phone: (parsed.phone || '').replace(/\D/g, '').length >= 10 ? parsed.phone.trim() : '',
      skills: (parsed.skills || []).map(String).filter((s) => s.length >= 2).slice(0, 30),
      workExperience: (parsed.workExperience || []).slice(0, 8),
      education: (parsed.education || []).slice(0, 5),
    };
  }
  const lower = text.toLowerCase();
  const compact = lower.replace(/\s+/g, '');

  const appears = (value: string, minLen = 3) => {
    const v = value.trim();
    if (!v || v.length < minLen) return false;
    const needle = v.toLowerCase();
    return lower.includes(needle) || compact.includes(needle.replace(/\s+/g, ''));
  };

  const email = (parsed.email || '').trim().toLowerCase();
  const phoneDigits = (parsed.phone || '').replace(/\D/g, '');
  const sourceDigits = text.replace(/\D/g, '');

  const skills = (parsed.skills || [])
    .map((s) => String(s).trim())
    .filter((s) => s.length >= 2 && appears(s, 2))
    .slice(0, 30);

  const languages = (parsed.languages || [])
    .map((s) => String(s).trim())
    .filter((s) => appears(s, 3))
    .slice(0, 12);

  const certifications = (parsed.certifications || [])
    .map((s) => String(s).trim())
    .filter((s) => appears(s, 3))
    .slice(0, 15);

  const workExperience = (parsed.workExperience || [])
    .filter((w) => {
      const title = String(w?.title || '').trim();
      const company = String(w?.company || '').trim();
      if (!title && !company) return false;
      return (title && appears(title, 3)) || (company && appears(company, 3));
    })
    .slice(0, 8)
    .map((w) => ({
      title: String(w.title || ''),
      company: String(w.company || ''),
      startDate: String(w.startDate || ''),
      endDate: String(w.endDate || ''),
      current: !!w.current,
      description: String(w.description || '').slice(0, 500),
    }));

  const education = (parsed.education || [])
    .filter((e) => {
      const degree = String(e?.degree || '').trim();
      const institution = String(e?.institution || '').trim();
      if (!degree && !institution) return false;
      return (degree && appears(degree, 3)) || (institution && appears(institution, 3));
    })
    .slice(0, 5)
    .map((e) => ({
      degree: String(e.degree || ''),
      institution: String(e.institution || ''),
      year: String(e.year || ''),
      gpa: String(e.gpa || ''),
    }));

  const name = (parsed.name || '').trim();
  const nameOk = (() => {
    if (!name) return false;
    const lower = name.toLowerCase();
    if (/\b(type|catalog|endobj|stream|font|object)\b/i.test(lower)) return false;
    if (!appears(name, 3) && !email) return false;
    // Allow name inferred from email local part even if not in body
    if (appears(name, 3)) return true;
    const local = (email || '').split('@')[0]?.replace(/\d+/g, '') || '';
    const compactName = name.toLowerCase().replace(/\s+/g, '');
    return local.includes(compactName) || compactName.includes(local.slice(0, 6));
  })();

  const summary = (parsed.summary || '').trim();
  const location = (parsed.location || '').trim();
  const currentTitle = (parsed.currentTitle || '').trim();

  const safeEmail = email && scoreEmailLocal(email) >= 35 && (lower.includes(email) || compact.includes(email.replace(/\s+/g, '')))
    ? email
    : '';

  return {
    name: nameOk ? name : '',
    email: safeEmail,
    phone:
      parsed.phone && phoneDigits.length >= 10 && sourceDigits.includes(phoneDigits)
        ? parsed.phone.trim()
        : '',
    location: location && appears(location, 3) && !/\b(type|catalog)\b/i.test(location) ? location : '',
    linkedin: parsed.linkedin && /linkedin\.com/i.test(parsed.linkedin) && appears('linkedin', 4)
      ? parsed.linkedin.trim()
      : '',
    github: parsed.github && /github\.com/i.test(parsed.github) && appears('github', 4)
      ? parsed.github.trim()
      : '',
    portfolio: parsed.portfolio && /^https?:\/\//i.test(parsed.portfolio) && appears(parsed.portfolio.replace(/^https?:\/\//i, '').split('/')[0], 4)
      ? parsed.portfolio.trim()
      : '',
    currentTitle: currentTitle && appears(currentTitle, 3) && !/\b(type|catalog)\b/i.test(currentTitle) ? currentTitle : '',
    summary: (() => {
      if (!summary) return '';
      if (/\b(type\s*catalog|endobj)\b/i.test(summary)) return '';
      const words = summary.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      if (words.length < 4) return appears(summary, 8) ? summary.slice(0, 600) : '';
      const hits = words.filter((w) => lower.includes(w)).length;
      return hits / words.length >= 0.45 ? summary.slice(0, 600) : '';
    })(),
    skills,
    experienceYears: typeof parsed.experienceYears === 'number' && parsed.experienceYears >= 0 && parsed.experienceYears <= 50
      ? parsed.experienceYears
      : null,
    workExperience,
    education,
    certifications,
    languages,
  };
}

function scoreEmailLocal(email: string): number {
  const m = email.toLowerCase().match(/^([a-z0-9._%+\-]+)@([a-z0-9.\-]+)\.([a-z]{2,})$/);
  if (!m) return 0;
  const tld = m[3];
  const common = new Set(['com', 'org', 'net', 'edu', 'io', 'co', 'in', 'uk', 'us', 'ai', 'app', 'dev']);
  let score = 10;
  if (common.has(tld)) score += 40;
  if (m[2].length >= 3) score += 15;
  if (tld.length <= 2 && !common.has(tld)) score -= 30;
  return score;
}

function resumeFromModelJson(content: string, sourceText: string): AIResumeResult | null {
  try {
    const parsed = JSON.parse(content);
    const raw: AIResumeResult = {
      name: parsed.name || '',
      email: parsed.email || '',
      phone: parsed.phone || '',
      location: parsed.location || '',
      linkedin: parsed.linkedin || '',
      github: parsed.github || '',
      portfolio: parsed.portfolio || '',
      currentTitle: parsed.currentTitle || '',
      summary: parsed.summary || '',
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      experienceYears: typeof parsed.experienceYears === 'number' ? parsed.experienceYears : null,
      workExperience: Array.isArray(parsed.workExperience) ? parsed.workExperience : [],
      education: Array.isArray(parsed.education) ? parsed.education : [],
      certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
      languages: Array.isArray(parsed.languages) ? parsed.languages : [],
    };
    return sanitizeAIResumeResult(raw, sourceText);
  } catch {
    console.error('[AI] Failed to parse resume JSON response');
    return null;
  }
}

export async function parseResumeWithAI(
  text: string,
  organizationId?: string | null,
): Promise<AIResumeResult | null> {
  const result = await callAI({
    systemPrompt: RESUME_SYSTEM_PROMPT,
    userPrompt: `Parse this resume into the required JSON. Be exhaustive on workExperience and skills, but never invent.\n\nResume text:\n\n${text.slice(0, 20000)}`,
    jsonMode: true,
    temperature: 0,
    maxTokens: 3500,
    organizationId,
  });

  if (!result?.content) return null;
  return resumeFromModelJson(result.content, text);
}

/**
 * Send the original PDF/DOCX to OpenAI when local text extraction is thin.
 * Uses the Responses API file input (BYOK key).
 */
export async function parseResumeWithAIDocument(
  fileName: string,
  mimeType: string,
  buffer: Buffer,
  organizationId?: string | null,
  extractedHint = '',
): Promise<AIResumeResult | null> {
  const apiKey = await resolveOpenAIKey(organizationId);
  if (!apiKey) return null;
  if (buffer.length > 8 * 1024 * 1024) return null;

  const mime = mimeType || (fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
  const dataUrl = `data:${mime};base64,${buffer.toString('base64')}`;

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: getModel(),
        temperature: 0,
        max_output_tokens: 3500,
        input: [
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: `${RESUME_SYSTEM_PROMPT}\n\nParse the attached resume file. Return JSON only.${
                  extractedHint ? `\n\nPartial extracted text (may be incomplete):\n${extractedHint.slice(0, 4000)}` : ''
                }`,
              },
              {
                type: 'input_file',
                filename: fileName,
                file_data: dataUrl,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text().catch(() => '');
      console.warn('[AI] Document parse failed:', response.status, err.slice(0, 240));
      return null;
    }

    const data = (await response.json()) as {
      output_text?: string;
      output?: Array<{ content?: Array<{ text?: string; type?: string }> }>;
    };
    const text =
      data.output_text ||
      data.output
        ?.flatMap((o) => o.content || [])
        .map((c) => c.text || '')
        .join('\n') ||
      '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return resumeFromModelJson(jsonMatch[0], extractedHint || text);
  } catch (error) {
    console.warn('[AI] Document parse error:', error instanceof Error ? error.message : error);
    return null;
  }
}

/** Prefer the stronger of AI + rule-based extracts field-by-field (enterprise hybrid). */
export function mergeResumeResults(
  ai: AIResumeResult | null | undefined,
  rules: AIResumeResult,
): AIResumeResult {
  if (!ai) return rules;

  const pickStr = (a: string, b: string) => {
    const A = (a || '').trim();
    const B = (b || '').trim();
    if (!A) return B;
    if (!B) return A;
    // Prefer longer grounded values for titles/summaries; contact prefers rules when both set
    return A.length >= B.length ? A : B;
  };

  const unionSkills = Array.from(
    new Set(
      [...(ai.skills || []), ...(rules.skills || [])]
        .map((s) => String(s).trim())
        .filter((s) => s.length >= 2),
    ),
  ).slice(0, 40);

  const unionCerts = Array.from(
    new Set([...(ai.certifications || []), ...(rules.certifications || [])].map((s) => String(s).trim()).filter(Boolean)),
  ).slice(0, 20);

  const unionLangs = Array.from(
    new Set([...(ai.languages || []), ...(rules.languages || [])].map((s) => String(s).trim()).filter(Boolean)),
  ).slice(0, 15);

  const workScore = (list: AIResumeResult['workExperience']) =>
    (list || []).reduce((n, w) => n + (w.title ? 2 : 0) + (w.company ? 2 : 0) + (w.startDate ? 1 : 0) + (w.description ? 1 : 0), 0);

  const eduScore = (list: AIResumeResult['education']) =>
    (list || []).reduce((n, e) => n + (e.degree ? 2 : 0) + (e.institution ? 2 : 0) + (e.year ? 1 : 0), 0);

  const workExperience =
    workScore(ai.workExperience) >= workScore(rules.workExperience) && (ai.workExperience?.length || 0) > 0
      ? ai.workExperience
      : rules.workExperience?.length
        ? rules.workExperience
        : ai.workExperience || [];

  const education =
    eduScore(ai.education) >= eduScore(rules.education) && (ai.education?.length || 0) > 0
      ? ai.education
      : rules.education?.length
        ? rules.education
        : ai.education || [];

  // Contact: prefer rule-based email/phone (regex-validated), fill gaps from AI
  const email = (rules.email || '').trim() || (ai.email || '').trim();
  const phone = (rules.phone || '').trim() || (ai.phone || '').trim();
  const name = (rules.name || '').trim() || (ai.name || '').trim();

  const yearsCandidates = [ai.experienceYears, rules.experienceYears].filter(
    (y): y is number => typeof y === 'number' && y >= 0 && y <= 50,
  );
  const experienceYears = yearsCandidates.length ? Math.max(...yearsCandidates) : null;

  return {
    name,
    email,
    phone,
    location: pickStr(ai.location, rules.location),
    linkedin: pickStr(rules.linkedin, ai.linkedin),
    github: pickStr(rules.github, ai.github),
    portfolio: pickStr(rules.portfolio, ai.portfolio),
    currentTitle: pickStr(ai.currentTitle, rules.currentTitle),
    summary: pickStr(ai.summary, rules.summary),
    skills: unionSkills,
    experienceYears,
    workExperience: workExperience.slice(0, 10),
    education: education.slice(0, 6),
    certifications: unionCerts,
    languages: unionLangs,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Candidate Ranking
// ─────────────────────────────────────────────────────────────────────────────

export interface CandidateForRanking {
  id: string;
  name: string;
  skills: string[];
  experience: number | null;
  currentTitle: string | null;
  summary?: string | null;
}

export interface JobForRanking {
  title: string;
  department: string | null;
  description: string | null;
  requirements: string | null;
  skills: string[];
}

export interface RankedCandidate {
  candidateId: string;
  score: number;
  reasoning: string;
  strengths: string[];
  gaps: string[];
}

const RANKING_SYSTEM_PROMPT = `You are an expert recruiter. Score and rank candidates against a job posting.
For each candidate, provide:
- score: 0-100 (how well they match the job)
- reasoning: one sentence explaining the score
- strengths: top 2-3 matching qualifications
- gaps: top 1-2 missing requirements

Return JSON: { "rankings": [{ "candidateId": "", "score": 0, "reasoning": "", "strengths": [], "gaps": [] }] }
Be objective and fair. Base scores on skill match, experience relevance, and title alignment.`;

export async function rankCandidatesWithAI(
  candidates: CandidateForRanking[],
  job: JobForRanking,
  organizationId?: string | null,
): Promise<RankedCandidate[] | null> {
  const candidateSummaries = candidates.map(c =>
    `ID: ${c.id} | Name: ${c.name} | Title: ${c.currentTitle || 'N/A'} | Experience: ${c.experience ?? 'N/A'} years | Skills: ${c.skills.join(', ') || 'None listed'}${c.summary ? ` | Summary: ${c.summary.slice(0, 200)}` : ''}`
  ).join('\n');

  const jobSummary = `Title: ${job.title}\nDepartment: ${job.department || 'N/A'}\nDescription: ${(job.description || '').slice(0, 500)}\nRequirements: ${(job.requirements || '').slice(0, 500)}\nSkills: ${job.skills.join(', ') || 'None specified'}`;

  const result = await callAI({
    systemPrompt: RANKING_SYSTEM_PROMPT,
    userPrompt: `JOB:\n${jobSummary}\n\nCANDIDATES:\n${candidateSummaries}`,
    jsonMode: true,
    temperature: 0.2,
    maxTokens: 3000,
    organizationId,
  });

  if (!result?.content) return null;

  try {
    const parsed = JSON.parse(result.content);
    return Array.isArray(parsed.rankings) ? parsed.rankings : null;
  } catch {
    console.error('[AI] Failed to parse ranking JSON response');
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Job Description Generator
// ─────────────────────────────────────────────────────────────────────────────

export interface GeneratedJobDescription {
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  salaryRange: string;
}

const JD_SYSTEM_PROMPT = `You are an expert HR copywriter. Generate a professional, inclusive job description.
Return JSON:
{
  "title": "Job title",
  "description": "2-3 paragraph overview",
  "responsibilities": ["resp1", "resp2", ...],
  "requirements": ["req1", "req2", ...],
  "niceToHave": ["nice1", "nice2", ...],
  "skills": ["skill1", "skill2", ...],
  "salaryRange": "estimated range like $80,000 - $120,000"
}
Use inclusive language. Avoid gendered terms. Keep it concise and compelling.`;

export async function generateJobDescriptionWithAI(input: {
  title: string;
  department?: string;
  level?: string;
  type?: string;
  notes?: string;
  organizationId?: string | null;
}): Promise<GeneratedJobDescription | null> {
  const prompt = `Generate a job description for:
Title: ${input.title}
Department: ${input.department || 'Not specified'}
Level: ${input.level || 'Mid-level'}
Type: ${input.type || 'Full-time'}
${input.notes ? `Additional notes: ${input.notes}` : ''}`;

  const result = await callAI({
    systemPrompt: JD_SYSTEM_PROMPT,
    userPrompt: prompt,
    jsonMode: true,
    temperature: 0.6,
    maxTokens: 2000,
    organizationId: input.organizationId,
  });

  if (!result?.content) return null;

  try {
    return JSON.parse(result.content);
  } catch {
    console.error('[AI] Failed to parse JD JSON response');
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Email Drafting
// ─────────────────────────────────────────────────────────────────────────────

export interface DraftedEmail {
  subject: string;
  body: string;
  tone: string;
}

const EMAIL_SYSTEM_PROMPT = `You are a professional recruiter writing emails to candidates.
Draft a clear, warm, and professional email based on the context provided.
Return JSON: { "subject": "", "body": "", "tone": "professional" }
Use appropriate greeting and sign-off. Keep the body concise (3-5 paragraphs max).
Do NOT include placeholder brackets — write complete sentences.`;

export async function draftEmailWithAI(input: {
  type: 'outreach' | 'rejection' | 'interview_invite' | 'offer' | 'follow_up' | 'custom';
  candidateName: string;
  jobTitle?: string;
  companyName?: string;
  senderName?: string;
  customInstructions?: string;
  interviewDate?: string;
  interviewTime?: string;
  salary?: string;
  organizationId?: string | null;
}): Promise<DraftedEmail | null> {
  const prompt = `Draft a ${input.type.replace('_', ' ')} email:
Candidate: ${input.candidateName}
Job: ${input.jobTitle || 'N/A'}
Company: ${input.companyName || 'Our company'}
Sender: ${input.senderName || 'Recruitment Team'}
${input.interviewDate ? `Interview Date: ${input.interviewDate}` : ''}
${input.interviewTime ? `Interview Time: ${input.interviewTime}` : ''}
${input.salary ? `Salary: ${input.salary}` : ''}
${input.customInstructions ? `Instructions: ${input.customInstructions}` : ''}`;

  const result = await callAI({
    systemPrompt: EMAIL_SYSTEM_PROMPT,
    userPrompt: prompt,
    jsonMode: true,
    temperature: 0.7,
    maxTokens: 1000,
    organizationId: input.organizationId,
  });

  if (!result?.content) return null;

  try {
    return JSON.parse(result.content);
  } catch {
    console.error('[AI] Failed to parse email JSON response');
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Candidate Screening
// ─────────────────────────────────────────────────────────────────────────────

export interface ScreeningResult {
  verdict: 'strong_match' | 'potential_match' | 'weak_match';
  score: number;
  summary: string;
  matchingSkills: string[];
  missingSkills: string[];
  experienceMatch: string;
  recommendation: string;
}

const SCREENING_SYSTEM_PROMPT = `You are an expert recruiter screening a candidate against a job.
Analyze the candidate's profile and the job requirements, then provide an honest assessment.
Return JSON:
{
  "verdict": "strong_match" | "potential_match" | "weak_match",
  "score": 0-100,
  "summary": "2-3 sentence overall assessment",
  "matchingSkills": ["skill1", ...],
  "missingSkills": ["skill1", ...],
  "experienceMatch": "one sentence about experience fit",
  "recommendation": "one sentence recommendation for the hiring team"
}
Be objective. Do not discriminate based on name, gender, or background.`;

export async function screenCandidateWithAI(
  candidate: {
    name: string;
    skills: string[];
    experience: number | null;
    currentTitle: string | null;
    resumeText?: string | null;
  },
  job: {
    title: string;
    description: string | null;
    requirements: string | null;
    skills: string[];
  },
  organizationId?: string | null,
): Promise<ScreeningResult | null> {
  const prompt = `CANDIDATE:
Name: ${candidate.name}
Current Title: ${candidate.currentTitle || 'N/A'}
Experience: ${candidate.experience ?? 'N/A'} years
Skills: ${candidate.skills.join(', ') || 'None listed'}
${candidate.resumeText ? `Resume Summary: ${candidate.resumeText.slice(0, 1000)}` : ''}

JOB:
Title: ${job.title}
Description: ${(job.description || '').slice(0, 500)}
Requirements: ${(job.requirements || '').slice(0, 500)}
Required Skills: ${job.skills.join(', ') || 'None specified'}`;

  const result = await callAI({
    systemPrompt: SCREENING_SYSTEM_PROMPT,
    userPrompt: prompt,
    jsonMode: true,
    temperature: 0.2,
    maxTokens: 1000,
    organizationId,
  });

  if (!result?.content) return null;

  try {
    return JSON.parse(result.content);
  } catch {
    console.error('[AI] Failed to parse screening JSON response');
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Interview transcript summary
// ─────────────────────────────────────────────────────────────────────────────

export interface InterviewAiSummary {
  feedbackSummary: string;
  overallScore: number | null;
  recommendation: string;
  keyMoments: { label: string; startMs?: number; note?: string }[];
  scorecardSuggestions: { name: string; suggestedScore: number; rationale: string }[];
}

const INTERVIEW_SUMMARY_PROMPT = `You are an interview note assistant. Summarize the transcript for a hiring team.
Return JSON:
{
  "feedbackSummary": "3-6 sentence balanced summary",
  "overallScore": number 1-5 or null,
  "recommendation": "strong_hire|hire|leaning_hire|neutral|leaning_no|no_hire",
  "keyMoments": [{"label":"","startMs":0,"note":""}],
  "scorecardSuggestions": [{"name":"Communication","suggestedScore":1-5,"rationale":""}]
}
Do not invent facts not supported by the transcript. Stay bias-aware: ignore name/gender/school prestige.`;

export async function summarizeInterviewTranscript(
  transcript: string,
  context?: {
    jobTitle?: string;
    candidateName?: string;
    criteria?: string[];
    organizationId?: string | null;
  },
): Promise<InterviewAiSummary | null> {
  const criteria = context?.criteria?.length
    ? context.criteria.join(', ')
    : 'Communication, Technical depth, Problem solving, Culture add, Ownership';

  const result = await callAI({
    systemPrompt: INTERVIEW_SUMMARY_PROMPT,
    userPrompt: `Job: ${context?.jobTitle || 'N/A'}
Candidate: ${context?.candidateName || 'Candidate'}
Scorecard criteria to consider: ${criteria}

TRANSCRIPT:
${transcript.slice(0, 12000)}`,
    jsonMode: true,
    temperature: 0.2,
    maxTokens: 1500,
    organizationId: context?.organizationId,
  });

  if (!result?.content) {
    const words = transcript.trim().split(/\s+/).length;
    return {
      feedbackSummary: `Interview transcript captured (${words} words). AI is not configured — review the transcript manually and fill the scorecard.`,
      overallScore: null,
      recommendation: 'neutral',
      keyMoments: [],
      scorecardSuggestions: [],
    };
  }

  try {
    const parsed = JSON.parse(result.content);
    return {
      feedbackSummary: parsed.feedbackSummary || '',
      overallScore: typeof parsed.overallScore === 'number' ? parsed.overallScore : null,
      recommendation: parsed.recommendation || 'neutral',
      keyMoments: Array.isArray(parsed.keyMoments) ? parsed.keyMoments : [],
      scorecardSuggestions: Array.isArray(parsed.scorecardSuggestions)
        ? parsed.scorecardSuggestions
        : [],
    };
  } catch {
    return null;
  }
}
