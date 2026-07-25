import { describe, it, expect } from 'vitest';
import { formatRecallTranscript } from '@/lib/meeting-bot';

describe('formatRecallTranscript', () => {
  it('formats segment array with participant names', () => {
    const { rawTranscript, speakers } = formatRecallTranscript([
      { participant: { name: 'Ada' }, text: 'Hello there' },
      { participant: { name: 'Bob' }, words: [{ text: 'Hi' }, { text: 'Ada' }] },
    ]);
    expect(rawTranscript).toContain('Ada: Hello there');
    expect(rawTranscript).toContain('Bob: Hi Ada');
    expect(speakers).toHaveLength(2);
  });

  it('handles results wrapper', () => {
    const { rawTranscript } = formatRecallTranscript({
      results: [{ participant: { name: 'A' }, text: 'Ok' }],
    });
    expect(rawTranscript).toBe('A: Ok');
  });
});
