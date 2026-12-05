import { describe, it, expect } from 'vitest';
import { CORE_VERSION, classifyContent, createEntry } from '../src/index.js';

describe('core smoke test', () => {
  it('exports version', () => expect(CORE_VERSION).toBe('0.1.0'));
  it('classifies urls', () => expect(classifyContent('https://example.com')).toBe('url'));
  it('classifies code', () => expect(classifyContent('const a = 1;\nconsole.log(a);')).toBe('code'));
  it('classifies text', () => expect(classifyContent('hello world')).toBe('text'));
  it('creates entry', () => {
    const e = createEntry({ content: 'hi', sourceApp: 'test', reason: 'testing' });
    expect(e.id).toBeTruthy();
    expect(e.kind).toBe('text');
    expect(e.pinned).toBe(false);
  });
});
