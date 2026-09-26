import type { Metadata } from 'next';
import { getJobs } from '@/lib/careers';
import CareersClient from './CareersClient';
import { resolveCareersCompany, sanitizeTenantCss } from '@/lib/careers-company';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const company = await resolveCareersCompany();
  const title = company?.name ? `${company.name} — Open Positions` : 'Open Positions | Join Our Team';
  const desc = company?.description ?? 'Explore exciting career opportunities. Join our team and help us build the future.';
  return {
    title,
    description: desc,
    openGraph: { title, description: desc, type: 'website' },
  };
}

export default async function CareersPage({
  searchParams,
}: {
  searchParams?: Promise<{ company?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const company = await resolveCareersCompany({ slug: sp.company });
  const initialData = await getJobs({ companySlug: company?.slug ?? undefined });

  const transformedJobs = initialData.jobs.map((job) => ({
    ...job,
    postedAt: job.postedAt.toISOString(),
  }));

  const safeCss = sanitizeTenantCss(company?.customCss);

  return (
    <>
      {safeCss ? (
        <style
          id="tenant-careers-css"
          dangerouslySetInnerHTML={{ __html: safeCss }}
        />
      ) : null}
      <CareersClient
        initialJobs={transformedJobs}
        initialFilters={initialData.filters}
        companySlug={company?.slug ?? undefined}
        company={company}
      />
    </>
  );
}
