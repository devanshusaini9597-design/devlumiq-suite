import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/server-auth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || '';
    const pinned = searchParams.get('pinned') === 'true';
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 100);
    const now = new Date();

    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const announcements = await prisma.announcement.findMany({
      where: {
        publishedAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
        ...(type && { type }),
        ...(pinned && { isPinned: true }),
        companyId,
      },
      orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
      take: limit,
    });

    return NextResponse.json({ data: announcements });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch announcements' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { companyId } = auth;

    const body = await request.json();
    const { title, content, type = 'INFO', targetRoles = 'ALL', isPinned = false, publishedAt, expiresAt, createdById } = body;

    if (!title?.trim() || !content?.trim() || !createdById) {
      return NextResponse.json({ error: 'title, content, and createdById are required' }, { status: 400 });
    }

    const ann = await prisma.announcement.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        type,
        targetRoles,
        isPinned,
        publishedAt: publishedAt ? new Date(publishedAt) : new Date(),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        createdById,
        companyId,
      },
    });

    return NextResponse.json({ data: ann }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create announcement' }, { status: 500 });
  }
}
