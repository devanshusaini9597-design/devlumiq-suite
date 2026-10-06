import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cleanHttpUrl, PRODUCTION_URLS } from '@/lib/platform-urls';
import { ensureAppMysqlSchema } from '@/lib/ensure-app-mysql-schema';

export const dynamic = 'force-dynamic';

function allowedOrigins(): string[] {
  const landing =
    cleanHttpUrl(process.env.NEXT_PUBLIC_LANDING_URL, PRODUCTION_URLS.landing) ||
    PRODUCTION_URLS.landing;
  return [landing, 'http://localhost:3000', 'http://127.0.0.1:3000'];
}

function withCors(request: NextRequest, response: NextResponse): NextResponse {
  const origin = request.headers.get('origin') || '';
  if (origin && allowedOrigins().includes(origin.replace(/\/$/, ''))) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    response.headers.set('Vary', 'Origin');
  }
  return response;
}

export async function OPTIONS(request: NextRequest) {
  return withCors(request, new NextResponse(null, { status: 204 }));
}

export async function GET(request: NextRequest) {
  await ensureAppMysqlSchema().catch((err) =>
    console.warn('[health] mysql schema ensure failed', err),
  );
  const start = Date.now();
  let dbStatus: 'connected' | 'disconnected' = 'disconnected';
  let dbLatencyMs: number | null = null;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - start;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }

  const healthy = dbStatus === 'connected';

  return withCors(
    request,
    NextResponse.json(
      {
        status: healthy ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        db: { status: dbStatus, latencyMs: dbLatencyMs },
        env: process.env.NODE_ENV,
      },
      { status: healthy ? 200 : 503 },
    ),
  );
}
