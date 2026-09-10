import { NextResponse, type NextRequest } from 'next/server';

/** Attach a stable request id for operator/support debugging. */
export function withRequestId(
  request: NextRequest | Request | null | undefined,
  init?: ResponseInit & { headers?: HeadersInit },
): { requestId: string; headers: Headers } {
  const incoming =
    request?.headers?.get('x-request-id') ||
    request?.headers?.get('x-correlation-id') ||
    null;
  const requestId = incoming || crypto.randomUUID();
  const headers = new Headers(init?.headers);
  headers.set('x-request-id', requestId);
  return { requestId, headers };
}

export function jsonWithRequestId(
  request: NextRequest | Request | null | undefined,
  body: unknown,
  init?: ResponseInit,
) {
  const { requestId, headers } = withRequestId(request, init);
  headers.set('content-type', 'application/json');
  return NextResponse.json(
    typeof body === 'object' && body && !Array.isArray(body)
      ? { ...(body as Record<string, unknown>), requestId }
      : body,
    { ...init, headers },
  );
}
