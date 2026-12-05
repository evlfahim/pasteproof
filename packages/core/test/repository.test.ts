import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Repository } from '../src/repository.js';
import { createEntry } from '../src/index.js';

describe('Repository', () => {
  let repo: Repository;
  beforeEach(() => { repo = new Repository(':memory:'); });
  afterEach(() => repo.close());

  it('adds and lists tasks with dedupe', () => {
    const t = repo.addTask('fix-login-bug');
    expect(t.name).toBe('fix-login-bug');
    expect(() => repo.addTask('fix-login-bug')).toThrow();
    expect(repo.listTasks()).toHaveLength(1);
    expect(repo.getTask('fix-login-bug')?.id).toBe(t.id);
  });

  it('inserts and retrieves entries', () => {
    const e = createEntry({ content: 'hello world', sourceApp: 'editor', reason: 'testing' });
    repo.insertEntry(e);
    const got = repo.getEntry(e.id);
    expect(got?.content).toBe('hello world');
    expect(got?.kind).toBe('text');
  });

  it('filters entries by task, app, search, pinned', () => {
    const t = repo.addTask('proj');
    const a = createEntry({ content: 'alpha snippet', sourceApp: 'chrome', reason: 'r1' });
    const b = createEntry({ content: 'beta snippet', sourceApp: 'terminal', reason: 'r2' });
    repo.insertEntry(a); repo.insertEntry(b);
    repo.updateEntry(a.id, { taskId: t.id, pinned: true });
    expect(repo.listEntries({ taskId: t.id })).toHaveLength(1);
    expect(repo.listEntries({ app: 'chrome' })).toHaveLength(1);
    expect(repo.listEntries({ search: 'beta' })).toHaveLength(1);
    expect(repo.listEntries({ pinned: true })).toHaveLength(1);
    expect(repo.listEntries({ reason: 'r2' })).toHaveLength(1);
  });

  it('updates reason/task/pinned and enforces reason', () => {
    const e = createEntry({ content: 'x', sourceApp: 'a', reason: 'orig' });
    repo.insertEntry(e);
    expect(() => repo.updateEntry(e.id, { reason: '  ' })).toThrow();
    const t = repo.addTask('t1');
    const updated = repo.updateEntry(e.id, { reason: 'why', taskId: t.id, pinned: true });
    expect(updated.reason).toBe('why');
    expect(updated.taskId).toBe(t.id);
    expect(updated.pinned).toBe(true);
    expect(() => repo.updateEntry(e.id, { taskId: 'nonexistent' })).toThrow();
  });

  it('deletes entries and tasks', () => {
    const e = createEntry({ content: 'x', sourceApp: 'a', reason: 'r' });
    repo.insertEntry(e);
    expect(repo.deleteEntry(e.id)).toBe(true);
    expect(repo.getEntry(e.id)).toBeUndefined();
    const t = repo.addTask('temp');
    expect(repo.deleteTask(t.id)).toBe(true);
  });
});
