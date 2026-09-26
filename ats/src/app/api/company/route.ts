import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withOrg, withOrgPermission } from '@/lib/with-permission';
import { getPlanContext } from '@/lib/with-plan';
import { hasFeature } from '@/lib/plan-limits';

function normalizeWebsite(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) return `https://${s}`;
  try {
    // eslint-disable-next-line no-new
    new URL(s);
    return s;
  } catch {
    return undefined; // signal invalid
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80) || 'workspace';
}

// GET /api/company — tenant-scoped company profile
export const GET = withOrg(async (_req, _ctx, session) => {
  try {
    const company = await prisma.company.findUnique({
      where: { id: session.organizationId! },
      include: {
        benefits: { orderBy: { sortOrder: 'asc' } },
        teamMembers: { orderBy: { sortOrder: 'asc' } },
        socialLinks: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    return NextResponse.json(company);
  } catch (error) {
    console.error('Error fetching company:', error);
    return NextResponse.json({ error: 'Failed to fetch company' }, { status: 500 });
  }
});

// POST /api/company — update this tenant's company profile (create only if missing for org)
export const POST = withOrgPermission('MANAGE_COMPANY', async (request: NextRequest, _ctx, session) => {
  try {
    const data = await request.json();
    const orgId = session.organizationId!;

    const { plan } = await getPlanContext(orgId);
    if (!hasFeature(plan, 'whiteLabel')) {
      // Basic branding (logo/colors) stays available; Enterprise-only fields are stripped.
      delete data.customCss;
      delete data.customDomain;
    }

    const websiteNorm = normalizeWebsite(data.website);
    if (data.website !== undefined && websiteNorm === undefined) {
      return NextResponse.json({ error: 'Invalid website URL' }, { status: 400 });
    }

    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 });
    }

    const slugRaw = typeof data.slug === 'string' ? data.slug.trim() : '';
    const slug = slugRaw || slugify(name);

    const {
      description,
      logoUrl,
      faviconUrl,
      primaryColor,
      secondaryColor,
      accentColor,
      fontFamily,
      customCss,
      metaTitle,
      metaDescription,
      ogImageUrl,
      twitterHandle,
      linkedinUrl,
      heroTitle,
      heroSubtitle,
      heroBackground,
      showBenefits,
      showTeamPhotos,
      customDomain,
      enableLinkedInShare,
      enableTwitterShare,
      enableFacebookShare,
      enableEmailShare,
      isPublished,
      benefits,
      teamMembers,
      socialLinks,
    } = data;

    const companyData: Record<string, unknown> = {
      name,
      slug,
      description,
      website: websiteNorm === undefined ? undefined : websiteNorm,
      logoUrl,
      faviconUrl,
      primaryColor,
      secondaryColor,
      accentColor,
      fontFamily,
      customCss,
      metaTitle,
      metaDescription,
      ogImageUrl,
      twitterHandle,
      linkedinUrl,
      heroTitle,
      heroSubtitle,
      heroBackground,
      showBenefits,
      showTeamPhotos,
      customDomain,
      enableLinkedInShare,
      enableTwitterShare,
      enableFacebookShare,
      enableEmailShare,
      isPublished,
    };

    // Strip undefined so Prisma doesn't overwrite with null unintentionally
    for (const key of Object.keys(companyData)) {
      if (companyData[key] === undefined) delete companyData[key];
    }

    const existing = await prisma.company.findUnique({ where: { id: orgId } });

    let company;
    if (existing) {
      // Slug uniqueness across tenants
      if (slug && slug !== existing.slug) {
        const clash = await prisma.company.findFirst({
          where: { slug, NOT: { id: orgId } },
          select: { id: true },
        });
        if (clash) {
          return NextResponse.json({ error: 'That workspace URL slug is already taken' }, { status: 409 });
        }
      }

      company = await prisma.company.update({
        where: { id: orgId },
        data: companyData,
      });

      if (benefits) {
        await prisma.companyBenefit.deleteMany({ where: { companyId: orgId } });
        if (benefits.length > 0) {
          await prisma.companyBenefit.createMany({
            data: benefits.map((b: { title?: string; description?: string; icon?: string }, i: number) => ({
              title: b.title || '',
              description: b.description || '',
              icon: b.icon || '',
              companyId: orgId,
              sortOrder: i,
            })),
          });
        }
      }

      if (teamMembers) {
        await prisma.teamMember.deleteMany({ where: { companyId: orgId } });
        if (teamMembers.length > 0) {
          await prisma.teamMember.createMany({
            data: teamMembers.map((m: { name?: string; role?: string; bio?: string; photoUrl?: string }, i: number) => ({
              name: m.name || '',
              role: m.role || '',
              bio: m.bio || '',
              photoUrl: m.photoUrl || '',
              companyId: orgId,
              sortOrder: i,
            })),
          });
        }
      }

      if (socialLinks) {
        await prisma.companySocialLink.deleteMany({ where: { companyId: orgId } });
        if (socialLinks.length > 0) {
          await prisma.companySocialLink.createMany({
            data: socialLinks.map((l: { platform?: string; url?: string }, i: number) => ({
              platform: l.platform || '',
              url: l.url || '',
              companyId: orgId,
              sortOrder: i,
            })),
          });
        }
      }
    } else {
      // Rare: org id exists on session but company row missing — create with that id
      company = await prisma.company.create({
        data: {
          id: orgId,
          ...companyData,
          name,
          slug,
          benefits: benefits?.length > 0 ? {
            createMany: {
              data: benefits.map((b: { title?: string; description?: string; icon?: string }, i: number) => ({
                title: b.title || '', description: b.description || '', icon: b.icon || '', sortOrder: i,
              })),
            },
          } : undefined,
          teamMembers: teamMembers?.length > 0 ? {
            createMany: {
              data: teamMembers.map((m: { name?: string; role?: string; bio?: string; photoUrl?: string }, i: number) => ({
                name: m.name || '', role: m.role || '', bio: m.bio || '', photoUrl: m.photoUrl || '', sortOrder: i,
              })),
            },
          } : undefined,
          socialLinks: socialLinks?.length > 0 ? {
            createMany: {
              data: socialLinks.map((l: { platform?: string; url?: string }, i: number) => ({
                platform: l.platform || '', url: l.url || '', sortOrder: i,
              })),
            },
          } : undefined,
        } as Parameters<typeof prisma.company.create>[0]['data'],
      });
    }

    return NextResponse.json(company);
  } catch (error) {
    console.error('Error saving company:', error);
    return NextResponse.json({ error: 'Failed to save company' }, { status: 500 });
  }
});

