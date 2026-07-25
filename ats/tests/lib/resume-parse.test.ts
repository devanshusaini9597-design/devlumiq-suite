import { describe, it, expect } from 'vitest';
import {
  extractEmail,
  extractSkills,
  extractPhone,
  parseResumeText,
} from '@/lib/resume-parse';

describe('resume-parse', () => {
  it('extracts email and skills from raw text', () => {
    const text = `Jane Doe
jane@example.com
+1 (555) 123-4567
Senior engineer with 5 years of experience in React and TypeScript.
Bachelor of Science.`;
    const parsed = parseResumeText(text);
    expect(parsed.email).toBe('jane@example.com');
    expect(parsed.skills).toContain('React');
    expect(parsed.skills).toContain('TypeScript');
    expect(parsed.experience).toBe(5);
    expect(parsed.education).toContain('Bachelor');
  });

  it('extractEmail returns null when missing', () => {
    expect(extractEmail('no mail here')).toBeNull();
  });

  it('extractPhone finds common formats', () => {
    expect(extractPhone('Call 555-123-4567 today')).toMatch(/555/);
  });

  it('extractSkills is case-insensitive', () => {
    expect(extractSkills('expert in PYTHON and docker')).toEqual(
      expect.arrayContaining(['Python', 'Docker']),
    );
  });
});
