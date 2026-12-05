export const CORE_VERSION = '0.1.0';

export interface PasteEntry {
  id: string;
  content: string;
  kind: 'text' | 'url' | 'code';
  sourceApp: string;
  timestamp: string;
  reason: string;
  taskId?: string;
  pinned: boolean;
}

export function classifyContent(content: string): PasteEntry['kind'] {
  const trimmed = content.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'url';
  if (/[{};]|\n/.test(trimmed)) return 'code';
  return 'text';
}

export function createEntry(partial: Omit<PasteEntry, 'id' | 'timestamp' | 'pinned' | 'kind'> & { id?: string; timestamp?: string }): PasteEntry {
  return {
    id: partial.id ?? crypto.randomUUID(),
    timestamp: partial.timestamp ?? new Date().toISOString(),
    pinned: false,
    kind: classifyContent(partial.content),
    ...partial,
  };
}

export { ClipboardCapture } from './capture/capture.js';
export { SystemClipboardReader, MemoryClipboardReader, type ClipboardReader } from './capture/clipboard.js';
export { normalizeContent, isDuplicate } from './capture/normalize.js';
export { detectSourceApp } from './capture/source-app.js';
export { validateReason, tagEntry } from './reason.js';
export { createTask, validateTaskName, addTask, findTask, assignTask, type Task } from './tasks.js';
export { Repository, type EntryFilter } from './repository.js';
export { toJSON, toCSV, toMarkdown, exportEntries, type ExportFormat } from './export.js';
export { SystemClipboardWriter, MemoryClipboardWriter } from './paste-back.js';
export { generateKey, loadKey, encryptText, decryptText } from './crypto.js';
export { checkPrivacy, type PrivacyReport } from './privacy.js';
export { quickCapture, type QuickCaptureOptions } from './quick-capture.js';
