/**
 * GET    /api/super-admin/blog/[id] — get single post (by id)
 * PATCH  /api/super-admin/blog/[id] — update post
 * DELETE /api/super-admin/blog/[id] — delete post
 *
 * Requires SUPER_ADMIN role via withSuperAdmin.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withSuperAdmin } from '@/lib/with-permission';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const GET = withSuperAdmin(async (_req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(post);
});

export const PATCH = withSuperAdmin(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });

  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Handle publish toggle — set publishedAt when first published
  const wasPublished = existing.published;
  const nowPublished = body.published !== undefined ? Boolean(body.published) : existing.published;
  const publishedAt = !wasPublished && nowPublished ? new Date() : existing.publishedAt;

  const updated = await prisma.blogPost.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: String(body.title).trim() }),
      ...(body.excerpt !== undefined && { excerpt: String(body.excerpt).trim() }),
      ...(body.content !== undefined && { content: String(body.content).trim() }),
      ...(body.category !== undefined && { category: String(body.category) }),
      ...(body.readTime !== undefined && { readTime: String(body.readTime) }),
      ...(body.coverGradient !== undefined && { coverGradient: String(body.coverGradient) }),
      ...(body.featured !== undefined && { featured: Boolean(body.featured) }),
      ...(body.published !== undefined && { published: Boolean(body.published) }),
      publishedAt,
    },
  });

  return NextResponse.json(updated);
});

export const DELETE = withSuperAdmin(async (_req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  await prisma.blogPost.delete({ where: { id } }).catch(() => {});
  return NextResponse.json({ ok: true });
});
