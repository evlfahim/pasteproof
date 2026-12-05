import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createEntry, tagEntry, Repository, exportEntries, SystemClipboardWriter, loadKey } from '@pasteproof/core';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);

const defaultDb = path.resolve(root, '..', '..', 'pasteproof.db');
const repo = new Repository({ path: process.env.PASTEPROOF_DB ?? defaultDb, key: loadKey(process.env.PASTEPROOF_KEY) });
const writer = new SystemClipboardWriter();

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
async function readBody(req) { let b = ''; for await (const c of req) b += c; return b; }

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://localhost:${port}`);
    const p = url.pathname;

    if (p === '/api/health') return send(res, 200, { ok: true, app: 'pasteproof' });

    if (p === '/api/tasks' && req.method === 'GET') return send(res, 200, repo.listTasks());

    if (p === '/api/tasks' && req.method === 'POST') {
      try {
        const { name } = JSON.parse(await readBody(req) || '{}');
        return send(res, 200, repo.addTask(String(name ?? '')));
      } catch (err) { return send(res, 400, { error: err.message }); }
    }

    if (p === '/api/entries' && req.method === 'GET') {
      const filter = {};
      for (const k of ['reason', 'app', 'since', 'until', 'search']) {
        const v = url.searchParams.get(k); if (v) filter[k] = v;
      }
      const task = url.searchParams.get('task');
      if (task) {
        const t = repo.getTask(task);
        if (!t) return send(res, 404, { error: 'task not found' });
        filter.taskId = t.id;
      }
      const pinned = url.searchParams.get('pinned');
      if (pinned === 'true' || pinned === 'false') filter.pinned = pinned === 'true';
      return send(res, 200, repo.listEntries(filter));
    }

    if (p === '/api/entries' && req.method === 'POST') {
      try {
        const { content, reason, sourceApp, taskId } = JSON.parse(await readBody(req) || '{}');
        let entry = tagEntry(createEntry({ content: String(content ?? ''), sourceApp: String(sourceApp ?? 'web'), reason: '' }), String(reason ?? ''));
        if (taskId) {
          const t = repo.getTask(String(taskId));
          if (!t) return send(res, 400, { error: 'task not found' });
          entry = { ...entry, taskId: t.id };
        }
        return send(res, 200, repo.insertEntry(entry));
      } catch (err) { return send(res, 400, { error: err.message }); }
    }

    if (p.startsWith('/api/entries/') && req.method === 'PATCH') {
      const id = p.split('/').pop();
      try {
        const patch = JSON.parse(await readBody(req) || '{}');
        return send(res, 200, repo.updateEntry(id, patch));
      } catch (err) { return send(res, 400, { error: err.message }); }
    }

    if (p.startsWith('/api/entries/') && req.method === 'DELETE') {
      const id = p.split('/').pop();
      return send(res, 200, { deleted: repo.deleteEntry(id) });
    }

    if (p === '/api/export' && req.method === 'GET') {
      const format = url.searchParams.get('format') ?? 'json';
      const id = url.searchParams.get('id');
      const task = url.searchParams.get('task');
      try {
        if (id) {
          const e = repo.getEntry(id);
          if (!e) return send(res, 404, { error: 'not found' });
          return send(res, 200, exportEntries([e], format), 'text/plain');
        }
        if (task) {
          const t = repo.getTask(task);
          if (!t) return send(res, 404, { error: 'not found' });
          return send(res, 200, exportEntries(repo.listEntries({ taskId: t.id }), format, t), 'text/plain');
        }
        return send(res, 400, { error: 'id or task required' });
      } catch (err) { return send(res, 400, { error: err.message }); }
    }

    if (p === '/api/paste' && req.method === 'POST') {
      try {
        const { content, id } = JSON.parse(await readBody(req) || '{}');
        let text = content;
        if (id) { const e = repo.getEntry(id); if (!e) return send(res, 404, { error: 'not found' }); text = e.content; }
        const ok = await writer.write(String(text ?? ''));
        return send(res, 200, { ok });
      } catch (err) { return send(res, 400, { error: err.message }); }
    }

    const file = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
    const resolved = path.resolve(root, file);
    if (!resolved.startsWith(root + path.sep) && resolved !== root) {
      res.writeHead(403); res.end('forbidden'); return;
    }
    const body = await readFile(resolved);
    const ext = path.extname(file);
    const type = ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
server.listen(port, '127.0.0.1', () => console.log(`PasteProof web UI on http://127.0.0.1:${port}`));
