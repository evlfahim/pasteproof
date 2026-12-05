import { createEntry, classifyContent, type PasteEntry } from '../index.js';
import type { ClipboardReader } from './clipboard.js';
import { normalizeContent, isDuplicate } from './normalize.js';

export interface CaptureOptions {
  reader: ClipboardReader;
  sourceApp?: string;
  reason?: string;
  onEntry?: (entry: PasteEntry) => void;
}

export class ClipboardCapture {
  private lastContent: string | null = null;
  private lastSourceApp: string;

  constructor(private readonly opts: CaptureOptions) {
    this.lastSourceApp = opts.sourceApp ?? 'unknown';
  }

  setSourceApp(app: string) { this.lastSourceApp = app; }

  /** Poll once; returns a new entry if clipboard changed, else null. */
  async poll(): Promise<PasteEntry | null> {
    const raw = await this.opts.reader.read();
    if (raw === null) return null;
    const content = normalizeContent(raw);
    if (!content) return null;
    if (isDuplicate(content, this.lastContent)) return null;
    this.lastContent = content;
    const entry = createEntry({
      content,
      sourceApp: this.lastSourceApp,
      reason: this.opts.reason ?? '',
    });
    this.opts.onEntry?.(entry);
    return entry;
  }

  /** Poll on an interval; returns a stop function. */
  start(intervalMs = 1000): () => void {
    const timer = setInterval(() => { void this.poll().catch(() => {}); }, intervalMs);
    timer.unref?.();
    return () => clearInterval(timer);
  }
}

export { classifyContent };
