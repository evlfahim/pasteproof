# PasteProof

> A local-first clipboard proof tool that records every copied snippet with its source app, timestamp, a required reason, and an optional task link — so nothing is pasted blindly and every snippet is traceable.

Task: PasteProof: local-first paste proof: every copied snippet linked to source app, timestamp and why it was copied, one-click paste/export; better than clipboard managers by adding reason and task linkage, later a browser extension #productivity #web #browser _(idea from Jarvis)_

## Why it is better than what exists
- SaneClip: adds reason + task linkage on top of privacy-first local history
- CodeExpander: keeps clipboard history but adds provenance (source app, why copied) instead of just abbreviation expansion
- iPaste: adds structured metadata and export instead of only search/paste
- windows-clipboard-history-manager: adds real data model and export instead of a thin history list

## Features
- Auto-capture clipboard history (text, URLs, code) stored locally in a SQLite/JSON file
- Source app detection and timestamp on every entry
- Required 'why copied' reason field (tag/note) per entry, editable after the fact
- Task linkage: attach entries to a local task/project (e.g., 'fix-login-bug')
- One-click paste back and one-click export (JSON/Markdown/CSV) per entry or per task
- Search/filter by reason, task, app, date; pin important entries
- Privacy: AES-256-GCM optional encryption at rest, no network calls, no telemetry
- Keyboard-first: hotkey-triggered quick capture/review UI

## Stack
TypeScript/Node (CLI + local web UI served on localhost), SQLite for storage, plain HTML/CSS/JS frontend; no paid services

## Becoming a plugin
Core logic (capture, storage, metadata, export) lives in a framework-free TypeScript package (packages/core) with a CLI and a localhost web UI; the browser extension later wraps the same core via a thin side panel/popup that talks to the local server over localhost HTTP.

## Steps
- [x] 1. Scaffold pnpm/npm workspace with packages/core (TS) and apps/web (local UI); add vitest and a smoke test
- [x] 2. Implement clipboard capture module: poll/watch system clipboard, normalize text/URL/code, store entries with timestamp and source app
- [x] 3. Add reason field: CLI prompt or web form to tag each entry with why it was copied; enforce non-empty reason
- [x] 4. Add task linkage: local task list (name, id) and per-entry task assignment
- [x] 5. Build SQLite schema (entries, tasks) and repository layer with tests
- [x] 6. Implement one-click paste-back and export (JSON/Markdown/CSV) per entry and per task
- [x] 7. Build localhost web UI: search/filter by reason/task/app/date, pin, one-click paste and export
- [x] 8. Add optional AES-256-GCM encryption at rest and a privacy check (no network calls)
- [x] 9. Add keyboard-first quick-capture hotkey and review flow
- [x] 10. Write README: how to run locally, how to export, and how to wrap core as a browser extension (thin side panel over localhost core)
- [x] 11. Make CLI tag/quick commands call Repository.insertEntry and persist to PASTEPROOF_DB (default ./pasteproof.db)
- [x] 12. Resolve task names to task ids in the CLI tag flow and add a task-creation path
- [x] 13. Fix static file serving path traversal in apps/web/server.js (resolve and verify path stays under root)
- [x] 14. Make web default DB path consistent with CLI (or document/persist a file-backed default) and give a clear 'no clipboard tool' message in quick mode
