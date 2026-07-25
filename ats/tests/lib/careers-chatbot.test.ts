import { describe, it, expect } from 'vitest';
import { matchFaq, parseCompanyFaq, suggestJobs } from '@/lib/careers-chatbot';

describe('careers-chatbot helpers', () => {
  it('parses company FAQ payloads', () => {
    expect(
      parseCompanyFaq([
        { q: 'Benefits?', a: 'Health + PTO', keywords: ['benefits', 'pto'] },
        { question: 'Bad', answer: '' },
      ]),
    ).toEqual([{ q: 'Benefits?', a: 'Health + PTO', keywords: ['benefits', 'pto'] }]);
  });

  it('matches FAQ by keyword', () => {
    const faq = [{ q: 'Remote?', a: 'Yes, many roles are remote.', keywords: ['remote', 'wfh'] }];
    expect(matchFaq('Do you have remote jobs?', faq)).toContain('remote');
    expect(matchFaq('What is the cafeteria menu?', faq)).toBeNull();
  });

  it('suggests jobs by token overlap', () => {
    const jobs = [
      {
        id: '1',
        title: 'Senior React Engineer',
        department: 'Engineering',
        location: 'Remote',
        type: 'Full-time',
        description: 'Build UI',
        requirements: 'React TypeScript',
      },
      {
        id: '2',
        title: 'Sales Manager',
        department: 'Sales',
        location: 'NYC',
        type: 'Full-time',
        description: 'Close deals',
        requirements: 'CRM',
      },
    ];
    const suggested = suggestJobs(jobs, 'looking for react engineer remote');
    expect(suggested[0].id).toBe('1');
  });
});
