import { NextResponse } from 'next/server';
import { getLandingCms } from '@/lib/landing-cms';
import { publicSaaSLandingContent } from '@/lib/landing-mode';

export const dynamic = 'force-dynamic';

export async function GET() {
  const content = publicSaaSLandingContent(await getLandingCms());
  return NextResponse.json({ content }, { headers: { 'Cache-Control': 'no-store' } });
}
