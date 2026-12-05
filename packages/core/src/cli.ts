#!/usr/bin/env node
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createEntry } from './index.js';
import { tagEntry } from './reason.js';
import { assignTask } from './tasks.js';
import { Repository } from './repository.js';
import { loadKey } from './crypto.js';
import { exportEntries, type ExportFormat } from './export.js';
import { quickCapture } from './quick-capture.js';
import { SystemClipboardReader } from './capture/clipboard.js';

const DB_PATH = process.env.PASTEPROOF_DB ?? './pasteproof.db';

function openRepo() {
  return new Repository({ path: DB_PATH, key: loadKey(process.env.PASTEPROOF_KEY) });
}

async function resolveTask(repo: Repository, input: string, rl: readline.Interface): Promise<string | undefined> {
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  const existing = repo.getTask(trimmed);
  if (existing) return existing.id;
  const answer = (await rl.question(`Task "${trimmed}" not found. Create it? [y/N] `)).trim().toLowerCase();
  if (answer === 'y' || answer === 'yes') {
    const task = repo.addTask(trimmed);
    console.error(`Created task "${task.name}" (${task.id})`);
    return task.id;
  }
  return undefined;
}

async function exportCmd(args: string[]) {
  const format = (args.find(a => a.startsWith('--format='))?.split('=')[1] ?? 'json') as ExportFormat;
  const positional = args.filter(a => !a.startsWith('--'));
  const target = positional[0];
  if (!target) { console.error('Usage: cli.js export <entryId|taskName> [--format=json|csv|markdown]'); process.exit(1); }
  const repo = openRepo();
  try {
    const entry = repo.getEntry(target);
    if (entry) { console.log(exportEntries([entry], format)); return; }
    const task = repo.getTask(target);
    if (task) { console.log(exportEntries(repo.listEntries({ taskId: task.id }), format, task)); return; }
    console.error(`No entry or task found for "${target}"`);
    process.exit(1);
  } finally { repo.close(); }
}

async function taskCmd(args: string[]) {
  const sub = args[0];
  const repo = openRepo();
  try {
    if (sub === 'list') {
      for (const t of repo.listTasks()) console.log(`${t.id}\t${t.name}\t${t.createdAt}`);
      return;
    }
    if (sub === 'add') {
      const name = args.slice(1).join(' ').trim();
      if (!name) { console.error('Usage: cli.js task add <name>'); process.exit(1); }
      const existing = repo.getTask(name);
      if (existing) { console.log(JSON.stringify(existing, null, 2)); return; }
      const task = repo.addTask(name);
      console.log(JSON.stringify(task, null, 2));
      return;
    }
    console.error('Usage: cli.js task list | cli.js task add <name>');
    process.exit(1);
  } finally { repo.close(); }
}

async function quickCmd() {
  const reader = new SystemClipboardReader();
  if (!(await reader.isAvailable())) {
    console.error('No clipboard tool found. Install one of: pbpaste (macOS), wl-paste (Wayland), xclip or xsel (X11).');
    process.exit(1);
  }
  const content = await reader.read();
  if (!content || !content.trim()) { console.error('Clipboard is empty.'); process.exit(1); }
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    const entry = await quickCapture({
      reader: { read: async () => content },
      prompt: q => rl.question(q),
      sourceApp: 'cli-quick',
    });
    if (!entry) { console.error('Clipboard is empty.'); process.exit(1); }
    const repo = openRepo();
    try {
      const taskInput = (await rl.question('Task (optional, blank to skip): ')).trim();
      if (taskInput) {
        const tid = await resolveTask(repo, taskInput, rl);
        if (tid) entry.taskId = tid;
      }
      repo.insertEntry(entry);
    } finally { repo.close(); }
    console.log(JSON.stringify(entry, null, 2));
  } finally { rl.close(); }
}

async function readPipedLines(): Promise<string[]> {
  const chunks: Buffer[] = [];
  for await (const chunk of stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8').split(/\r?\n/).filter(l => l.length > 0);
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === 'export') return exportCmd(args.slice(1));
  if (args[0] === 'quick') return quickCmd();
  if (args[0] === 'task') return taskCmd(args.slice(1));
  const content = args.join(' ').trim();
  if (!content) {
    console.error('Usage: cli.js <content> | cli.js quick | cli.js task list|add <name> | cli.js export <entryId|taskName> [--format=json|csv|markdown]');
    process.exit(1);
  }
  const repo = openRepo();
  try {
    if (!stdin.isTTY) {
      const lines = await readPipedLines();
      const line = lines[0] ?? '';
      let entry;
      try {
        entry = tagEntry(createEntry({ content, sourceApp: 'cli', reason: '' }), line);
      } catch (err) {
        console.error((err as Error).message);
        process.exit(1);
      }
      const tline = lines[1] ?? '';
      if (tline.trim()) {
        const existing = repo.getTask(tline.trim());
        if (existing) entry.taskId = existing.id;
        else {
          const task = repo.addTask(tline.trim());
          console.error(`Created task "${task.name}" (${task.id})`);
          entry.taskId = task.id;
        }
      }
      repo.insertEntry(entry);
      console.log(JSON.stringify(entry, null, 2));
      return;
    }
    const rl = readline.createInterface({ input: stdin, output: stdout });
    try {
      for (;;) {
        const line = await rl.question('Why was this copied? ');
        try {
          let entry = tagEntry(createEntry({ content, sourceApp: 'cli', reason: '' }), line);
          const tline = await rl.question('Task (optional, blank to skip): ');
          const tid = await resolveTask(repo, tline, rl);
          if (tid) entry = assignTask(entry, tid);
          repo.insertEntry(entry);
          console.log(JSON.stringify(entry, null, 2));
          return;
        } catch (err) {
          console.error((err as Error).message);
        }
      }
    } finally { rl.close(); }
  } finally { repo.close(); }
}
main().catch(err => { console.error(err); process.exit(1); });
