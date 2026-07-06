/**
 * Centralized API Gateway - Unified API Management
 * Provides rate limiting, authentication, routing, and monitoring for all APIs
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type APIVersion = 'v1' | 'v2';

export interface APIEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  app: 'landing' | 'ats' | 'hrms';
  version: APIVersion;
  description: string;
  auth: 'none' | 'api_key' | 'session' | 'platform';
  rateLimit: {
    requests: number;
    windowMs: number;
  };
  scopes?: string[];
  deprecated?: boolean;
  deprecatedAt?: Date;
  replacedBy?: string;
}

export interface APIKey {
  id: string;
  tenantId: string;
  name: string;
  keyHash: string;
  prefix: string; // First 8 chars for identification
  scopes: string[];
  rateLimit: {
    requests: number;
    windowMs: number;
  };
  expiresAt?: Date;
  lastUsedAt?: Date;
  createdAt: Date;
  createdBy: string;
  isActive: boolean;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number;
}

export interface APIRequest {
  id: string;
  timestamp: Date;
  method: string;
  path: string;
  version: APIVersion;
  app: 'landing' | 'ats' | 'hrms';
  tenantId?: string;
  apiKeyId?: string;
  userId?: string;
  ip: string;
  userAgent: string;
  statusCode: number;
  responseTimeMs: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface APIStats {
  totalRequests: number;
  successRate: number;
  avgResponseTime: number;
  requestsByEndpoint: Record<string, number>;
  requestsByApp: Record<string, number>;
  errorsByCode: Record<string, number>;
  requestsOverTime: Array<{ timestamp: Date; count: number }>;
}

// ─────────────────────────────────────────────────────────────────────────────
// API Registry - All Available Endpoints
// ─────────────────────────────────────────────────────────────────────────────

export const API_REGISTRY: APIEndpoint[] = [
  // Platform APIs
  {
    path: '/api/platform/register',
    method: 'POST',
    app: 'landing',
    version: 'v1',
    description: 'Register a new tenant',
    auth: 'none',
    rateLimit: { requests: 10, windowMs: 60000 },
  },
  {
    path: '/api/platform/login',
    method: 'POST',
    app: 'landing',
    version: 'v1',
    description: 'Authenticate user',
    auth: 'none',
    rateLimit: { requests: 20, windowMs: 60000 },
  },
  {
    path: '/api/platform/session',
    method: 'GET',
    app: 'landing',
    version: 'v1',
    description: 'Get current session',
    auth: 'session',
    rateLimit: { requests: 100, windowMs: 60000 },
  },
  {
    path: '/api/platform/tenants',
    method: 'GET',
    app: 'landing',
    version: 'v1',
    description: 'List all tenants (super-admin)',
    auth: 'platform',
    rateLimit: { requests: 50, windowMs: 60000 },
    scopes: ['super_admin'],
  },

  // ATS APIs
  {
    path: '/api/jobs',
    method: 'GET',
    app: 'ats',
    version: 'v1',
    description: 'List jobs',
    auth: 'api_key',
    rateLimit: { requests: 100, windowMs: 60000 },
    scopes: ['jobs:read'],
  },
  {
    path: '/api/jobs',
    method: 'POST',
    app: 'ats',
    version: 'v1',
    description: 'Create job',
    auth: 'api_key',
    rateLimit: { requests: 50, windowMs: 60000 },
    scopes: ['jobs:write'],
  },
  {
    path: '/api/candidates',
    method: 'GET',
    app: 'ats',
    version: 'v1',
    description: 'List candidates',
    auth: 'api_key',
    rateLimit: { requests: 100, windowMs: 60000 },
    scopes: ['candidates:read'],
  },
  {
    path: '/api/candidates',
    method: 'POST',
    app: 'ats',
    version: 'v1',
    description: 'Create candidate',
    auth: 'api_key',
    rateLimit: { requests: 50, windowMs: 60000 },
    scopes: ['candidates:write'],
  },

  // HRMS APIs
  {
    path: '/api/hrms/employees',
    method: 'GET',
    app: 'hrms',
    version: 'v1',
    description: 'List employees',
    auth: 'api_key',
    rateLimit: { requests: 100, windowMs: 60000 },
    scopes: ['employees:read'],
  },
  {
    path: '/api/hrms/employees',
    method: 'POST',
    app: 'hrms',
    version: 'v1',
    description: 'Create employee',
    auth: 'api_key',
    rateLimit: { requests: 50, windowMs: 60000 },
    scopes: ['employees:write'],
  },
  {
    path: '/api/hrms/leave',
    method: 'GET',
    app: 'hrms',
    version: 'v1',
    description: 'List leave requests',
    auth: 'api_key',
    rateLimit: { requests: 100, windowMs: 60000 },
    scopes: ['leave:read'],
  },
  {
    path: '/api/hrms/payroll',
    method: 'GET',
    app: 'hrms',
    version: 'v1',
    description: 'List payroll runs',
    auth: 'api_key',
    rateLimit: { requests: 50, windowMs: 60000 },
    scopes: ['payroll:read'],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Rate Limiter
// ─────────────────────────────────────────────────────────────────────────────

export class RateLimiter {
  private store: Map<string, { count: number; resetAt: number }> = new Map();

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const entry = this.store.get(key);

    if (!entry || entry.resetAt <= now) {
      // New window
      this.store.set(key, { count: 1, resetAt: now + windowMs });
      return {
        allowed: true,
        remaining: limit - 1,
        resetAt: new Date(now + windowMs),
      };
    }

    if (entry.count >= limit) {
      // Rate limit exceeded
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(entry.resetAt),
        retryAfter: Math.ceil((entry.resetAt - now) / 1000),
      };
    }

    // Increment count
    entry.count++;
    return {
      allowed: true,
      remaining: limit - entry.count,
      resetAt: new Date(entry.resetAt),
    };
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetAt <= now) {
        this.store.delete(key);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// API Key Manager
// ─────────────────────────────────────────────────────────────────────────────

export class APIKeyManager {
  private keys: Map<string, APIKey> = new Map();

  /**
   * Generate a new API key
   */
  async createKey(opts: {
    tenantId: string;
    name: string;
    scopes: string[];
    rateLimit?: { requests: number; windowMs: number };
    expiresAt?: Date;
    createdBy: string;
  }): Promise<{ key: string; apiKey: APIKey }> {
    // Generate a secure random key
    const keyBytes = new Uint8Array(32);
    crypto.getRandomValues(keyBytes);
    const key = `dlq_${Buffer.from(keyBytes).toString('base64url')}`;
    const prefix = key.substring(0, 12);

    // Hash the key for storage
    const encoder = new TextEncoder();
    const data = encoder.encode(key);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const keyHash = Buffer.from(hashBuffer).toString('hex');

    const apiKey: APIKey = {
      id: crypto.randomUUID(),
      tenantId: opts.tenantId,
      name: opts.name,
      keyHash,
      prefix,
      scopes: opts.scopes,
      rateLimit: opts.rateLimit || { requests: 1000, windowMs: 60000 },
      expiresAt: opts.expiresAt,
      createdAt: new Date(),
      createdBy: opts.createdBy,
      isActive: true,
    };

    this.keys.set(keyHash, apiKey);
    return { key, apiKey };
  }

  /**
   * Validate an API key
   */
  async validateKey(key: string): Promise<{ valid: boolean; apiKey?: APIKey; error?: string }> {
    if (!key.startsWith('dlq_')) {
      return { valid: false, error: 'Invalid key format' };
    }

    // Hash the provided key
    const encoder = new TextEncoder();
    const data = encoder.encode(key);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const keyHash = Buffer.from(hashBuffer).toString('hex');

    const apiKey = this.keys.get(keyHash);
    if (!apiKey) {
      return { valid: false, error: 'Key not found' };
    }

    if (!apiKey.isActive) {
      return { valid: false, error: 'Key is inactive' };
    }

    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return { valid: false, error: 'Key has expired' };
    }

    // Update last used
    apiKey.lastUsedAt = new Date();

    return { valid: true, apiKey };
  }

  /**
   * Check if a key has the required scope
   */
  hasScope(apiKey: APIKey, requiredScope: string): boolean {
    if (apiKey.scopes.includes('*')) return true;
    return apiKey.scopes.includes(requiredScope);
  }

  /**
   * Revoke an API key
   */
  async revokeKey(keyId: string): Promise<boolean> {
    for (const apiKey of this.keys.values()) {
      if (apiKey.id === keyId) {
        apiKey.isActive = false;
        return true;
      }
    }
    return false;
  }

  /**
   * List keys for a tenant
   */
  listKeys(tenantId: string): APIKey[] {
    return Array.from(this.keys.values())
      .filter(k => k.tenantId === tenantId)
      .map(k => ({ ...k, keyHash: '***' })); // Hide the hash
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// API Gateway
// ─────────────────────────────────────────────────────────────────────────────

export class APIGateway {
  private rateLimiter: RateLimiter;
  private keyManager: APIKeyManager;
  private requestLog: APIRequest[] = [];
  private appUrls: Record<string, string>;

  constructor() {
    this.rateLimiter = new RateLimiter();
    this.keyManager = new APIKeyManager();
    this.appUrls = {
      landing: process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:3000',
      ats: process.env.NEXT_PUBLIC_ATS_URL || 'http://localhost:3001',
      hrms: process.env.NEXT_PUBLIC_HRMS_URL || 'http://localhost:3002',
    };

    // Cleanup rate limit store periodically
    setInterval(() => this.rateLimiter.cleanup(), 60000);
  }

  /**
   * Find endpoint configuration
   */
  findEndpoint(method: string, path: string, version: APIVersion = 'v1'): APIEndpoint | undefined {
    return API_REGISTRY.find(e => 
      e.method === method && 
      e.path === path && 
      e.version === version
    );
  }

  /**
   * Process an API request through the gateway
   */
  async processRequest(opts: {
    method: string;
    path: string;
    version?: APIVersion;
    headers: Headers;
    body?: unknown;
    ip: string;
  }): Promise<{
    allowed: boolean;
    response?: Response;
    error?: { code: string; message: string; statusCode: number };
    rateLimitInfo?: RateLimitResult;
  }> {
    const version = opts.version || 'v1';
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    // Find endpoint
    const endpoint = this.findEndpoint(opts.method, opts.path, version);
    if (!endpoint) {
      return {
        allowed: false,
        error: { code: 'ENDPOINT_NOT_FOUND', message: 'Endpoint not found', statusCode: 404 },
      };
    }

    // Check if deprecated
    if (endpoint.deprecated) {
      console.warn(`Deprecated endpoint called: ${opts.path}`);
    }

    // Authenticate
    let tenantId: string | undefined;
    let apiKeyId: string | undefined;
    let userId: string | undefined;

    if (endpoint.auth === 'api_key') {
      const authHeader = opts.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return {
          allowed: false,
          error: { code: 'MISSING_API_KEY', message: 'API key required', statusCode: 401 },
        };
      }

      const result = await this.keyManager.validateKey(authHeader.substring(7));
      if (!result.valid || !result.apiKey) {
        return {
          allowed: false,
          error: { code: 'INVALID_API_KEY', message: result.error || 'Invalid API key', statusCode: 401 },
        };
      }

      // Check scopes
      if (endpoint.scopes) {
        const hasAllScopes = endpoint.scopes.every(s => this.keyManager.hasScope(result.apiKey!, s));
        if (!hasAllScopes) {
          return {
            allowed: false,
            error: { code: 'INSUFFICIENT_SCOPE', message: 'Insufficient permissions', statusCode: 403 },
          };
        }
      }

      tenantId = result.apiKey.tenantId;
      apiKeyId = result.apiKey.id;
    }

    // Rate limiting
    const rateLimitKey = apiKeyId || opts.ip;
    const rateLimitResult = await this.rateLimiter.check(
      `${rateLimitKey}:${opts.path}`,
      endpoint.rateLimit.requests,
      endpoint.rateLimit.windowMs
    );

    if (!rateLimitResult.allowed) {
      return {
        allowed: false,
        error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Rate limit exceeded', statusCode: 429 },
        rateLimitInfo: rateLimitResult,
      };
    }

    // Forward request to appropriate app
    const appUrl = this.appUrls[endpoint.app];
    const targetUrl = `${appUrl}${opts.path}`;

    try {
      const response = await fetch(targetUrl, {
        method: opts.method,
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Request-Id': requestId,
          'X-Tenant-Id': tenantId || '',
          'X-API-Key-Id': apiKeyId || '',
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });

      // Log request
      const responseTime = Date.now() - startTime;
      this.logRequest({
        id: requestId,
        timestamp: new Date(),
        method: opts.method,
        path: opts.path,
        version,
        app: endpoint.app,
        tenantId,
        apiKeyId,
        userId,
        ip: opts.ip,
        userAgent: opts.headers.get('User-Agent') || '',
        statusCode: response.status,
        responseTimeMs: responseTime,
      });

      return { allowed: true, response, rateLimitInfo: rateLimitResult };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.logRequest({
        id: requestId,
        timestamp: new Date(),
        method: opts.method,
        path: opts.path,
        version,
        app: endpoint.app,
        tenantId,
        apiKeyId,
        userId,
        ip: opts.ip,
        userAgent: opts.headers.get('User-Agent') || '',
        statusCode: 500,
        responseTimeMs: responseTime,
        errorCode: 'GATEWAY_ERROR',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        allowed: false,
        error: { code: 'GATEWAY_ERROR', message: 'Gateway error', statusCode: 502 },
      };
    }
  }

  /**
   * Get API statistics
   */
  getStats(tenantId?: string, hours = 24): APIStats {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    let filtered = this.requestLog.filter(r => r.timestamp >= since);

    if (tenantId) {
      filtered = filtered.filter(r => r.tenantId === tenantId);
    }

    const successCount = filtered.filter(r => r.statusCode >= 200 && r.statusCode < 400).length;
    const totalResponseTime = filtered.reduce((sum, r) => sum + r.responseTimeMs, 0);

    const requestsByEndpoint: Record<string, number> = {};
    const requestsByApp: Record<string, number> = {};
    const errorsByCode: Record<string, number> = {};

    for (const req of filtered) {
      const key = `${req.method} ${req.path}`;
      requestsByEndpoint[key] = (requestsByEndpoint[key] || 0) + 1;
      requestsByApp[req.app] = (requestsByApp[req.app] || 0) + 1;
      if (req.errorCode) {
        errorsByCode[req.errorCode] = (errorsByCode[req.errorCode] || 0) + 1;
      }
    }

    // Group by hour for time series
    const hourBuckets: Map<number, number> = new Map();
    for (const req of filtered) {
      const hourKey = Math.floor(req.timestamp.getTime() / (60 * 60 * 1000));
      hourBuckets.set(hourKey, (hourBuckets.get(hourKey) || 0) + 1);
    }
    const requestsOverTime = Array.from(hourBuckets.entries())
      .sort(([a], [b]) => a - b)
      .map(([hourKey, count]) => ({
        timestamp: new Date(hourKey * 60 * 60 * 1000),
        count,
      }));

    return {
      totalRequests: filtered.length,
      successRate: filtered.length > 0 ? successCount / filtered.length : 0,
      avgResponseTime: filtered.length > 0 ? totalResponseTime / filtered.length : 0,
      requestsByEndpoint,
      requestsByApp,
      errorsByCode,
      requestsOverTime,
    };
  }

  /**
   * Get API documentation
   */
  getDocumentation(version?: APIVersion): APIEndpoint[] {
    let endpoints = API_REGISTRY;
    if (version) {
      endpoints = endpoints.filter(e => e.version === version);
    }
    return endpoints.filter(e => !e.deprecated);
  }

  /**
   * Get API key manager
   */
  getKeyManager(): APIKeyManager {
    return this.keyManager;
  }

  private logRequest(request: APIRequest): void {
    this.requestLog.push(request);
    // Keep only last 10000 requests in memory
    if (this.requestLog.length > 10000) {
      this.requestLog = this.requestLog.slice(-10000);
    }
  }
}

export default APIGateway;
