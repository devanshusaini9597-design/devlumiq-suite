import { prisma } from '@/lib/blog-db';
import {
  DEFAULT_LANDING_CMS,
  LANDING_CMS_KEY,
  sanitizeLandingCms,
  type LandingCmsContent,
} from '@/lib/landing-cms-model';

export {
  DEFAULT_LANDING_CMS,
  LANDING_CMS_KEY,
  sanitizeLandingCms,
  cmsLocale,
} from '@/lib/landing-cms-model';
export type {
  LandingCmsContent,
  CmsLocaleCopy,
  CmsService,
  CmsStep,
  CmsFaq,
  CmsStat,
  CmsTestimonial,
} from '@/lib/landing-cms-model';

export async function getLandingCms(): Promise<LandingCmsContent> {
  try {
    const row = await prisma.platformSiteConfig.findUnique({ where: { key: LANDING_CMS_KEY } });
    if (row?.value) return sanitizeLandingCms(JSON.parse(row.value));
  } catch {
    /* missing table or parse error */
  }
  return { ...DEFAULT_LANDING_CMS };
}

export async function saveLandingCms(raw: unknown, updatedBy?: string): Promise<LandingCmsContent> {
  const content = sanitizeLandingCms(raw);
  await prisma.platformSiteConfig.upsert({
    where: { key: LANDING_CMS_KEY },
    create: { key: LANDING_CMS_KEY, value: JSON.stringify(content), updatedBy: updatedBy || null },
    update: { value: JSON.stringify(content), updatedBy: updatedBy || null },
  });
  return content;
}
