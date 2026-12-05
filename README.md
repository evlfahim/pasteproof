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
