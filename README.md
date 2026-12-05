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
