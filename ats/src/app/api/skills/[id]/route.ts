import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withPermission } from '@/lib/with-permission';
import { requireOrgId } from '@/lib/tenant-guards';
import { orgSkillSlug } from '@/lib/skills';
import type { SessionUser } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };

async function getOrgSkill(id: string, orgId: string) {
  return prisma.skill.findFirst({
    where: {
      id,
      isSystem: false,
      organizationId: orgId,
    },
  });
}

export const PATCH = withPermission('MANAGE_SETTINGS', async (
  request: NextRequest,
  ctx: Ctx,
  session: SessionUser,
) => {
  const org = requireOrgId(session.organizationId);
  if (!org.ok) return org.response;
  const { id } = await ctx.params;
  const existing = await getOrgSkill(id, org.orgId);
  if (!existing) {
    return NextResponse.json({ error: 'Custom skill not found or cannot be edited' }, { status: 404 });
  }

  const body = await request.json();
  const name = typeof body.name === 'string' ? body.name.trim() : undefined;
  const category = typeof body.category === 'string' ? body.category.trim() : undefined;
  const description = typeof body.description === 'string' ? body.description.trim() : undefined;

  if (name !== undefined && (name.length < 1 || name.length > 80)) {
    return NextResponse.json({ error: 'Skill name must be 1–80 characters' }, { status: 400 });
  }

  const skill = await prisma.skill.update({
    where: { id: existing.id },
    data: {
      ...(name ? { name, slug: orgSkillSlug(org.orgId, name) } : {}),
      ...(category ? { category } : {}),
      ...(description !== undefined ? { description: description || null } : {}),
    },
  });

  return NextResponse.json({ skill });
});

export const DELETE = withPermission('MANAGE_SETTINGS', async (
  _request: NextRequest,
  ctx: Ctx,
  session: SessionUser,
) => {
  const org = requireOrgId(session.organizationId);
  if (!org.ok) return org.response;
  const { id } = await ctx.params;
  const existing = await getOrgSkill(id, org.orgId);
  if (!existing) {
    return NextResponse.json({ error: 'Custom skill not found or cannot be removed' }, { status: 404 });
  }

  await prisma.skill.delete({ where: { id: existing.id } });
  return NextResponse.json({ success: true });
});
