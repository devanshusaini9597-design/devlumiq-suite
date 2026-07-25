import { describe, it, expect } from 'vitest';
import { applyTemplateVars, htmlToPlainShort, resolveChannelBody } from '@/lib/short-templates';

describe('short-templates', () => {
  it('strips html to short plain text', () => {
    expect(htmlToPlainShort('<p>Hello <b>world</b></p>', 20)).toBe('Hello world');
  });

  it('resolves SMS body from smsBody or fallback', () => {
    expect(
      resolveChannelBody({ body: '<p>Long email</p>', smsBody: 'Short SMS' }, 'SMS'),
    ).toBe('Short SMS');
    expect(resolveChannelBody({ body: '<p>Hi there</p>' }, 'SMS')).toBe('Hi there');
  });

  it('applies template vars', () => {
    expect(applyTemplateVars('Hi {{name}}', { name: 'Ada' })).toBe('Hi Ada');
  });
});
