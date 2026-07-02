import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';

/**
 * POST /api/hrms/upload
 *
 * File upload endpoint. Supports two modes:
 *
 * Mode A – External URL (default):
 *   Body: { url: string }
 *   Returns the URL as-is after basic validation. Intended for self-hosted or
 *   CDN-uploaded assets where the client uploads directly and then registers
 *   the resulting URL here.
 *
 * Mode B – Vercel Blob (requires BLOB_READ_WRITE_TOKEN in .env):
 *   Body: FormData with field "file" (multipart/form-data)
 *   Uploads the file to Vercel Blob and returns the public URL.
 *   Install: npm install @vercel/blob
 *   Uncomment the Vercel Blob section below to enable.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') ?? '';

    // ── Mode B: Vercel Blob ─────────────────────────────────────────────────
    // Active when BLOB_READ_WRITE_TOKEN is present in the environment.
    if (contentType.includes('multipart/form-data') || contentType.includes('multipart/')) {
      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        return NextResponse.json(
          { error: 'File upload is not configured. Set BLOB_READ_WRITE_TOKEN to enable direct uploads.' },
          { status: 501 },
        );
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { put } = await import('@vercel/blob' as any) as { put: (key: string, file: File, opts: { access: string }) => Promise<{ url: string }> };
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
      const maxMb = 10;
      if (file.size > maxMb * 1024 * 1024) {
        return NextResponse.json({ error: `File exceeds ${maxMb} MB limit` }, { status: 400 });
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const blob = await put(`hrms/${auth.companyId}/${Date.now()}-${safeName}`, file, {
        access: 'public',
      });
      return NextResponse.json({ url: blob.url }, { status: 201 });
    }

    // ── Mode A: External / pre-hosted URL ──────────────────────────────────
    if (contentType.includes('application/json')) {
      const body = await request.json().catch(() => ({}));
      const url: string = typeof body?.url === 'string' ? body.url.trim() : '';

      if (!url) {
        return NextResponse.json({ error: 'url is required' }, { status: 400 });
      }

      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          throw new Error('Protocol must be http or https');
        }
      } catch {
        return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
      }

      return NextResponse.json({ url }, { status: 201 });
    }

    return NextResponse.json(
      {
        error:
          'Unsupported content type. Send application/json { url } for external URLs, or enable Vercel Blob for direct uploads.',
      },
      { status: 415 },
    );
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
