import { describe, it, expect } from 'vitest';
import { validateReason, tagEntry, createEntry } from '../src/index.js';

describe('reason', () => {
  it('rejects empty/blank reasons', () => {
    expect(() => validateReason('')).toThrow(/required/);
    expect(() => validateReason('   ')).toThrow(/required/);
    expect(() => validateReason(undefined)).toThrow();
  });
  it('trims and accepts valid reason', () => {
    expect(validateReason('  fix login bug  ')).toBe('fix login bug');
  });
  it('tags an entry immutably', () => {
    const e = createEntry({ content: 'x', sourceApp: 'app', reason: '' });
    const t = tagEntry(e, '  needed for PR  ');
    expect(t.reason).toBe('needed for PR');
    expect(e.reason).toBe('');
    expect(t.id).toBe(e.id);
  });
});
