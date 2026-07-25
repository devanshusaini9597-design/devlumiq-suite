/**
 * GET  /api/admin/blog       — list all posts (published + drafts)
 * POST /api/admin/blog       — create new post
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/blog-db';
import { validateAdminRequest } from '@/lib/blog-admin-auth';
import { slugify } from '@/lib/blog-slug';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await validateAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const posts = await prisma.blogPost.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, slug: true, title: true, excerpt: true, category: true,
      published: true, publishedAt: true, featured: true, readTime: true,
      coverGradient: true, createdAt: true, updatedAt: true,
    },
  });
  return NextResponse.json(posts);
}

export async function POST(request: NextRequest) {
  if (!(await validateAdminRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const {
    title, excerpt, content, category, readTime, coverGradient, featured, published,
    titleMk, excerptMk, contentMk, categoryMk, readTimeMk,
  } = body;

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
      titleMk: titleMk?.trim() || null,
      excerptMk: excerptMk?.trim() || null,
      contentMk: contentMk?.trim() || null,
      categoryMk: categoryMk?.trim() || null,
      readTimeMk: readTimeMk?.trim() || null,
    },
  });

  return NextResponse.json(post, { status: 201 });
}
