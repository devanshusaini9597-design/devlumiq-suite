import { prisma } from '@/lib/prisma';

const DEFAULT_RETENTION_DAYS = 30;

/** Hard-purge soft-deleted candidates/jobs older than retention window. */
export async function purgeExpiredSoftDeletes(days = DEFAULT_RETENTION_DAYS): Promise<{
  candidates: number;
  jobs: number;
}> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const staleCandidates = await prisma.candidate.findMany({
    where: { deletedAt: { lte: cutoff } },
    select: { id: true },
    take: 200,
  });
  for (const c of staleCandidates) {
    await prisma.application.deleteMany({ where: { candidateId: c.id } });
    await prisma.candidate.delete({ where: { id: c.id } }).catch(() => {});
  }
  const staleJobs = await prisma.job.findMany({
    where: { deletedAt: { lte: cutoff } },
    select: { id: true },
    take: 200,
  });
  for (const j of staleJobs) {
    await prisma.application.deleteMany({ where: { jobId: j.id } });
    await prisma.job.delete({ where: { id: j.id } }).catch(() => {});
  }
  return { candidates: staleCandidates.length, jobs: staleJobs.length };
}
