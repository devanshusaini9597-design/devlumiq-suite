import { NextResponse } from 'next/server';
import { clearUnifiedSessionCookies } from '@/lib/platform-cookies';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  return clearUnifiedSessionCookies(response);
}
