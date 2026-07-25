import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/auth', () => ({
  getSession: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    company: { findUnique: vi.fn().mockResolvedValue({ isDemo: false }) },
  },
}));

describe('GET /api/auth/session', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it('returns user:null when no session', async () => {
    const { getSession } = await import('@/lib/auth');
    (getSession as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    const { GET } = await import('@/app/api/auth/session/route');
    const res = await GET({} as any);
    const data = await res.json();
    expect(data.user).toBeNull();
  });

  it('returns user when session is valid', async () => {
    const { getSession } = await import('@/lib/auth');
    (getSession as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'u1',
      email: 'admin@demo.devlumiq.com',
      name: 'Admin',
      role: 'ADMIN',
      organizationId: 'org1',
    });
    const { GET } = await import('@/app/api/auth/session/route');
    const res = await GET({} as any);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.user.email).toBe('admin@demo.devlumiq.com');
    expect(data.user.organizationId).toBe('org1');
  });
});
