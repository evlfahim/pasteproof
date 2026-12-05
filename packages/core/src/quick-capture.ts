import { createEntry, type PasteEntry } from './index.js';
import { tagEntry } from './reason.js';
import type { ClipboardReader } from './capture/clipboard.js';

export interface QuickCaptureOptions {
  reader: ClipboardReader;
  prompt: (question: string) => Promise<string>;
  sourceApp?: string;
  taskId?: string;
}

/**
 * Keyboard-first quick capture: read clipboard, require a reason, return a tagged entry.
 * Returns null when the clipboard is empty.
 */
export async function quickCapture(opts: QuickCaptureOptions): Promise<PasteEntry | null> {
  const content = await opts.reader.read();
  if (!content || !content.trim()) return null;
  const reason = await opts.prompt('Why was this copied? ');
  let entry = tagEntry(createEntry({ content, sourceApp: opts.sourceApp ?? 'clipboard', reason: '' }), reason);
  if (opts.taskId) entry = { ...entry, taskId: opts.taskId };
  return entry;
}
