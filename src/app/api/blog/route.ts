/**
 * GET /api/blog
 * Returns all published blog posts (newest first).
 * Used by /blog page for dynamic rendering.
 */
import { NextResponse } from 'next/server';
import { getPublishedPostsWithMeta } from '@/lib/blog-posts';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { posts, meta } = await getPublishedPostsWithMeta();
    return NextResponse.json({ posts, meta });
  } catch (err) {
    console.error('[GET /api/blog]', err);
    return NextResponse.json({ error: 'Failed to load posts' }, { status: 500 });
  }
}
