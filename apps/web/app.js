const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function api(path, opts) {
  const res = await fetch(path, opts);
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`);
  return data;
}

async function refreshTasks() {
  const list = await api('/api/tasks');
  $('task-list').innerHTML = list.map(t => `<option value="${esc(t.name)}">`).join('');
}

function filters() {
  const q = new URLSearchParams();
  const s = $('f-search').value.trim(); if (s) q.set('search', s);
  const r = $('f-reason').value.trim(); if (r) q.set('reason', r);
  const a = $('f-app').value.trim(); if (a) q.set('app', a);
  const t = $('f-task').value.trim(); if (t) q.set('task', t);
  const since = $('f-since').value; if (since) q.set('since', since + 'T00:00:00.000Z');
  const until = $('f-until').value; if (until) q.set('until', until + 'T23:59:59.999Z');
  if ($('f-pinned').checked) q.set('pinned', 'true');
  return q.toString();
}

async function loadEntries() {
  const q = filters();
  const list = await api('/api/entries' + (q ? '?' + q : ''));
  $('count').textContent = `(${list.length})`;
  $('entries').innerHTML = list.length ? list.map(e => `
    <article class="entry ${e.pinned ? 'pinned' : ''}" data-id="${esc(e.id)}">
      <div class="entry-head">
        <span class="kind">${esc(e.kind)}</span>
        <span class="app">${esc(e.sourceApp)}</span>
        <time>${esc(e.timestamp)}</time>
        ${e.taskId ? `<span class="task">${esc(e.taskId)}</span>` : ''}
      </div>
      <pre class="content">${esc(e.content)}</pre>
      <div class="reason"><strong>Why:</strong> ${esc(e.reason)}</div>
      <div class="actions">
        <button data-act="pin">${e.pinned ? 'Unpin' : 'Pin'}</button>
        <button data-act="paste">Paste</button>
        <button data-act="export">Export</button>
        <button data-act="delete" class="danger">Delete</button>
      </div>
    </article>`).join('') : '<p class="empty">No entries match.</p>';
}

$('tag-form').addEventListener('submit', async e => {
  e.preventDefault();
  $('form-status').textContent = '';
  try {
    await api('/api/entries', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: $('content').value, reason: $('reason').value, taskId: $('task').value || undefined }) });
    $('content').value = ''; $('reason').value = ''; $('task').value = '';
    $('form-status').textContent = 'Entry saved.';
    await loadEntries();
  } catch (err) { $('form-status').textContent = `Error: ${err.message}`; }
});

$('add-task').addEventListener('click', async () => {
  try {
    const d = await api('/api/tasks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('new-task').value }) });
    $('new-task').value = ''; $('task').value = d.name;
    await refreshTasks();
  } catch (err) { alert(err.message); }
});

$('filter-form').addEventListener('submit', e => { e.preventDefault(); loadEntries(); });
$('f-clear').addEventListener('click', () => { $('filter-form').reset(); loadEntries(); });

$('entries').addEventListener('click', async e => {
  const btn = e.target.closest('button[data-act]'); if (!btn) return;
  const id = btn.closest('.entry').dataset.id;
  const act = btn.dataset.act;
  try {
    if (act === 'pin') {
      const list = await api('/api/entries'); const cur = list.find(x => x.id === id);
      await api(`/api/entries/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pinned: !cur.pinned }) });
      await loadEntries();
    } else if (act === 'paste') {
      const d = await api('/api/paste', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
      btn.textContent = d.ok ? 'Copied ✓' : 'No clipboard tool';
      setTimeout(() => { btn.textContent = 'Paste'; }, 1500);
    } else if (act === 'export') {
      const fmt = prompt('Export format (json/csv/markdown):', 'markdown') || 'markdown';
      const text = await api(`/api/export?id=${encodeURIComponent(id)}&format=${encodeURIComponent(fmt)}`);
      const blob = new Blob([text], { type: 'text/plain' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pasteproof-${id.slice(0,8)}.${fmt === 'markdown' ? 'md' : fmt}`; a.click();
    } else if (act === 'delete') {
      if (!confirm('Delete this entry?')) return;
      await api(`/api/entries/${id}`, { method: 'DELETE' });
      await loadEntries();
    }
  } catch (err) { alert(err.message); }
});

fetch('/api/health').then(r => r.json()).then(d => { $('status').textContent = `Core healthy: ${d.app}`; }).catch(() => { $('status').textContent = 'Core unreachable'; });
refreshTasks(); loadEntries();

// ---- quick capture modal (keyboard-first) ----
const modal = $('quick-modal');
function openQuick() {
  $('quick-content').value = '';
  $('quick-reason').value = '';
  $('quick-task').value = '';
  $('quick-status').textContent = '';
  modal.classList.remove('hidden');
  // try to read clipboard via navigator.clipboard (may be denied)
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(t => { $('quick-content').value = t; }).catch(() => { $('quick-content').value = ''; });
  }
  setTimeout(() => $('quick-reason').focus(), 50);
}
function closeQuick() { modal.classList.add('hidden'); }
$('quick-btn').addEventListener('click', openQuick);
$('quick-cancel').addEventListener('click', closeQuick);
modal.addEventListener('click', e => { if (e.target === modal) closeQuick(); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openQuick(); }
  else if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeQuick();
  else if (e.key === 'Enter' && !modal.classList.contains('hidden') && e.target.id === 'quick-reason') { e.preventDefault(); $('quick-save').click(); }
});
$('quick-save').addEventListener('click', async () => {
  $('quick-status').textContent = '';
  try {
    const content = $('quick-content').value.trim();
    if (!content) throw new Error('Clipboard content is empty — paste it into the box first');
    await api('/api/entries', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content, reason: $('quick-reason').value, taskId: $('quick-task').value || undefined, sourceApp: 'web-quick' }) });
    closeQuick();
    await loadEntries();
  } catch (err) { $('quick-status').textContent = `Error: ${err.message}`; }
});

// ---- keyboard-first review flow ----
let reviewIndex = -1;
function reviewList() { return [...document.querySelectorAll('#entries .entry')]; }
function setReview(i) {
  const list = reviewList();
  list.forEach((el, idx) => el.classList.toggle('review', idx === i));
  reviewIndex = i;
  if (list[i]) list[i].scrollIntoView({ block: 'nearest' });
}
document.addEventListener('keydown', e => {
  if (!modal.classList.contains('hidden')) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const list = reviewList();
  if (!list.length) return;
  if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); setReview(Math.min(list.length - 1, reviewIndex + 1)); }
  else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); setReview(Math.max(0, reviewIndex - 1)); }
  else if (e.key === 'Enter' && reviewIndex >= 0) { e.preventDefault(); list[reviewIndex].querySelector('[data-act="paste"]').click(); }
  else if (e.key.toLowerCase() === 'p' && reviewIndex >= 0) { e.preventDefault(); list[reviewIndex].querySelector('[data-act="pin"]').click(); }
  else if (e.key === 'Escape') { setReview(-1); }
});
