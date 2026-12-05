import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/** Best-effort active-window source app detection. */
export async function detectSourceApp(tools: string[] = ['xdotool', 'wmctrl', 'powershell']): Promise<string> {
  for (const tool of tools) {
    try {
      if (tool === 'xdotool') {
        const { stdout } = await execFileAsync('xdotool', ['getactivewindow', 'getwindowname'], { timeout: 2000 });
        const name = stdout.trim();
        if (name) return name;
      } else if (tool === 'wmctrl') {
        const { stdout } = await execFileAsync('wmctrl', ['-lp'], { timeout: 2000 });
        const line = stdout.split('\n').find(l => l.includes('-1')) ?? stdout.split('\n')[0];
        if (line) return line.trim().split(/\s+/).slice(3).join(' ') || 'unknown';
      }
    } catch { /* next */ }
  }
  return process.env.TERM_PROGRAM ?? process.env.DESKTOP_SESSION ?? 'unknown';
}
