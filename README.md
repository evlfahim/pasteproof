# PasteProof

Local-first clipboard proof: every copied snippet linked to its source app, timestamp, a required reason ("why was this copied?"), and an optional task link — so nothing is pasted blindly and every snippet is traceable.

No network calls, no telemetry. Data lives in a local SQLite file (or in-memory), optionally encrypted at rest with AES-256-GCM.

## Layout
- `packages/core` — framework-free TypeScript core: entry model, capture, repository (SQLite), reason/task linkage, export, encryption, privacy check, quick capture. Exported as `@pasteproof/core`.
- `apps/web` — localhost web UI (plain HTML/CSS/JS + tiny Node server, no framework).

## Requirements
- Node.js >= 22 (uses `node:sqlite`)
- npm (workspaces)

## Run locally
```
npm install
npm run build
npm test
npm run dev        # serves http://127.0.0.1:4173
```

CLI (after build):
```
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

## How to export
- **CLI**: `node packages/core/dist/cli.js export <entryId|taskName> --format=markdown` (json/csv/markdown). Task names are resolved to ids automatically; unknown task names prompt to create (or are auto-created when stdin is piped).
- **Web UI**: per-entry or per-task export button downloads a file; or `GET /api/export?id=<entryId>&format=markdown` / `GET /api/export?task=<taskName>&format=csv`.
- **Core**: `exportEntries(entries, format, task?)` from `@pasteproof/core`.

## Features
- Auto-capture clipboard history (text/URL/code) with timestamp and source app
- Required reason per entry (editable after the fact)
- Local task list with per-entry linkage
- One-click paste-back (system clipboard via pbcopy/wl-copy/xclip/xsel) and one-click export
- Search/filter by reason, task, app, date range; pin entries
- Optional AES-256-GCM encryption at rest; privacy check (`checkPrivacy()`) scans core source for network calls
- Keyboard-first: Ctrl/Cmd+K quick capture, j/k review navigation, Enter to paste, p to pin

## Browser extension (thin side panel over localhost core)
The core is framework-free and talks to storage via `Repository` (SQLite). A browser extension wraps it as a thin client over localhost HTTP — no core changes needed:

1. Run the web server (`npm run dev`) — it serves the UI and the JSON API on `127.0.0.1:4173`.
2. In the extension (Manifest V3), add a side panel/popup that fetches `http://127.0.0.1:4173/api/entries` (with `?search=`, `?task=`, `?pinned=true` filters), renders the list, and calls:
   - `POST /api/entries` `{content, reason, sourceApp, taskId}` — quick capture from the extension's clipboard read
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
