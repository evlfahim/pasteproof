# PasteProof

**Local-first clipboard proof: every copied snippet linked to its source app, timestamp, a required reason ("why was this copied?"), and an optional task link — so nothing is pasted blindly and every snippet is traceable.**

No network calls, no telemetry. Data lives in a local SQLite file, optionally encrypted at rest with AES-256-GCM.

> Screenshots: none yet — `docs/screenshots/` is empty. Add captures there and reference them here.

## Why PasteProof?

Clipboard managers answer "what did I copy?". PasteProof answers "why did I copy it, from where, and for which task?".

| Tool | What it does | What it misses |
| --- | --- | --- |
| SaneClip | Privacy-first local clipboard history | No required reason or task linkage |
| CodeExpander | Clipboard history + abbreviation expansion | No provenance (source app, why copied) |
| iPaste | Search/paste clipboard history | No structured metadata or export |
| windows-clipboard-history-manager | Thin history list | No real data model or export |
| **PasteProof** | History + reason + task linkage + export + encryption | — |

## Features

- Auto-capture clipboard history (text, URLs, code) with timestamp and source app
- Required "why copied" reason per entry (editable after the fact)
- Local task list with per-entry linkage (e.g. `fix-login-bug`)
- One-click paste-back (system clipboard via pbcopy/wl-copy/xclip/xsel) and one-click export (JSON/Markdown/CSV) per entry or per task
- Search/filter by reason, task, app, date range; pin important entries
- Optional AES-256-GCM encryption at rest; privacy check (`checkPrivacy()`) scans core source for network calls
- Keyboard-first: Ctrl/Cmd+K quick capture, j/k review navigation, Enter to paste, p to pin

## Install and run

Requires Node.js >= 22 (uses `node:sqlite`) and npm (workspaces).

```bash
npm install
npm run build
npm test
npm run dev        # serves http://127.0.0.1:4173
```

CLI (after build):

```bash
node packages/core/dist/cli.js "<content>"     # tag a snippet (prompts for reason + optional task)
node packages/core/dist/cli.js quick            # read system clipboard, prompt for reason
node packages/core/dist/cli.js export <entryId|taskName> [--format=json|csv|markdown]
node packages/core/dist/cli.js task list
node packages/core/dist/cli.js task add <name>
```

Environment variables:

- `PASTEPROOF_DB` — SQLite path (CLI and web default to `./pasteproof.db` at the repo root; set `:memory:` for an ephemeral in-memory DB)
- `PASTEPROOF_KEY` — 32-byte hex or base64 key for AES-256-GCM encryption at rest (unset = plaintext)
- `PORT` — web server port (default 4173)

## Tests

```bash
npm test
```

Runs the vitest suites in `packages/core` (capture, repository, crypto, export, reason, tasks, quick-capture, smoke).

## How to export

- **CLI**: `node packages/core/dist/cli.js export <entryId|taskName> --format=markdown` (json/csv/markdown). Task names resolve to ids automatically.
- **Web UI**: per-entry or per-task export button downloads a file; or `GET /api/export?id=<entryId>&format=markdown` / `GET /api/export?task=<taskName>&format=csv`.
- **Core**: `exportEntries(entries, format, task?)` from `@pasteproof/core`.

## Becoming a plugin (browser extension)

The core is framework-free and talks to storage via `Repository` (SQLite). A browser extension wraps it as a thin client over localhost HTTP — no core changes needed:

1. Run the web server (`npm run dev`) — it serves the UI and the JSON API on `127.0.0.1:4173`.
2. In the extension (Manifest V3), add a side panel/popup that fetches `http://127.0.0.1:4173/api/entries` (with `?search=`, `?task=`, `?pinned=true` filters), renders the list, and calls:
   - `POST /api/entries` `{content, reason, sourceApp, taskId}` — quick capture
   - `PATCH /api/entries/:id` `{pinned, reason, taskId}` — pin/edit
   - `POST /api/paste` `{id}` — one-click paste-back (writes to the OS clipboard via the local server)
   - `GET /api/export?id=<id>&format=markdown` — export
3. Add `host_permissions: ["http://127.0.0.1:4173/*"]` and `"clipboardRead"`/`"clipboardWrite"` permissions to the manifest.
4. Keep the extension dumb: all logic (validation, storage, encryption, export) stays in `@pasteproof/core`; the extension only renders and forwards requests.

Example manifest sketch:

```json
{
  "manifest_version": 3,
  "name": "PasteProof",
  "version": "0.1.0",
  "permissions": ["sidePanel", "clipboardRead", "clipboardWrite"],
  "host_permissions": ["http://127.0.0.1:4173/*"],
  "side_panel": { "default_path": "sidepanel.html" }
}
```

## Privacy

No network calls from core (verified by `checkPrivacy()`); the web server binds `127.0.0.1` only. Entries are stored locally; set `PASTEPROOF_KEY` to encrypt at rest.

## Layout

- `packages/core` — framework-free TypeScript core: entry model, capture, repository (SQLite), reason/task linkage, export, encryption, privacy check, quick capture. Exported as `@pasteproof/core`.
- `apps/web` — localhost web UI (plain HTML/CSS/JS + tiny Node server, no framework).
