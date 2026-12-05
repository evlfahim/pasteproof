import { describe, it, expect } from 'vitest';
import { ClipboardCapture } from '../src/capture/capture.js';
import { MemoryClipboardReader } from '../src/capture/clipboard.js';
import { normalizeContent, isDuplicate } from '../src/capture/normalize.js';

describe('normalize', () => {
  it('normalizes line endings and trims', () => {
    expect(normalizeContent('a\r\nb\rc')).toBe('a\nb\nc');
  });
  it('detects duplicates after normalization', () => {
    expect(isDuplicate('a\r\nb', 'a\nb')).toBe(true);
    expect(isDuplicate('a', 'b')).toBe(false);
  });
});

describe('ClipboardCapture', () => {
  it('creates entry on change and skips duplicates', async () => {
    const reader = new MemoryClipboardReader();
    const cap = new ClipboardCapture({ reader, sourceApp: 'test-app', reason: 'testing' });
    reader.set('hello');
    const e1 = await cap.poll();
    expect(e1).not.toBeNull();
    expect(e1!.sourceApp).toBe('test-app');
    expect(e1!.kind).toBe('text');
    expect(await cap.poll()).toBeNull();
    reader.set('hello');
    expect(await cap.poll()).toBeNull();
    reader.set('https://example.com');
    const e2 = await cap.poll();
    expect(e2!.kind).toBe('url');
  });
  it('returns null for empty clipboard', async () => {
    const reader = new MemoryClipboardReader();
    reader.set('   ');
    const cap = new ClipboardCapture({ reader });
    expect(await cap.poll()).toBeNull();
  });
  it('fires onEntry callback', async () => {
    const reader = new MemoryClipboardReader();
    let fired = 0;
    const cap = new ClipboardCapture({ reader, onEntry: () => fired++ });
    reader.set('x');
    await cap.poll();
    expect(fired).toBe(1);
  });
});
