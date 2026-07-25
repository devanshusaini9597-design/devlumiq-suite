import { describe, it, expect, vi, afterEach } from 'vitest';
import { logger } from '@/lib/logger';

describe('logger', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('emits JSON lines with level and msg', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    logger.info('test.event', { organizationId: 'org_1' });
    expect(spy).toHaveBeenCalled();
    const line = String(spy.mock.calls[0][0]);
    const parsed = JSON.parse(line);
    expect(parsed.level).toBe('info');
    expect(parsed.msg).toBe('test.event');
    expect(parsed.organizationId).toBe('org_1');
    expect(parsed.service).toBe('ats');
  });
});
