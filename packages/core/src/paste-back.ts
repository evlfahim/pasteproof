import { spawn } from 'node:child_process';

function runWithInput(cmd: string, args: string[], input: string, timeoutMs = 3000): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ['pipe', 'ignore', 'ignore'] });
    const timer = setTimeout(() => { child.kill(); reject(new Error('timeout')); }, timeoutMs);
    child.on('error', err => { clearTimeout(timer); reject(err); });
    child.on('close', code => {
      clearTimeout(timer);
      if (code === 0) resolve(); else reject(new Error(`exit ${code}`));
    });
    child.stdin.on('error', () => {});
    child.stdin.write(input);
    child.stdin.end();
  });
}

/** Writes text to the system clipboard via available platform tools. */
export class SystemClipboardWriter {
  constructor(private readonly tools: string[] = ['pbcopy', 'wl-copy', 'xclip', 'xsel']) {}

  async write(text: string): Promise<boolean> {
    for (const tool of this.tools) {
      try {
        const args = tool === 'xclip' ? ['-selection', 'clipboard', '-t', 'text/plain']
          : tool === 'xsel' ? ['--clipboard', '--input']
          : [];
        await runWithInput(tool, args, text);
        return true;
      } catch { /* try next */ }
    }
    return false;
  }
}

export class MemoryClipboardWriter {
  value: string | null = null;
  async write(text: string): Promise<boolean> { this.value = text; return true; }
}
