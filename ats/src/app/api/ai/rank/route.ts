import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withPermission } from '@/lib/with-permission';
import { isAIEnabledForOrg, rankCandidatesWithAI } from '@/lib/ai';
import { hasFeature } from '@/lib/plan-limits';
import { getPlanContext } from '@/lib/with-plan';
import { requireMeterQuota, recordMeteredSuccess } from '@/lib/meter-gate';
import { assertModuleEnabled } from '@/lib/tenant-modules';

// POST /api/ai/rank — Rank candidates against a job using AI
// Falls back to simple skill-matching score if AI is not configured
export const POST = withPermission('USE_SMART_SEARCH', async (request: NextRequest, _ctx, session) => {
  try {
    // Plan feature gate: AI ranking requires AI-enabled plan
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

    const body = await request.json();
    const { jobId, candidateIds, scope } = body as {
      jobId?: string;
      candidateIds?: string[];
      /** applicants = only applied to job; pool = whole talent pool vs job */
      scope?: 'applicants' | 'pool';
    };

    if (!jobId) {
      return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
    }

    const orgFilter = { companyId: session.organizationId! };

    // Fetch job
    const job = await prisma.job.findUnique({
      where: { id: jobId, ...orgFilter },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Extract skill-like keywords from job requirements text
    const extractSkillsFromText = (text: string | null): string[] => {
      if (!text) return [];
      const words = text.split(/[,;\n•\-]+/).map(w => w.trim()).filter(w => w.length > 1 && w.length < 40);
      return words;
    };
    const jobSkillsList = extractSkillsFromText(job.requirements);

    // Fetch candidates — IDs, job applicants, or full talent pool
    const candidateOrgFilter = session.organizationId ? { organizationId: session.organizationId, deletedAt: null } : { deletedAt: null };
    const poolScope = scope === 'pool';
    const candidates = await prisma.candidate.findMany({
      where: candidateIds?.length
        ? { id: { in: candidateIds }, ...candidateOrgFilter }
        : poolScope
          ? { ...candidateOrgFilter }
          : { applications: { some: { jobId } }, ...candidateOrgFilter },
      take: poolScope ? 80 : 50,
      orderBy: { updatedAt: 'desc' },
    });

    if (candidates.length === 0) {
      return NextResponse.json({ rankings: [], method: 'none', message: 'No candidates found' });
    }

    // ── AI Ranking ──────────────────────────────────────────────────────────
    if (await isAIEnabledForOrg(session.organizationId)) {
      const aiRankings = await rankCandidatesWithAI(
        candidates.map(c => ({
          id: c.id,
          name: c.name,
          skills: (c.skills as unknown as string[]) ?? [],
          experience: c.experience,
          currentTitle: c.currentTitle,
          summary: c.resumeText,
        })),
        {
          title: job.title,
          department: job.department,
          description: job.description,
          requirements: job.requirements,
          skills: jobSkillsList,
        },
        session.organizationId,
      );

      if (aiRankings) {
        await recordMeteredSuccess(session.organizationId, 'ai_calls');
        return NextResponse.json({
          rankings: aiRankings.sort((a, b) => b.score - a.score),
          method: 'ai',
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          job: { id: job.id, title: job.title, department: job.department },
          scope: poolScope ? 'pool' : 'applicants',
          counted: candidates.length,
        });
      }
    }

    // ── Fallback: Simple skill-matching score ───────────────────────────────
    const jobSkillsLower = jobSkillsList.map(s => s.toLowerCase());
    const rankings = candidates.map(c => {
      const candidateSkills = ((c.skills as unknown as string[]) ?? []).map((s: string) => s.toLowerCase());
      const matchingSkills = candidateSkills.filter((s: string) => jobSkillsLower.some(js => s.includes(js) || js.includes(s)));
      const skillScore = jobSkillsLower.length > 0 ? Math.round((matchingSkills.length / jobSkillsLower.length) * 70) : 0;
      const expScore = c.experience ? Math.min(30, c.experience * 3) : 0;
      const score = Math.min(100, skillScore + expScore);

      return {
        candidateId: c.id,
        score,
        reasoning: `Matched ${matchingSkills.length}/${jobSkillsLower.length} required skills, ${c.experience ?? 0} years experience.`,
        strengths: matchingSkills.slice(0, 3),
        gaps: jobSkillsLower.filter((s: string) => !candidateSkills.some(cs => cs.includes(s) || s.includes(cs))).slice(0, 3),
      };
    });

    await recordMeteredSuccess(session.organizationId, 'ai_calls');
    return NextResponse.json({
      rankings: rankings.sort((a, b) => b.score - a.score),
      method: 'rule-based',
      job: { id: job.id, title: job.title, department: job.department },
      scope: poolScope ? 'pool' : 'applicants',
      counted: candidates.length,
    });
  } catch (error) {
    console.error('[AI Rank] Error:', error);
    return NextResponse.json({ error: 'Failed to rank candidates' }, { status: 500 });
  }
});
