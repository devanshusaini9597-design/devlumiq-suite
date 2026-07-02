/**
 * GET /api/blog
 * Returns all published blog posts (newest first).
 * Used by /blog page for dynamic rendering.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/blog-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true, slug: true, title: true, excerpt: true,
        coverGradient: true, category: true, readTime: true,
        featured: true, publishedAt: true,
      },
    });
    return NextResponse.json(posts);
  } catch (err) {
    console.error('[GET /api/blog]', err);
    return NextResponse.json({ error: 'Failed to load posts' }, { status: 500 });
  }
}
