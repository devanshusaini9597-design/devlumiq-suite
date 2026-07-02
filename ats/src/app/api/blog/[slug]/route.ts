/**
 * GET /api/blog/[slug]
 * Returns a single published post by slug. Public — no auth required.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  try {
    const post = await prisma.blogPost.findFirst({
      where: { slug, published: true },
    });
    if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(post);
  } catch (err) {
    console.error('[GET /api/blog/slug]', err);
    return NextResponse.json({ error: 'Failed to load post' }, { status: 500 });
  }
}
