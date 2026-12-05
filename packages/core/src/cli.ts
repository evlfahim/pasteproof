#!/usr/bin/env node
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createEntry } from './index.js';
import { tagEntry } from './reason.js';
import { assignTask } from './tasks.js';
import { Repository } from './repository.js';
import { loadKey } from './crypto.js';
import { exportEntries, type ExportFormat } from './export.js';

const DB_PATH = process.env.PASTEPROOF_DB ?? './pasteproof.db';

async function exportCmd(args: string[]) {
  const format = (args.find(a => a.startsWith('--format='))?.split('=')[1] ?? 'json') as ExportFormat;
  const positional = args.filter(a => !a.startsWith('--'));
  const target = positional[0];
  if (!target) { console.error('Usage: cli.js export <entryId|taskName> [--format=json|csv|markdown]'); process.exit(1); }
  const repo = new Repository({ path: DB_PATH, key: loadKey(process.env.PASTEPROOF_KEY) });
  try {
    const entry = repo.getEntry(target);
    if (entry) { console.log(exportEntries([entry], format)); return; }
    const task = repo.getTask(target);
    if (task) { console.log(exportEntries(repo.listEntries({ taskId: task.id }), format, task)); return; }
    console.error(`No entry or task found for "${target}"`);
    process.exit(1);
  } finally { repo.close(); }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === 'export') return exportCmd(args.slice(1));
  const content = args.join(' ').trim();
  if (!content) {
    console.error('Usage: cli.js <content> | cli.js export <entryId|taskName> [--format=json|csv|markdown]');
    process.exit(1);
  }
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    stdout.write('Why was this copied? ');
    for await (const line of rl) {
      try {
        let entry = tagEntry(createEntry({ content, sourceApp: 'cli', reason: '' }), line);
        stdout.write('Task (optional, blank to skip): ');
        for await (const tline of rl) {
          const tid = tline.trim();
          if (tid) entry = assignTask(entry, tid);
          break;
        }
        console.log(JSON.stringify(entry, null, 2));
        return;
      } catch (err) {
        console.error((err as Error).message);
      }
    }
    console.error('Reason is required: why was this copied?');
    process.exit(1);
  } finally {
    rl.close();
  }
}
main().catch(err => { console.error(err); process.exit(1); });
