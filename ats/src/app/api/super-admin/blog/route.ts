/**
 * GET  /api/super-admin/blog — list all posts (published + drafts)
 * POST /api/super-admin/blog — create new post
 *
 * Requires SUPER_ADMIN role via withSuperAdmin (same guard used by every
 * other /api/super-admin/* route — see with-permission.ts).
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';
import { slugify } from '@/lib/blog-slug';

export const dynamic = 'force-dynamic';

export const GET = withSuperAdmin(async () => {
  const posts = await prisma.blogPost.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, slug: true, title: true, excerpt: true, category: true,
      published: true, publishedAt: true, featured: true, readTime: true,
      coverGradient: true, createdAt: true, updatedAt: true,
    },
  });
  return NextResponse.json(posts);
});

export const POST = withSuperAdmin(async (req: NextRequest, _ctx, session) => {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });

  const { title, excerpt, content, category, readTime, coverGradient, featured, published } = body;

  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json({ error: 'title and content are required' }, { status: 400 });
  }

  // Auto-generate unique slug
  let slug = slugify(title);
  const existing = await prisma.blogPost.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now()}`;

  const post = await prisma.blogPost.create({
    data: {
      slug,
      title: title.trim(),
      excerpt: excerpt?.trim() ?? '',
      content: content.trim(),
      category: category ?? 'General',
      readTime: readTime ?? '5 min read',
      coverGradient: coverGradient ?? 'from-teal-500 to-cyan-600',
      featured: Boolean(featured),
      published: Boolean(published),
      publishedAt: published ? new Date() : null,
      authorUserId: session.id,
    },
  });

  return NextResponse.json(post, { status: 201 });
});