// PATCH /api/company — partial update for this tenant only
export const PATCH = withOrgPermission('MANAGE_COMPANY', async (request: NextRequest, _ctx, session) => {
  try {
    const data = await request.json();
    const orgId = session.organizationId!;
    const existing = await prisma.company.findUnique({ where: { id: orgId } });

    if (!existing) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const { plan } = await getPlanContext(orgId);
    if (!hasFeature(plan, 'whiteLabel')) {
      delete data.customCss;
      delete data.customDomain;
    }

    const allowed: Record<string, unknown> = {};
    const scalarKeys = [
      'name', 'slug', 'description', 'logoUrl', 'faviconUrl',
      'primaryColor', 'secondaryColor', 'accentColor', 'fontFamily', 'customCss',
      'metaTitle', 'metaDescription', 'ogImageUrl', 'twitterHandle', 'linkedinUrl',
      'heroTitle', 'heroSubtitle', 'heroBackground', 'showBenefits', 'showTeamPhotos',
      'customDomain', 'enableLinkedInShare', 'enableTwitterShare', 'enableFacebookShare',
      'enableEmailShare', 'isPublished',
    ] as const;
    for (const k of scalarKeys) {
      if (data[k] !== undefined) allowed[k] = data[k];
    }

    if (data.website !== undefined) {
      const websiteNorm = normalizeWebsite(data.website);
      if (websiteNorm === undefined) {
        return NextResponse.json({ error: 'Invalid website URL' }, { status: 400 });
      }
      allowed.website = websiteNorm;
    }

    if (typeof allowed.slug === 'string' && allowed.slug !== existing.slug) {
      const clash = await prisma.company.findFirst({
        where: { slug: allowed.slug as string, NOT: { id: orgId } },
        select: { id: true },
      });
      if (clash) {
        return NextResponse.json({ error: 'That workspace URL slug is already taken' }, { status: 409 });
      }
    }

    if (data.careersFaq !== undefined) {
      if (data.careersFaq === null) {
        allowed.careersFaq = null;
      } else if (Array.isArray(data.careersFaq)) {
        allowed.careersFaq = data.careersFaq
          .map((item: { q?: string; a?: string; keywords?: string[] }) => ({
            q: typeof item?.q === 'string' ? item.q.slice(0, 500) : '',
            a: typeof item?.a === 'string' ? item.a.slice(0, 4000) : '',
            keywords: Array.isArray(item?.keywords)
              ? item.keywords.filter((k: unknown) => typeof k === 'string').slice(0, 20)
              : [],
          }))
          .filter((i: { q: string; a: string }) => i.q && i.a)
          .slice(0, 50);
      } else {
        return NextResponse.json({ error: 'careersFaq must be an array' }, { status: 400 });
      }
    }

    const company = await prisma.company.update({
      where: { id: orgId },
      data: allowed,
    });

    return NextResponse.json(company);
  } catch (error) {
    console.error('Error updating company:', error);
    return NextResponse.json({ error: 'Failed to update company' }, { status: 500 });
  }
});
