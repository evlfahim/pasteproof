import { describe, it, expect } from 'vitest';
import { exportEntries, toCSV, toMarkdown, toJSON, createEntry } from '../src/index.js';
import { MemoryClipboardWriter } from '../src/index.js';

const entries = [
  createEntry({ id: 'a', content: 'hello, world\nline2', sourceApp: 'terminal', reason: 'test', timestamp: '2026-01-01T00:00:00Z' }),
  createEntry({ id: 'b', content: 'https://example.com', sourceApp: 'browser', reason: 'link', timestamp: '2026-01-02T00:00:00Z' }),
];

describe('export', () => {
  it('JSON round-trips', () => {
    const parsed = JSON.parse(toJSON(entries));
    expect(parsed).toHaveLength(2);
    expect(parsed[0].id).toBe('a');
  });
  it('CSV quotes cells with commas/newlines', () => {
    const csv = toCSV(entries);
    expect(csv.split('\n')[0]).toContain('content');
    expect(csv).toContain('"hello, world\nline2"');
  });
  it('Markdown includes reason and content', () => {
    const md = toMarkdown(entries);
    expect(md).toContain('**Why:** test');
    expect(md).toContain('hello, world');
  });
  it('exportEntries dispatches', () => {
    expect(exportEntries(entries, 'json')).toContain('"id"');
    expect(exportEntries(entries, 'csv')).toContain('sourceApp');
    expect(exportEntries(entries, 'markdown')).toContain('# PasteProof export');
  });
  it('MemoryClipboardWriter stores text', async () => {
    const w = new MemoryClipboardWriter();
    expect(await w.write('x')).toBe(true);
    expect(w.value).toBe('x');
  });
});
