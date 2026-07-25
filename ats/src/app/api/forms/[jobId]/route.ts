import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { withOrgPermission } from '@/lib/with-permission';
import { assertJobInOrg } from '@/lib/tenant-guards';
import type { SessionUser } from '@/lib/auth';

const PUBLIC_JOB_STATUSES = new Set(['Active', 'active', 'open', 'published']);

function isPublicJob(status: string | null | undefined): boolean {
  return !!status && PUBLIC_JOB_STATUSES.has(status);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  try {
    const { jobId } = await params;

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { id: true, status: true, companyId: true },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (!isPublicJob(job.status)) {
      const session = await getSession();
      if (!session?.organizationId || job.companyId !== session.organizationId) {
        return NextResponse.json({ error: 'Job not found' }, { status: 404 });
      }
    }

    const form = await prisma.jobApplicationForm.findUnique({
      where: { jobId },
      include: {
        fields: {
          include: { options: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    return NextResponse.json(form);
  } catch (error) {
    console.error('Error fetching form:', error);
    return NextResponse.json({ error: 'Failed to fetch form' }, { status: 500 });
  }
}

export const POST = withOrgPermission('EDIT_JOB', async (
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
  session: SessionUser,
) => {
  try {
    const { jobId } = await params;
    const jobCheck = await assertJobInOrg(jobId, session.organizationId);
    if (!jobCheck.ok) return jobCheck.response;

    const { title, description, fields } = await request.json();

    const form = await prisma.jobApplicationForm.upsert({
      where: { jobId },
      create: {
        jobId,
        title: title || 'Application Form',
        description,
        fields: {
          create: fields.map((f: { type: string; label: string; placeholder?: string; helpText?: string; isRequired?: boolean; options?: { label: string; value: string }[] }, index: number) => ({
            type: f.type,
            label: f.label,
            placeholder: f.placeholder,
            helpText: f.helpText,
            isRequired: f.isRequired ?? false,
            sortOrder: index,
            options: f.options ? {
              create: f.options.map((o: { label: string; value: string }, i: number) => ({
                label: o.label,
                value: o.value,
                sortOrder: i,
              })),
            } : undefined,
          })),
        },
      },
      update: {
        title,
        description,
        fields: {
          deleteMany: {},
          create: fields.map((f: { type: string; label: string; placeholder?: string; helpText?: string; isRequired?: boolean; options?: { label: string; value: string }[] }, index: number) => ({
            type: f.type,
            label: f.label,
            placeholder: f.placeholder,
            helpText: f.helpText,
            isRequired: f.isRequired ?? false,
            sortOrder: index,
            options: f.options ? {
              create: f.options.map((o: { label: string; value: string }, i: number) => ({
                label: o.label,
                value: o.value,
                sortOrder: i,
              })),
            } : undefined,
          })),
        },
      },
      include: {
        fields: {
          include: { options: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    return NextResponse.json(form);
  } catch (error) {
    console.error('Error saving form:', error);
    return NextResponse.json({ error: 'Failed to save form' }, { status: 500 });
  }
});
