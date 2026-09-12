import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ciFilter } from '@/lib/db-helpers';
import { stageToDisplay, displayToStage, labelToStageCode } from '@/lib/api-helpers';
import { withPermission } from '@/lib/with-permission';
import {
  isOrgBlindScreeningEnabled,
  maskCandidateForList,
  shouldBlindScreen,
} from '@/lib/blind-screening';

function asSkillList(skills: unknown): string[] {
  if (Array.isArray(skills)) return skills.map((s) => String(s).trim()).filter(Boolean);
  if (typeof skills === 'string') {
    try {
      const parsed = JSON.parse(skills);
      if (Array.isArray(parsed)) return parsed.map((s) => String(s).trim()).filter(Boolean);
    } catch {
      return skills.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

/** Deterministic relevance score from query + filters (enterprise match indicator). */
function computeMatchScore(
  c: {
    name: string;
    email: string;
    currentTitle?: string | null;
    position?: string;
    skills: string[];
    experience: number | null;
    source?: string | null;
    location?: string | null;
  },
  opts: {
    query: string;
    skillNeedles: string[];
    experience?: string | null;
    source?: string | null;
    location?: string | null;
  },
): number {
  const q = opts.query.trim().toLowerCase();
  const skillNeedles = opts.skillNeedles.map((s) => s.toLowerCase()).filter(Boolean);
  const hasCriteria = Boolean(q || skillNeedles.length || opts.experience || opts.source || opts.location);

  let score = hasCriteria ? 35 : 50;
  const name = (c.name || '').toLowerCase();
  const email = (c.email || '').toLowerCase();
  const title = (c.currentTitle || c.position || '').toLowerCase();
  const loc = (c.location || '').toLowerCase();
  const cSkills = c.skills.map((s) => s.toLowerCase());

  if (q) {
    if (name === q) score += 30;
    else if (name.includes(q) || q.split(/\s+/).every((w) => name.includes(w))) score += 22;
    if (email.includes(q)) score += 8;
    if (title.includes(q)) score += 18;
    for (const skill of cSkills) {
      if (skill.includes(q) || q.includes(skill)) {
        score += 6;
        break;
      }
    }
  }

  if (skillNeedles.length > 0) {
    let matched = 0;
    for (const needle of skillNeedles) {
      if (cSkills.some((cs) => cs.includes(needle) || needle.includes(cs))) matched += 1;
    }
    const ratio = matched / skillNeedles.length;
    score += Math.round(ratio * 28);
    if (matched === 0) score -= 15;
  }

  if (opts.experience) {
    const exp = c.experience;
    if (exp != null) {
      if (opts.experience.endsWith('+')) {
        const min = parseInt(opts.experience, 10);
        if (!isNaN(min) && exp >= min) score += 10;
        else if (!isNaN(min)) score -= 8;
      } else {
        const [min, max] = opts.experience.split('-').map(Number);
        if (!isNaN(min) && !isNaN(max) && exp >= min && exp <= max) score += 10;
        else if (!isNaN(min) && !isNaN(max)) score -= 8;
      }
    }
  }

  if (opts.source && c.source) {
    if (c.source.toLowerCase() === opts.source.toLowerCase()) score += 6;
  }

  if (opts.location) {
    const needle = opts.location.toLowerCase();
    if (loc.includes(needle)) score += 8;
  }

  // Profile completeness bump when browsing without criteria
  if (!hasCriteria) {
    if (cSkills.length > 0) score += Math.min(cSkills.length * 2, 12);
    if (c.experience != null) score += 6;
    if (c.currentTitle || c.position) score += 6;
    if (c.location) score += 4;
  }

  return Math.max(1, Math.min(99, Math.round(score)));
}

export const GET = withPermission('VIEW_CANDIDATES', async (req: NextRequest, _ctx, session) => {
  try {
    const blindEnabled = shouldBlindScreen(
      session.role,
      await isOrgBlindScreeningEnabled(session.organizationId),
    );
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const skills = searchParams.get('skills')?.split(',').map((s) => s.trim()).filter(Boolean) || [];
    const experience = searchParams.get('experience');
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) || [];
    const source = searchParams.get('source');
    const stageRaw = searchParams.get('stage');
    const location = searchParams.get('location') || '';
    const minScore = parseInt(searchParams.get('minScore') || '', 10);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '100', 10)));

    const stage =
      stageRaw
        ? displayToStage(stageRaw) || labelToStageCode(stageRaw) || stageRaw.toUpperCase()
        : null;

    const where: Record<string, unknown> = {
      deletedAt: null,
      ...(session.organizationId ? { organizationId: session.organizationId } : {}),
    };

    const andClauses: Record<string, unknown>[] = [];

    if (query) {
      andClauses.push({
        OR: [
          { name: { contains: query, ...ciFilter() } },
          { email: { contains: query, ...ciFilter() } },
          { currentTitle: { contains: query, ...ciFilter() } },
          { location: { contains: query, ...ciFilter() } },
          { currentCompany: { contains: query, ...ciFilter() } },
        ],
      });
    }

    if (experience) {
      if (experience.endsWith('+')) {
        const min = parseInt(experience, 10);
        if (!isNaN(min)) where.experience = { gte: min };
      } else {
        const [min, max] = experience.split('-').map(Number);
        if (!isNaN(min) && !isNaN(max)) {
          where.experience = { gte: min, lte: max };
        } else if (!isNaN(min)) {
          where.experience = { gte: min };
        }
      }
    }

    if (source) {
      where.source = source;
    }

    if (location) {
      andClauses.push({
        OR: [
          { location: { contains: location, ...ciFilter() } },
          { city: { contains: location, ...ciFilter() } },
          { country: { contains: location, ...ciFilter() } },
        ],
      });
    }

    if (stage) {
      where.applications = { some: { stage } };
    }

    if (andClauses.length > 0) {
      where.AND = andClauses;
    }

    let candidates = await prisma.candidate.findMany({
      where,
      include: {
        applications: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
          include: { job: { select: { id: true, title: true, department: true } } },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });

    if (skills.length > 0) {
      candidates = candidates.filter((c) => {
        const cSkills = asSkillList(c.skills).map((s) => s.toLowerCase());
        return skills.some((s) => {
          const needle = s.trim().toLowerCase();
          if (!needle) return false;
          return cSkills.some((cs) => cs.includes(needle) || needle.includes(cs));
        });
      });
    }

    if (tags.length > 0) {
      candidates = candidates.filter((c) => {
        const cTags = asSkillList(c.tags);
        return tags.some((t) => cTags.includes(t));
      });
    }

    const scored = candidates.map((c, i) => {
      const app = c.applications[0];
      const position = app?.job?.title ?? c.currentTitle ?? '';
      const status = app ? stageToDisplay(app.stage) : 'Applied';
      const skillList = asSkillList(c.skills);
      const matchScore = computeMatchScore(
        {
          name: c.name,
          email: c.email,
          currentTitle: c.currentTitle,
          position,
          skills: skillList,
          experience: c.experience ?? null,
          source: c.source,
          location: c.location,
        },
        { query, skillNeedles: skills, experience, source, location },
      );

      return maskCandidateForList(
        {
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone ?? '',
          position,
          source: c.source ?? '',
          status,
          experience: c.experience ?? null,
          skills: skillList,
          location: c.location ?? '',
          currentTitle: c.currentTitle ?? '',
          currentCompany: c.currentCompany ?? '',
          matchScore,
          jobId: app?.job?.id ?? null,
          createdAt: c.createdAt.toISOString(),
          updatedAt: c.updatedAt.toISOString(),
        },
        i,
        blindEnabled,
      );
    });

    const filtered =
      !isNaN(minScore) && minScore > 0
        ? scored.filter((c: { matchScore?: number }) => (c.matchScore ?? 0) >= minScore)
        : scored;

    filtered.sort(
      (a: { matchScore?: number }, b: { matchScore?: number }) =>
        (b.matchScore ?? 0) - (a.matchScore ?? 0),
    );

    return NextResponse.json({
      candidates: filtered,
      total: filtered.length,
      filters: { skills, experience, tags, source, stage, location, minScore: isNaN(minScore) ? null : minScore },
      blindScreening: blindEnabled,
    });
  } catch (e) {
    console.error('GET /api/candidates/search', e);
    return NextResponse.json({ candidates: [], total: 0 }, { status: 500 });
  }
});
