import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';
import { uploadFile } from '@/lib/file-storage';
import { logger } from '@/lib/logger';

/**
 * POST /api/hrms/upload
 *
 * Modes:
 *   A) application/json { url } — register a pre-hosted URL
 *   B) multipart/form-data — upload via FILE_STORAGE_PROVIDER (s3|r2|local) or Vercel Blob
 */
export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data') || contentType.includes('multipart/')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

      const maxMb = 10;
      if (file.size > maxMb * 1024 * 1024) {
        return NextResponse.json({ error: `File exceeds ${maxMb} MB limit` }, { status: 400 });
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const key = `hrms/${auth.companyId}/${Date.now()}-${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      // Prefer Vercel Blob when token is set
      if (process.env.BLOB_READ_WRITE_TOKEN) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { put } = (await import('@vercel/blob' as any)) as {
          put: (k: string, f: File, opts: { access: string }) => Promise<{ url: string }>;
        };
        const blob = await put(key, file, { access: 'public' });
        logger.info('upload.blob.ok', { companyId: auth.companyId, key });
        return NextResponse.json({ url: blob.url, provider: 'blob' }, { status: 201 });
      }

      const result = await uploadFile(buffer, key, file.type || 'application/octet-stream');
      logger.info('upload.ok', {
        companyId: auth.companyId,
        key: result.key,
        provider: result.provider,
      });
      return NextResponse.json(
        { url: result.url, key: result.key, provider: result.provider },
        { status: 201 },
      );
    }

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
          'Unsupported content type. Send multipart file upload or application/json { url }.',
      },
      { status: 415 },
    );
  } catch (err) {
    logger.error('upload.failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 },
    );
  }
}
