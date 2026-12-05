# PasteProof
Local-first clipboard proof: every copied snippet linked to source app, timestamp and why it was copied.

## Layout
- `packages/core` — framework-free TypeScript core (entry model, classification)
- `apps/web` — localhost web UI (plain HTML/CSS/JS + tiny Node server)

## Run
```
npm install
npm run build
npm test
npm run dev   # serves http://127.0.0.1:4173
```

## Status
Step 1 done: workspace scaffolded, core smoke test passing, web UI serving health endpoint.

## Reason field (step 3)
Every entry requires a non-empty `reason` (why it was copied).
- Core: `validateReason()` / `tagEntry()` in `@pasteproof/core`; throws on blank reason.
- CLI: `node packages/core/dist/cli.js "<content>"` prompts for the reason and prints the tagged entry JSON.
- Web: POST `/api/tag` `{content, reason, sourceApp?}` → tagged entry (400 on blank reason); the UI form at `/` posts the same.

## Encryption at rest (step 8)
Set `PASTEPROOF_KEY` (32-byte hex or base64) to encrypt entry content/sourceApp/reason at rest with AES-256-GCM. Unset = plaintext. Generate a key: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Privacy check
`checkPrivacy()` in `@pasteproof/core` scans core source for network calls (node:http/https/net/tls/dns/dgram/http2, fetch, XMLHttpRequest, WebSocket). Core has zero network usage; the web server binds localhost only.

## Keyboard-first quick capture & review
- CLI: `node dist/cli.js quick` — reads the system clipboard, prompts for a reason, prints the tagged entry.
- Web UI: press **Ctrl/Cmd+K** (or click ⚡ Quick capture) to open the quick-capture modal; clipboard content is read via the browser clipboard API, reason is required, optional task linkage, Enter saves.
- Review flow: with focus on the entries list, `j`/`k` (or arrows) move a highlight, `Enter` pastes the highlighted entry, `p` pins/unpins, `Esc` clears the highlight.
