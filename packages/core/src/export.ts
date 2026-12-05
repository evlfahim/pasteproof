import type { PasteEntry } from './index.js';
import type { Task } from './tasks.js';

export function toJSON(entries: PasteEntry[]): string {
  return JSON.stringify(entries, null, 2);
}

function csvCell(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(entries: PasteEntry[]): string {
  const header = ['id', 'timestamp', 'kind', 'sourceApp', 'reason', 'taskId', 'pinned', 'content'];
  const lines = [header.join(',')];
  for (const e of entries) {
    lines.push([e.id, e.timestamp, e.kind, e.sourceApp, e.reason, e.taskId ?? '', e.pinned ? 'true' : 'false', e.content].map(csvCell).join(','));
  }
  return lines.join('\n') + '\n';
}

export function toMarkdown(entries: PasteEntry[], task?: Task): string {
  const title = task ? `# Task: ${task.name}` : '# PasteProof export';
  const lines = [title, ''];
  if (task) lines.push(`Task id: \`${task.id}\` — created ${task.createdAt}`, '');
  if (entries.length === 0) { lines.push('_No entries._'); return lines.join('\n') + '\n'; }
  for (const e of entries) {
    lines.push(`## ${e.timestamp} — ${e.kind} (${e.sourceApp})`);
    lines.push('');
    lines.push(`**Why:** ${e.reason}`);
    if (e.taskId) lines.push(`**Task:** \`${e.taskId}\``);
    if (e.pinned) lines.push('**Pinned:** yes');
    lines.push('');
    lines.push('```');
    lines.push(e.content);
    lines.push('```');
    lines.push('');
  }
  return lines.join('\n');
}

export type ExportFormat = 'json' | 'markdown' | 'csv';

export function exportEntries(entries: PasteEntry[], format: ExportFormat, task?: Task): string {
  switch (format) {
    case 'json': return toJSON(entries);
    case 'csv': return toCSV(entries);
    case 'markdown': return toMarkdown(entries, task);
    default: throw new Error(`Unknown export format: ${format}`);
  }
}
