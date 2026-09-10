import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withPermission } from '@/lib/with-permission';
import { isAIEnabledForOrg, screenCandidateWithAI } from '@/lib/ai';
import { hasFeature } from '@/lib/plan-limits';
import { getPlanContext } from '@/lib/with-plan';
import { requireMeterQuota, recordMeteredSuccess } from '@/lib/meter-gate';
import { assertModuleEnabled } from '@/lib/tenant-modules';

// POST /api/ai/screen — Screen a candidate against a job using AI
// Falls back to simple skill-matching if AI is not configured
export const POST = withPermission('VIEW_CANDIDATES', async (request: NextRequest, _ctx, session) => {
  try {
    if (session.organizationId) {
      const { plan } = await getPlanContext(session.organizationId);
      if (!hasFeature(plan, 'ai')) {
        return NextResponse.json({ error: 'AI features require a STARTER or higher plan.', code: 'PLAN_UPGRADE_REQUIRED' }, { status: 403 });
      }
      const moduleGate = await assertModuleEnabled(session.organizationId, 'PREMIUM_AI');
      if (moduleGate) return moduleGate;
      const quotaError = await requireMeterQuota(session.organizationId, 'ai_calls');
      if (quotaError) return quotaError;
    }

    const { candidateId, jobId } = await request.json();

    if (!candidateId || !jobId) {
      return NextResponse.json({ error: 'candidateId and jobId are required' }, { status: 400 });
    }

    const candidateOrgFilter = session.organizationId ? { organizationId: session.organizationId } : {};
    const jobOrgFilter = session.organizationId ? { companyId: session.organizationId } : {};

    const [candidate, job] = await Promise.all([
      prisma.candidate.findUnique({ where: { id: candidateId, ...candidateOrgFilter } }),
      prisma.job.findUnique({ where: { id: jobId, ...jobOrgFilter } }),
    ]);

    if (!candidate) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const extractSkillsFromText = (text: string | null): string[] => {
      if (!text) return [];
      return text.split(/[,;\n•\-]+/).map(w => w.trim()).filter(w => w.length > 1 && w.length < 40);
    };
    const jobSkillsList = extractSkillsFromText(job.requirements);

    if (await isAIEnabledForOrg(session.organizationId)) {
      const aiResult = await screenCandidateWithAI(
        {
          name: candidate.name,
          skills: (candidate.skills as unknown as string[]) ?? [],
          experience: candidate.experience,
          currentTitle: candidate.currentTitle,
          resumeText: candidate.resumeText,
        },
        {
          title: job.title,
          description: job.description,
          requirements: job.requirements,
          skills: jobSkillsList,
        },
        session.organizationId,
      );

      if (aiResult) {
        await recordMeteredSuccess(session.organizationId, 'ai_calls');
        return NextResponse.json({
          ...aiResult,
          candidateId,
          jobId,
          method: 'ai',
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        });
      }
    }

    const jobSkillsLower = jobSkillsList.map(s => s.toLowerCase());
    const candidateSkills = ((candidate.skills as unknown as string[]) ?? []).map((s: string) => s.toLowerCase());
    const matchingSkills = candidateSkills.filter((s: string) => jobSkillsLower.some(js => s.includes(js) || js.includes(s)));
    const missingSkills = jobSkillsLower.filter((s: string) => !candidateSkills.includes(s));
    const skillScore = jobSkillsLower.length > 0 ? Math.round((matchingSkills.length / jobSkillsLower.length) * 70) : 30;
    const expScore = candidate.experience ? Math.min(30, candidate.experience * 3) : 0;
    const score = Math.min(100, skillScore + expScore);

    let verdict: 'strong_match' | 'potential_match' | 'weak_match' = 'weak_match';
    if (score >= 70) verdict = 'strong_match';
    else if (score >= 40) verdict = 'potential_match';

    await recordMeteredSuccess(session.organizationId, 'ai_calls');
    return NextResponse.json({
      verdict,
      score,
      summary: `Candidate matches ${matchingSkills.length} of ${jobSkillsLower.length} required skills with ${candidate.experience ?? 0} years of experience.`,
      matchingSkills,
      missingSkills,
      experienceMatch: candidate.experience
        ? `${candidate.experience} years of experience as ${candidate.currentTitle || 'a professional'}.`
        : 'Experience information not available.',
      recommendation: verdict === 'strong_match'
        ? 'Strong fit. Recommend proceeding to interview.'
        : verdict === 'potential_match'
          ? 'Partial fit. Consider for phone screen to assess missing areas.'
          : 'Limited match. May not meet core requirements.',
      candidateId,
      jobId,
      method: 'rule-based',
    });
  } catch (error) {
    console.error('[AI Screen] Error:', error);
    return NextResponse.json({ error: 'Failed to screen candidate' }, { status: 500 });
  }
});
