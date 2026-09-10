import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';
import { enforceModuleForRequest } from '@/lib/module-guard';

export async function GET(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const type = searchParams.get('type') || '';
    const surveyId = searchParams.get('surveyId') || '';

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    if (surveyId) {
      const survey = await prisma.survey.findFirst({
        where: { id: surveyId, companyId },
        include: {
          questions: { orderBy: { order: 'asc' } },
          _count: { select: { responses: true } },
        },
      });
      return NextResponse.json({ data: survey });
    }

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (type) where.type = type;
    where.companyId = companyId;

    const surveys = await prisma.survey.findMany({
      where,
      include: { _count: { select: { questions: true, responses: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: surveys });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch surveys' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const moduleGate = await enforceModuleForRequest(request);
    if (moduleGate) return moduleGate;
    const { searchParams } = new URL(request.url);
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { action } = body;

    if (action === 'respond') {
      const { surveyId, employeeId, answers } = body;
      if (!surveyId || !answers?.length) return NextResponse.json({ error: 'surveyId and answers required' }, { status: 400 });

      const s = await prisma.survey.findFirst({
        where: { id: surveyId, companyId },
      });
      if (!s) {
        return NextResponse.json({ error: 'Survey not found in this company' }, { status: 404 });
      }

      const response = await prisma.surveyResponse.create({
        data: {
          survey: { connect: { id: surveyId } },
          employeeId: employeeId || null,
          company: { connect: { id: companyId } },
          answers: {
            create: answers.map((a: { questionId: string; value: string }) => ({
              question: { connect: { id: a.questionId } },
              company: { connect: { id: companyId } },
              value: String(a.value),
            })),
          },
        },
        include: { answers: true },
      });
      return NextResponse.json({ data: response }, { status: 201 });
    }

    const { title, description, type = 'PULSE', targetRoles = 'ALL', startDate, endDate, isAnonymous = true, questions = [], createdById } = body;
    if (!title?.trim() || !createdById) return NextResponse.json({ error: 'title and createdById required' }, { status: 400 });

    const survey = await prisma.survey.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        type,
        targetRoles,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        isAnonymous,
        createdById,
        companyId,
        questions: {
          create: questions.map((q: { text: string; type: string; options?: string[]; order: number; isRequired?: boolean }, idx: number) => ({
            text: q.text,
            type: q.type || 'RATING',
            options: q.options ? JSON.stringify(q.options) : null,
            order: q.order ?? idx,
            isRequired: q.isRequired ?? true,
          })),
        },
      },
      include: { questions: { orderBy: { order: 'asc' } } },
    });

    return NextResponse.json({ data: survey }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process survey request' }, { status: 500 });
  }
}
