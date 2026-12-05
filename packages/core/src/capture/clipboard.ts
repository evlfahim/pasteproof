import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface ClipboardReader {
  read(): Promise<string | null>;
}

/** Reads the system clipboard via available platform tools (pbpaste, wl-paste, xclip, xsel). */
export class SystemClipboardReader implements ClipboardReader {
  constructor(private readonly tools: string[] = ['pbpaste', 'wl-paste', 'xclip', 'xsel']) {}

  /** Returns true if any supported clipboard tool is installed and runs. */
  async isAvailable(): Promise<boolean> {
    for (const tool of this.tools) {
      try {
        const args = tool === 'xclip' ? ['-selection', 'clipboard', '-t', 'text/plain', '-o']
          : tool === 'xsel' ? ['--clipboard', '--output']
          : [];
        await execFileAsync(tool, args, { timeout: 3000, maxBuffer: 5 * 1024 * 1024 });
        return true;
      } catch { /* try next */ }
    }
    return false;
  }

  async read(): Promise<string | null> {
    for (const tool of this.tools) {
      try {
        const args = tool === 'xclip' ? ['-selection', 'clipboard', '-t', 'text/plain', '-o']
          : tool === 'xsel' ? ['--clipboard', '--output']
          : [];
        const { stdout } = await execFileAsync(tool, args, { timeout: 3000, maxBuffer: 5 * 1024 * 1024 });
        if (typeof stdout === 'string' && stdout.length > 0) return stdout;
        if (tool === 'pbpaste' || tool === 'wl-paste') return stdout ?? null;
      } catch {
        // tool missing or failed; try next
      }
    }
    return null;
  }
}

export class MemoryClipboardReader implements ClipboardReader {
  private value: string | null = null;
  set(v: string | null) { this.value = v; }
  async read() { return this.value; }
}
