import { describe, it, expect } from 'vitest';
import { quickCapture } from '../src/quick-capture.js';
import { MemoryClipboardReader } from '../src/capture/clipboard.js';

describe('quickCapture', () => {
  it('returns null on empty clipboard', async () => {
    const r = new MemoryClipboardReader();
    r.set(null);
    const out = await quickCapture({ reader: r, prompt: async () => { throw new Error('should not prompt'); } });
    expect(out).toBeNull();
  });
  it('captures clipboard with required reason', async () => {
    const r = new MemoryClipboardReader();
    r.set('https://example.com/x');
    const out = await quickCapture({ reader: r, prompt: async () => '  check docs  ' });
    expect(out).not.toBeNull();
    expect(out!.content).toBe('https://example.com/x');
    expect(out!.kind).toBe('url');
    expect(out!.reason).toBe('check docs');
  });
  it('rejects blank reason', async () => {
    const r = new MemoryClipboardReader();
    r.set('hello');
    await expect(quickCapture({ reader: r, prompt: async () => '   ' })).rejects.toThrow(/Reason/);
  });
  it('attaches taskId when provided', async () => {
    const r = new MemoryClipboardReader();
    r.set('code');
    const out = await quickCapture({ reader: r, prompt: async () => 'why', taskId: 't1' });
    expect(out!.taskId).toBe('t1');
  });
});
