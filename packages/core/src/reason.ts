import type { PasteEntry } from './index.js';

export function validateReason(reason: unknown): string {
  if (typeof reason !== 'string') throw new Error('Reason must be a string');
  const trimmed = reason.trim();
  if (!trimmed) throw new Error('Reason is required: why was this copied?');
  return trimmed;
}

export function tagEntry(entry: PasteEntry, reason: string): PasteEntry {
  return { ...entry, reason: validateReason(reason) };
}
