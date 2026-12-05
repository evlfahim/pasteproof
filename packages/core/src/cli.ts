#!/usr/bin/env node
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createEntry } from './index.js';
import { tagEntry } from './reason.js';
import { assignTask } from './tasks.js';

async function main() {
  const content = process.argv.slice(2).join(' ').trim();
  if (!content) {
    console.error('Usage: cli.js <content>  (prompts for the reason)');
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
