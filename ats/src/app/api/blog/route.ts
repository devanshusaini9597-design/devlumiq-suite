/**
 * GET /api/blog
 * Returns all published blog posts (newest first).
 * Used by /blog page for dynamic rendering. Public — no auth required.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PRODUCT_NAME } from '@/lib/product';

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
        author: { select: { name: true } },
      },
    });
    return NextResponse.json(
      posts.map((p) => ({
        ...p,
        author: p.author?.name ?? `${PRODUCT_NAME} Team`,
      })),
    );
  } catch (err) {
    console.error('[GET /api/blog]', err);
    return NextResponse.json({ error: 'Failed to load posts' }, { status: 500 });
  }
}
