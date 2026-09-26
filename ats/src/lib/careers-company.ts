import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';

export type CareersCompanyPayload = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  heroTitle: string;
  heroSubtitle?: string;
  heroBackground?: string;
  primaryColor: string;
  secondaryColor: string;
  description?: string;
  website?: string;
  showBenefits: boolean;
  showTeamPhotos: boolean;
  customCss?: string;
  customDomain?: string;
  benefits: { icon: string; title: string; description: string }[];
  teamMembers: { name: string; role: string; photoUrl?: string; bio?: string }[];
  socialLinks: { platform: string; url: string }[];
};

function normalizeHost(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.split(':')[0].trim().toLowerCase().replace(/^www\./, '');
}

function mapCompany(company: {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  heroTitle: string;
  heroSubtitle: string | null;
  heroBackground: string | null;
  primaryColor: string;
  secondaryColor: string;
  description: string | null;
  website: string | null;
  showBenefits: boolean;
  showTeamPhotos: boolean;
  customCss: string | null;
  customDomain: string | null;
  benefits: { icon: string; title: string; description: string }[];
  teamMembers: { name: string; role: string; photoUrl: string | null; bio: string | null }[];
  socialLinks: { platform: string; url: string }[];
}): CareersCompanyPayload {
  return {
    id: company.id,
    name: company.name,
    slug: company.slug,
    logoUrl: company.logoUrl ?? undefined,
    heroTitle: company.heroTitle,
    heroSubtitle: company.heroSubtitle ?? undefined,
    heroBackground: company.heroBackground ?? undefined,
    primaryColor: company.primaryColor,
    secondaryColor: company.secondaryColor,
    description: company.description ?? undefined,
    website: company.website ?? undefined,
    showBenefits: company.showBenefits,
    showTeamPhotos: company.showTeamPhotos,
    customCss: company.customCss ?? undefined,
    customDomain: company.customDomain ?? undefined,
    benefits: company.benefits.map((b) => ({
      icon: b.icon,
      title: b.title,
      description: b.description,
    })),
    teamMembers: company.teamMembers.map((m) => ({
      name: m.name,
      role: m.role,
      photoUrl: m.photoUrl ?? undefined,
      bio: m.bio ?? undefined,
    })),
    socialLinks: company.socialLinks.map((s) => ({ platform: s.platform, url: s.url })),
  };
}

/**
 * Resolve careers company by custom domain host, ?company=slug, or first published.
 */
export async function resolveCareersCompany(opts?: {
  slug?: string | null;
}): Promise<CareersCompanyPayload | null> {
  const h = await headers();
  const host = normalizeHost(h.get('x-forwarded-host') || h.get('host'));
  const slug = opts?.slug?.trim() || null;

  const include = {
    benefits: { orderBy: { sortOrder: 'asc' as const } },
    teamMembers: { orderBy: { sortOrder: 'asc' as const } },
    socialLinks: { orderBy: { sortOrder: 'asc' as const } },
  };

  try {
    if (host) {
      const byDomain = await prisma.company.findFirst({
        where: {
          OR: [{ customDomain: host }, { customDomain: `www.${host}` }],
        },
        include,
      });
      if (byDomain) return mapCompany(byDomain);
    }
    if (slug) {
      const bySlug = await prisma.company.findFirst({ where: { slug }, include });
      if (bySlug) return mapCompany(bySlug);
    }
    const published = await prisma.company.findFirst({
      where: { isPublished: true },
      include,
      orderBy: { updatedAt: 'desc' },
    });
    if (published) return mapCompany(published);
    const any = await prisma.company.findFirst({ include, orderBy: { updatedAt: 'desc' } });
    return any ? mapCompany(any) : null;
  } catch {
    return null;
  }
}

/** Strip dangerous CSS constructs before injecting tenant customCss. */
export function sanitizeTenantCss(raw: string | null | undefined): string {
  if (!raw) return '';
  let css = String(raw).slice(0, 50_000);
  css = css.replace(/<\/style/gi, '');
  css = css.replace(/<script/gi, '');
  css = css.replace(/@import\b[^;]*;?/gi, '');
  css = css.replace(/expression\s*\(/gi, '');
  css = css.replace(/javascript\s*:/gi, '');
  css = css.replace(/-moz-binding\s*:/gi, '');
  css = css.replace(/behavior\s*:/gi, '');
  return css.trim();
}
