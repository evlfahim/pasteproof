import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
import type { PasteEntry } from './index.js';
import type { Task } from './tasks.js';
import { createTask, validateTaskName } from './tasks.js';
import { validateReason } from './reason.js';
import { encryptText, decryptText } from './crypto.js';

const ENC_PREFIX = 'enc:v1:';

export interface EntryFilter {
  reason?: string;
  taskId?: string;
  app?: string;
  since?: string;
  until?: string;
  pinned?: boolean;
  search?: string;
}

interface EntryRow {
  id: string; content: string; kind: string; source_app: string;
  timestamp: string; reason: string; task_id: string | null; pinned: number;
}

function rowToEntry(r: EntryRow, dec: (v: string) => string): PasteEntry {
  const e: PasteEntry = {
    id: r.id, content: dec(r.content), kind: r.kind as PasteEntry['kind'],
    sourceApp: dec(r.source_app), timestamp: r.timestamp, reason: dec(r.reason),
    pinned: r.pinned === 1,
  };
  if (r.task_id) e.taskId = r.task_id;
  return e;
}

export interface RepositoryOptions { path?: string; key?: Buffer }

export class Repository {
  private db: InstanceType<typeof DatabaseSync>;
  private key?: Buffer;

  constructor(pathOrOptions: string | RepositoryOptions = ':memory:') {
    const opts: RepositoryOptions = typeof pathOrOptions === 'string' ? { path: pathOrOptions } : pathOrOptions;
    this.key = opts.key;
    const path = opts.path ?? ':memory:';
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        kind TEXT NOT NULL,
        source_app TEXT NOT NULL DEFAULT 'unknown',
        timestamp TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
        pinned INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_entries_task ON entries(task_id);
      CREATE INDEX IF NOT EXISTS idx_entries_timestamp ON entries(timestamp);
    `);
  }

  private enc(v: string): string {
    if (!this.key || v === '') return v;
    return ENC_PREFIX + encryptText(v, this.key);
  }
  private dec(v: string): string {
    if (!this.key || !v.startsWith(ENC_PREFIX)) return v;
    return decryptText(v.slice(ENC_PREFIX.length), this.key);
  }

  close() { this.db.close(); }

  // ---- tasks ----
  addTask(name: string): Task {
    const task = createTask(name);
    this.db.prepare('INSERT INTO tasks (id, name, created_at) VALUES (?, ?, ?)')
      .run(task.id, task.name, task.createdAt);
    return task;
  }

  getTask(idOrName: string): Task | undefined {
    const row = this.db.prepare('SELECT id, name, created_at FROM tasks WHERE id = ? OR name = ?')
      .get(idOrName, idOrName) as { id: string; name: string; created_at: string } | undefined;
    return row ? { id: row.id, name: row.name, createdAt: row.created_at } : undefined;
  }

  listTasks(): Task[] {
    const rows = this.db.prepare('SELECT id, name, created_at FROM tasks ORDER BY created_at ASC').all() as any[];
    return rows.map(r => ({ id: r.id, name: r.name, createdAt: r.created_at }));
  }

  deleteTask(id: string): boolean {
    const res = this.db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    return res.changes > 0;
  }

  // ---- entries ----
  insertEntry(entry: PasteEntry): PasteEntry {
    this.db.prepare(`INSERT INTO entries (id, content, kind, source_app, timestamp, reason, task_id, pinned)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(entry.id, this.enc(entry.content), entry.kind, this.enc(entry.sourceApp), entry.timestamp, this.enc(entry.reason ?? ''), entry.taskId ?? null, entry.pinned ? 1 : 0);
    return entry;
  }

  getEntry(id: string): PasteEntry | undefined {
    const row = this.db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as EntryRow | undefined;
    return row ? rowToEntry(row, this.dec.bind(this)) : undefined;
  }

  listEntries(filter: EntryFilter = {}): PasteEntry[] {
    const clauses: string[] = [];
    const params: any[] = [];
    if (filter.reason) { clauses.push('reason LIKE ?'); params.push(`%${filter.reason}%`); }
    if (filter.taskId) { clauses.push('task_id = ?'); params.push(filter.taskId); }
    if (filter.app) { clauses.push('source_app LIKE ?'); params.push(`%${filter.app}%`); }
    if (filter.since) { clauses.push('timestamp >= ?'); params.push(filter.since); }
    if (filter.until) { clauses.push('timestamp <= ?'); params.push(filter.until); }
    if (filter.pinned !== undefined) { clauses.push('pinned = ?'); params.push(filter.pinned ? 1 : 0); }
    if (filter.search) { clauses.push('content LIKE ?'); params.push(`%${filter.search}%`); }
    if (this.key) {
      // filter in memory after decrypt (encrypted values aren't LIKE-able)
      const rows = this.db.prepare('SELECT * FROM entries ORDER BY pinned DESC, timestamp DESC').all() as unknown as EntryRow[];
      const dec = this.dec.bind(this);
      let entries = rows.map(r => rowToEntry(r, dec));
      if (filter.reason) entries = entries.filter(e => e.reason.toLowerCase().includes(filter.reason!.toLowerCase()));
      if (filter.taskId) entries = entries.filter(e => e.taskId === filter.taskId);
      if (filter.app) entries = entries.filter(e => e.sourceApp.toLowerCase().includes(filter.app!.toLowerCase()));
      if (filter.since) entries = entries.filter(e => e.timestamp >= filter.since!);
      if (filter.until) entries = entries.filter(e => e.timestamp <= filter.until!);
      if (filter.pinned !== undefined) entries = entries.filter(e => e.pinned === filter.pinned);
      if (filter.search) entries = entries.filter(e => e.content.toLowerCase().includes(filter.search!.toLowerCase()));
      return entries;
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db.prepare(`SELECT * FROM entries ${where} ORDER BY pinned DESC, timestamp DESC`).all(...params) as unknown as EntryRow[];
    return rows.map(r => rowToEntry(r, this.dec.bind(this)));
  }

  updateEntry(id: string, patch: Partial<Pick<PasteEntry, 'reason' | 'taskId' | 'pinned' | 'content'>>): PasteEntry {
    const existing = this.getEntry(id);
    if (!existing) throw new Error(`Entry ${id} not found`);
    const next: PasteEntry = { ...existing };
    if (patch.reason !== undefined) next.reason = validateReason(patch.reason);
    if (patch.content !== undefined) next.content = patch.content;
    if (patch.pinned !== undefined) next.pinned = patch.pinned;
    if (patch.taskId !== undefined) {
      if (patch.taskId === '' || patch.taskId === null) delete next.taskId;
      else {
        const t = this.getTask(patch.taskId);
        if (!t) throw new Error(`Task ${patch.taskId} not found`);
        next.taskId = t.id;
      }
    }
    this.db.prepare('UPDATE entries SET content=?, reason=?, task_id=?, pinned=? WHERE id=?')
      .run(this.enc(next.content), this.enc(next.reason), next.taskId ?? null, next.pinned ? 1 : 0, id);
    return this.getEntry(id)!;
  }

  deleteEntry(id: string): boolean {
    const res = this.db.prepare('DELETE FROM entries WHERE id = ?').run(id);
    return res.changes > 0;
  }
}
