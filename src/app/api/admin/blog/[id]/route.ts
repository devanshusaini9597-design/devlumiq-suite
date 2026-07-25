/**
 * GET    /api/admin/blog/[id] — get single post (by id)
 * PATCH  /api/admin/blog/[id] — update post
 * DELETE /api/admin/blog/[id] — delete post
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/blog-db';
import { validateAdminRequest } from '@/lib/blog-admin-auth';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  if (!(await validateAdminRequest(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(post);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  if (!(await validateAdminRequest(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Handle publish toggle — set publishedAt when first published
  const wasPublished = existing.published;
  const nowPublished = body.published !== undefined ? Boolean(body.published) : existing.published;
  const publishedAt = !wasPublished && nowPublished ? new Date() : existing.publishedAt;

  const updated = await prisma.blogPost.update({
    where: { id },
    data: {
      ...(body.title     !== undefined && { title: String(body.title).trim() }),
      ...(body.excerpt   !== undefined && { excerpt: String(body.excerpt).trim() }),
      ...(body.content   !== undefined && { content: String(body.content).trim() }),
      ...(body.category  !== undefined && { category: String(body.category) }),
      ...(body.readTime  !== undefined && { readTime: String(body.readTime) }),
      ...(body.coverGradient !== undefined && { coverGradient: String(body.coverGradient) }),
      ...(body.featured  !== undefined && { featured: Boolean(body.featured) }),
      ...(body.published !== undefined && { published: Boolean(body.published) }),
      ...(body.titleMk     !== undefined && { titleMk: String(body.titleMk).trim() || null }),
      ...(body.excerptMk   !== undefined && { excerptMk: String(body.excerptMk).trim() || null }),
      ...(body.contentMk   !== undefined && { contentMk: String(body.contentMk).trim() || null }),
      ...(body.categoryMk  !== undefined && { categoryMk: String(body.categoryMk).trim() || null }),
      ...(body.readTimeMk  !== undefined && { readTimeMk: String(body.readTimeMk).trim() || null }),
      publishedAt,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  if (!(await validateAdminRequest(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  await prisma.blogPost.delete({ where: { id } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
