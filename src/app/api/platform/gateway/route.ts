/**
 * Centralized API Gateway
 * Unified API management, rate limiting, and routing
 */

import { NextRequest, NextResponse } from 'next/server';
import APIGateway, { API_REGISTRY } from '@/lib/api-gateway';
import { getPlatformSession } from '@/lib/platform-auth';
import { jsonWithRequestId } from '@/lib/request-id';

const gateway = new APIGateway();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');
  const version = searchParams.get('version') as 'v1' | 'v2' | undefined;
  const tenantIdParam = searchParams.get('tenantId');

  switch (action) {
    case 'docs':
    case 'documentation': {
      const endpoints = gateway.getDocumentation(version);
      return NextResponse.json({
        version: version || 'all',
        endpoints: endpoints.map(e => ({
          path: e.path,
          method: e.method,
          app: e.app,
          version: e.version,
          description: e.description,
          auth: e.auth,
          scopes: e.scopes,
          rateLimit: e.rateLimit,
          deprecated: e.deprecated,
        })),
      });
    }

    case 'stats': {
      const user = await getPlatformSession();
      if (!user) {
        return jsonWithRequestId(request, { error: 'Unauthorized' }, { status: 401 });
      }

      let tenantId = tenantIdParam;
      if (user.role !== 'SUPER_ADMIN') {
        if (!user.platformTenantId) {
          return jsonWithRequestId(request, { error: 'No workspace linked' }, { status: 403 });
        }
        tenantId = user.platformTenantId;
      }

      const hoursRaw = parseInt(searchParams.get('hours') || '24', 10);
      const hours = Number.isFinite(hoursRaw) ? Math.min(Math.max(hoursRaw, 1), 168) : 24;
      const stats = gateway.getStats(tenantId || undefined, hours);
      return jsonWithRequestId(request, {
        ...stats,
        hours,
        tenantId: tenantId || null,
        generatedAt: new Date().toISOString(),
      });
    }

    case 'health': {
      return NextResponse.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        endpoints: API_REGISTRY.length,
      });
    }

    default:
      return NextResponse.json({
        message: 'API Gateway',
        actions: ['docs', 'stats', 'health'],
        documentation: '/api/platform/gateway?action=docs',
      });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'create-api-key': {
        const { tenantId, name, scopes, rateLimit, expiresAt, userId } = body;
        
        if (!tenantId || !name || !scopes || !userId) {
          return NextResponse.json(
            { error: 'tenantId, name, scopes, and userId required' },
            { status: 400 }
          );
        }

        const keyManager = gateway.getKeyManager();
        const { key, apiKey } = await keyManager.createKey({
          tenantId,
          name,
          scopes,
          rateLimit,
          expiresAt: expiresAt ? new Date(expiresAt) : undefined,
          createdBy: userId,
        });

        return NextResponse.json({
          key, // Return full key only once
          apiKey: {
            id: apiKey.id,
            name: apiKey.name,
            prefix: apiKey.prefix,
            scopes: apiKey.scopes,
            rateLimit: apiKey.rateLimit,
            expiresAt: apiKey.expiresAt,
            createdAt: apiKey.createdAt,
          },
        });
      }

      case 'list-api-keys': {
        const { tenantId } = body;
        if (!tenantId) {
          return NextResponse.json({ error: 'tenantId required' }, { status: 400 });
        }

        const keyManager = gateway.getKeyManager();
        const keys = keyManager.listKeys(tenantId);

        return NextResponse.json({
          keys: keys.map(k => ({
            id: k.id,
            name: k.name,
            prefix: k.prefix,
            scopes: k.scopes,
            rateLimit: k.rateLimit,
            expiresAt: k.expiresAt,
            lastUsedAt: k.lastUsedAt,
            createdAt: k.createdAt,
            isActive: k.isActive,
          })),
        });
      }

      case 'revoke-api-key': {
        const { keyId } = body;
        if (!keyId) {
          return NextResponse.json({ error: 'keyId required' }, { status: 400 });
        }

        const keyManager = gateway.getKeyManager();
        const success = await keyManager.revokeKey(keyId);

        return NextResponse.json({ success });
      }

      case 'validate-api-key': {
        const { key } = body;
        if (!key) {
          return NextResponse.json({ error: 'key required' }, { status: 400 });
        }

        const keyManager = gateway.getKeyManager();
        const result = await keyManager.validateKey(key);

        if (!result.valid) {
          return NextResponse.json({ valid: false, error: result.error });
        }

        return NextResponse.json({
          valid: true,
          tenantId: result.apiKey?.tenantId,
          scopes: result.apiKey?.scopes,
        });
      }

      case 'proxy': {
        // Forward request through gateway
        const { method, path, headers, body: requestBody } = body;
        const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';

        const result = await gateway.processRequest({
          method: method || 'GET',
          path,
          headers: new Headers(headers || {}),
          body: requestBody,
          ip,
        });

        if (!result.allowed) {
          return NextResponse.json(
            { error: result.error },
            { 
              status: result.error?.statusCode || 500,
              headers: result.rateLimitInfo ? {
                'X-RateLimit-Remaining': String(result.rateLimitInfo.remaining),
                'X-RateLimit-Reset': result.rateLimitInfo.resetAt.toISOString(),
              } : undefined,
            }
          );
        }

        // Return proxied response
        const responseData = result.response ? await result.response.json() : {};
        return NextResponse.json(responseData, {
          headers: result.rateLimitInfo ? {
            'X-RateLimit-Remaining': String(result.rateLimitInfo.remaining),
            'X-RateLimit-Reset': result.rateLimitInfo.resetAt.toISOString(),
          } : undefined,
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Gateway error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gateway operation failed' },
      { status: 500 }
    );
  }
}
