import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('hrms_session', '', { path: '/', maxAge: 0 });
  response.cookies.set('hrms_is_demo', '', { path: '/', maxAge: 0 });
  response.cookies.set('demo_mode', '', { path: '/', maxAge: 0 });
  return response;
}
