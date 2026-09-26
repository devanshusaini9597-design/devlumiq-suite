import { NextRequest, NextResponse } from 'next/server';
import { validateAdminRequest } from '@/lib/blog-admin-auth';
import { getLandingCms, saveLandingCms } from '@/lib/landing-cms';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await validateAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const content = await getLandingCms();
  return NextResponse.json({ content });
}

export async function PUT(request: NextRequest) {
  if (!(await validateAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  try {
    const content = await saveLandingCms(body.content ?? body, 'landing-cms');
    return NextResponse.json({ ok: true, content });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Could not save landing content' },
      { status: 400 },
    );
  }
}
