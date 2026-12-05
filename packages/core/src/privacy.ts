import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface PrivacyReport {
  ok: boolean;
  violations: { file: string; line: number; text: string }[];
  scanned: number;
}

const NETWORK_PATTERNS = [
  /\bfrom\s+['"]node:(http|https|net|tls|dns|dgram|http2)['"]/,
  /\brequire\(\s*['"]node:(http|https|net|tls|dns|dgram|http2)['"]/,
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bWebSocket\b/,
];

function walk(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { if (name !== 'node_modules' && name !== 'dist' && name !== '.git') walk(p, out); }
    else if (/\.(ts|js)$/.test(name)) out.push(p);
  }
}

/** Scan core source for network usage. Throws nothing; returns report. */
export function checkPrivacy(srcDir?: string): PrivacyReport {
  const dir = srcDir ?? path.dirname(fileURLToPath(import.meta.url));
  const files: string[] = [];
  walk(dir, files);
  const violations: PrivacyReport['violations'] = [];
  for (const f of files) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((text, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(text)) return;
      if (NETWORK_PATTERNS.some(p => p.test(text))) {
        violations.push({ file: f, line: i + 1, text: text.trim() });
      }
    });
  }
  return { ok: violations.length === 0, violations, scanned: files.length };
}
