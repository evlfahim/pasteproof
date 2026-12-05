import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createEntry, tagEntry, addTask, assignTask, findTask, exportEntries, Repository, SystemClipboardWriter } from '@pasteproof/core';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);

const tasks = [];
const repo = new Repository(process.env.PASTEPROOF_DB ?? ':memory:');
const writer = new SystemClipboardWriter();
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://localhost:${port}`);
    if (url.pathname === '/api/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, app: 'pasteproof' }));
      return;
    }
    if (url.pathname === '/api/tasks' && req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(tasks));
      return;
    }
    if (url.pathname === '/api/tasks' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      try {
        const { name } = JSON.parse(body || '{}');
        const r = addTask(tasks, String(name ?? ''));
        tasks.length = 0; tasks.push(...r.tasks);
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(r.task));
      } catch (err) {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }
    if (url.pathname === '/api/tag' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      const { content, reason, sourceApp, taskId } = JSON.parse(body || '{}');
      try {
        let entry = tagEntry(createEntry({ content: String(content ?? ''), sourceApp: String(sourceApp ?? 'web'), reason: '' }), String(reason ?? ''));
        if (taskId) { const t = findTask(tasks, String(taskId)); entry = assignTask(entry, t ? t.id : String(taskId)); }
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(entry));
      } catch (err) {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }
    if (url.pathname === '/api/export' && req.method === 'GET') {
      const format = url.searchParams.get('format') ?? 'json';
      const id = url.searchParams.get('id');
      const task = url.searchParams.get('task');
      try {
        if (id) {
          const e = repo.getEntry(id);
          if (!e) { res.writeHead(404); res.end('not found'); return; }
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(exportEntries([e], format));
          return;
        }
        if (task) {
          const t = repo.getTask(task);
          if (!t) { res.writeHead(404); res.end('not found'); return; }
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(exportEntries(repo.listEntries({ taskId: t.id }), format, t));
          return;
        }
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'id or task required' }));
        return;
      } catch (err) {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
        return;
      }
    }
    if (url.pathname === '/api/paste' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      try {
        const { content } = JSON.parse(body || '{}');
        const ok = await writer.write(String(content ?? ''));
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ ok }));
      } catch (err) {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }
    const file = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
    const body = await readFile(path.join(root, file));
    const ext = path.extname(file);
    const type = ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
server.listen(port, '127.0.0.1', () => console.log(`PasteProof web UI on http://127.0.0.1:${port}`));
