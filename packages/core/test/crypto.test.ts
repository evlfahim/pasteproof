import { describe, it, expect } from 'vitest';
import { generateKey, loadKey, encryptText, decryptText } from '../src/crypto.js';
import { Repository } from '../src/repository.js';
import { createEntry } from '../src/index.js';
import { checkPrivacy } from '../src/privacy.js';

describe('crypto', () => {
  it('round-trips text', () => {
    const key = generateKey();
    const ct = encryptText('hello world', key);
    expect(ct).not.toContain('hello');
    expect(decryptText(ct, key)).toBe('hello world');
  });
  it('loadKey parses hex and base64', () => {
    const key = generateKey();
    expect(loadKey(key.toString('hex'))!.equals(key)).toBe(true);
    expect(loadKey(key.toString('base64'))!.equals(key)).toBe(true);
  });
  it('rejects bad key', () => {
    expect(() => loadKey('nope')).toThrow();
  });
});

describe('encrypted repository', () => {
  it('stores encrypted and reads back', () => {
    const key = generateKey();
    const repo = new Repository({ path: ':memory:', key });
    const e = createEntry({ content: 'secret content', sourceApp: 'myapp', reason: 'why' });
    repo.insertEntry(e);
    const got = repo.getEntry(e.id)!;
    expect(got.content).toBe('secret content');
    expect(got.sourceApp).toBe('myapp');
    expect(got.reason).toBe('why');
    // raw DB value is encrypted
    const raw = (repo as any).db.prepare('SELECT content FROM entries WHERE id=?').get(e.id);
    expect(raw.content).not.toContain('secret');
    expect(raw.content.startsWith('enc:v1:')).toBe(true);
    repo.close();
  });
  it('filters work when encrypted', () => {
    const key = generateKey();
    const repo = new Repository({ path: ':memory:', key });
    repo.insertEntry(createEntry({ content: 'alpha', sourceApp: 'a', reason: 'r1' }));
    repo.insertEntry(createEntry({ content: 'beta', sourceApp: 'b', reason: 'r2' }));
    expect(repo.listEntries({ search: 'alpha' })).toHaveLength(1);
    expect(repo.listEntries({ reason: 'r2' })).toHaveLength(1);
    repo.close();
  });
});

describe('privacy check', () => {
  it('core source has no network calls', () => {
    const report = checkPrivacy();
    expect(report.violations).toEqual([]);
    expect(report.ok).toBe(true);
  });
});
