import { describe, it, expect } from 'vitest';
import {
  applyBlindScreening,
  blindLabel,
  shouldBlindScreen,
} from '@/lib/blind-screening';

describe('blind-screening', () => {
  it('masks PII when enabled', () => {
    const masked = applyBlindScreening(
      {
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        phone: '+15551234567',
        linkedInUrl: 'https://linkedin.com/in/ada',
        currentCompany: 'Analytical Engines',
      },
      true,
    );
    expect(masked.name).toBe('Candidate');
    expect(masked.email).toBe('hidden@blind.local');
    expect(masked.phone).toBeNull();
    expect(masked.linkedInUrl).toBeNull();
    expect(masked.currentCompany).toBeNull();
  });

  it('leaves data intact when disabled', () => {
    const c = { name: 'Ada', email: 'ada@example.com' };
    expect(applyBlindScreening(c, false)).toEqual(c);
  });

  it('labels candidates alphabetically', () => {
    expect(blindLabel(0)).toBe('Candidate A');
    expect(blindLabel(1)).toBe('Candidate B');
  });

  it('does not blind ADMIN / SUPER_ADMIN', () => {
    expect(shouldBlindScreen('ADMIN', true)).toBe(false);
    expect(shouldBlindScreen('SUPER_ADMIN', true)).toBe(false);
    expect(shouldBlindScreen('RECRUITER', true)).toBe(true);
    expect(shouldBlindScreen('RECRUITER', false)).toBe(false);
  });
});
