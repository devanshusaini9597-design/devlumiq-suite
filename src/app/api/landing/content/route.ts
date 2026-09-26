import { NextResponse } from 'next/server';
import { getLandingCms } from '@/lib/landing-cms';

export const dynamic = 'force-dynamic';

export async function GET() {
  const content = await getLandingCms();
  return NextResponse.json({ content }, { headers: { 'Cache-Control': 'no-store' } });
}
