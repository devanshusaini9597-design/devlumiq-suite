/**
 * POST /api/hrms/seed-demo
 * Header: x-seed-secret: <SEED_SECRET>
 *
 * One-shot endpoint that guarantees all 7 demo employees have:
 *  - documents (5 per user)
 *  - training enrollments (up to 5 per user with varied statuses)
 *  - one ACTIVE asset assignment
 *
 * Safe to re-run — skips records that already exist.
 *
 * SECURITY:
 *  - Disabled by default (404) unless SEED_SECRET env var is explicitly set.
 *  - Hard-disabled in production regardless of SEED_SECRET, unless
 *    ALLOW_PROD_SEED=true is also explicitly set (for staging-as-prod cases).
 *  - Requires a valid SUPER_ADMIN session in addition to the secret.
 *  - Leave SEED_SECRET unset in production deployments.
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { DEMO_USERS_BY_ROLE } from '@/lib/demo-users';
import { timingSafeEqual } from 'crypto';

const SEED_SECRET = process.env.SEED_SECRET ?? '';

const DEMO_EMAILS = Object.values(DEMO_USERS_BY_ROLE).map((u) => u.email);

const DOC_POOL = [
  { category: 'CONTRACT',    name: 'Employment Contract.pdf',        confidential: true,  expDays: null },
  { category: 'ID',          name: 'Aadhaar.pdf',                    confidential: true,  expDays: null },
  { category: 'ID',          name: 'PAN.pdf',                        confidential: true,  expDays: null },
  { category: 'CERTIFICATE', name: 'AWS SAA-C03.pdf',                confidential: false, expDays: 730 },
  { category: 'CERTIFICATE', name: 'POSH Training Certificate.pdf',  confidential: false, expDays: 365 },
  { category: 'PAYSLIP',     name: 'Payslip Mar 2025.pdf',           confidential: true,  expDays: null },
  { category: 'TAX',         name: 'Form 16 FY 2024-25.pdf',         confidential: true,  expDays: null },
  { category: 'HR_POLICY',   name: 'Employee Handbook 2025.pdf',     confidential: false, expDays: null },
];

const TRAINING_STATUSES = ['COMPLETED', 'IN_PROGRESS', 'ENROLLED', 'COMPLETED', 'DROPPED'] as const;

function rnd(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function subDays(d: Date, days: number) {
  const r = new Date(d); r.setDate(r.getDate() - days); return r;
}
function addDays(d: Date, days: number) {
  const r = new Date(d); r.setDate(r.getDate() + days); return r;
}

export async function GET() {
  return NextResponse.json({ error: 'Use POST with x-seed-secret header' }, { status: 405 });
}

export async function POST(request: Request) {
  if (!SEED_SECRET) return NextResponse.json({ error: 'Seed endpoint disabled' }, { status: 404 });
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    return NextResponse.json({ error: 'Seed endpoint disabled' }, { status: 404 });
  }
  const provided = (request.headers.get('x-seed-secret') || '').trim();
  try {
    const a = Buffer.from(provided);
    const b = Buffer.from(SEED_SECRET);
    if (!provided || a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const auth = await requireAuth(request, ['SUPER_ADMIN']);
  if (!auth) {
    return NextResponse.json({ error: 'SUPER_ADMIN session required' }, { status: 403 });
  }

  const results: Record<string, { docs: number; enrollments: number; assets: number }> = {};

  try {
    const demoEmployees = await prisma.employee.findMany({
      where: { email: { in: DEMO_EMAILS } },
    });

    if (demoEmployees.length === 0) {
      return NextResponse.json({ error: 'No demo employees found — run main seed first' }, { status: 404 });
    }

    const uploader = demoEmployees.find(e => e.email === DEMO_USERS_BY_ROLE.HR_ADMIN.email) ?? demoEmployees[0];
    const trainingPrograms = await prisma.trainingProgram.findMany({ take: 10 });

    for (const emp of demoEmployees) {
      let docsCreated = 0;
      let enrollmentsCreated = 0;
      let assetsCreated = 0;

      // ── Documents ──────────────────────────────────────────────────────
      const existingDocs = await prisma.document.count({ where: { employeeId: emp.id } });
      if (existingDocs < 3) {
        for (const doc of DOC_POOL) {
          const exists = await prisma.document.findFirst({
            where: { employeeId: emp.id, name: doc.name },
          });
          if (!exists) {
            const uploaded = subDays(new Date(), rnd(10, 300));
            await prisma.document.create({
              data: {
                employeeId: emp.id,
                companyId: emp.companyId,
                name: doc.name,
                fileUrl: `/uploads/demo/${emp.id}/${doc.name.replace(/\s+/g, '-').toLowerCase()}`,
                fileType: 'application/pdf',
                fileSize: rnd(50_000, 3_000_000),
                category: doc.category as never,
                tags: JSON.stringify([doc.category.toLowerCase()]),
                confidential: doc.confidential,
                accessibleBy: JSON.stringify([]),
                uploadedBy: uploader.id,
                uploadedAt: uploaded,
                expiresAt: doc.expDays ? addDays(uploaded, doc.expDays) : null,
                version: 1,
              },
            });
            docsCreated++;
          }
        }
      }

      // ── Training enrollments ─────────────────────────────────────────────
      if (trainingPrograms.length > 0) {
        const existingEnrollments = await prisma.trainingEnrollment.count({
          where: { employeeId: emp.id },
        });
        if (existingEnrollments < 2) {
          for (let i = 0; i < Math.min(5, trainingPrograms.length); i++) {
            const program = trainingPrograms[i];
            const exists = await prisma.trainingEnrollment.findFirst({
              where: { employeeId: emp.id, trainingId: program.id },
            });
            if (!exists) {
              const status = TRAINING_STATUSES[i % TRAINING_STATUSES.length];
              const pct = status === 'COMPLETED' ? 100 : status === 'IN_PROGRESS' ? rnd(20, 80) : 0;
              await prisma.trainingEnrollment.create({
                data: {
                  training:   { connect: { id: program.id } },
                  employee:   { connect: { id: emp.id } },
                  company:    { connect: { id: emp.companyId } },
                  enrolledAt: subDays(new Date(), rnd(10, 90)),
                  mandatory: i < 2,
                  status,
                  progressPercentage: pct,
                  passed: status === 'COMPLETED',
                  completionDate: status === 'COMPLETED' ? subDays(new Date(), rnd(1, 30)) : null,
                },
              });
              enrollmentsCreated++;
            }
          }
        }
      }

      // ── Asset assignment ────────────────────────────────────────────────
      const existingAssignment = await prisma.assetAssignment.findFirst({
        where: { employeeId: emp.id, status: 'ACTIVE' },
      });
      if (!existingAssignment) {
        const availableAsset = await prisma.asset.findFirst({
          where: { status: 'AVAILABLE' },
        });
        if (availableAsset) {
          await prisma.asset.update({
            where: { id: availableAsset.id },
            data: { status: 'ASSIGNED' },
          });
          await prisma.assetAssignment.create({
            data: {
              asset:    { connect: { id: availableAsset.id } },
              employee: { connect: { id: emp.id } },
              company:  { connect: { id: emp.companyId } },
              assignmentDate: subDays(new Date(), rnd(30, 200)),
              conditionAtAssignment: 'GOOD',
              purpose: 'Daily work',
              status: 'ACTIVE',
              assignedBy: uploader.id,
            },
          });
          assetsCreated++;
        }
      }

      results[emp.email] = { docs: docsCreated, enrollments: enrollmentsCreated, assets: assetsCreated };
    }

    return NextResponse.json({ success: true, results });
  } catch (err) {
    console.error('[seed-demo]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
