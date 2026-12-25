# SYNTH EOS

AI capstone-project advisor: shape a brief (stack, scope, focus, brief mode), get three ranked
project ideas with an **explainable fit** (matched interests and skills named, not just a score),
pick one, run a research dossier, and generate a five-document blueprint pack with a deterministic
`AGENTS.md` handoff for coding agents.

The product never shows a dead demo: if NVIDIA is unreachable or no key is configured, a
deterministic template engine answers and the UI labels the response as a fallback.

## Stack

- **Client** — React 19 + Vite 6 + Tailwind (`src/`), a hash-routed single page with five views:
  Landing (`#/`), Configure (`#/configure`), Three Ideas (`#/ideas`), Deep Dive (`#/deep-dive`) and
  Documents (`#/documents`).
- **Server** — Express 4 (`server/index.mjs`), also deployed as a Vercel function via the root
  `index.mjs` entry (`vercel.json`).
- **Logic** — `lib/` (prompt building, JSON extraction/sanitising/ranking, NVIDIA provider layer,
  deterministic fallback). Node loads these `.ts` files directly.
- **Persistence** — browser `sessionStorage` holds the workspace snapshot (`syntheos.atelier.v6`).
  Supabase is optional: `/api/generate` and the stream route persist generation records to
  `generations` when configured; `/api/ideas` and `/api/mentor` exist but are not wired into the
  current UI.
- **Tests** — zero-dependency logic assertions, a Playwright acceptance suite and a responsive
  layout audit.

## Requirements

- Node **>= 22.18** (the server imports `.ts` modules directly via Node's built-in type stripping)
- npm >= 10

## Run

```bash
npm ci            # install
npm run dev       # Express on :4000 + Vite on :5173 (proxies /api) + Agentation on :4747
npm run build     # client build into dist/
npm start         # serve dist/ + API from Express on :4000
```

## Verify

```bash
npx tsc --noEmit       # types for src/, lib/ and vite.config.ts
npm run check          # 35 logic assertions: JSON extraction, sanitising, clipping, ranking,
                       # intent classification, fallback determinism/roadmaps/stacks
npm run build          # production bundle
npm run mcp:smoke      # handshake + tools/list against every server in .mcp.json
```

Browser suites need the **deterministic stack** — a second API with no NVIDIA key so every
generation uses the fast template fallback (they exit early if the API reports `llm_configured:true`):

```bash
# terminal 1 — deterministic API on :5099
PORT=5099 NVIDIA_API_KEY= node server/index.mjs
# terminal 2 — Vite on :5199 proxying to it
VITE_API_PROXY=http://localhost:5099 npx vite --port 5199
# terminal 3
npm run test:frontend  # 57 checks: full journey, gates, controls, docs/AGENTS.md/ZIP, reload
npm run test:layout    # 43 checks: 6 widths × 5 routes, overflow, control bounds, clipping
```

(PowerShell: `$env:PORT="5099"; $env:NVIDIA_API_KEY=""; node server/index.mjs`, then
`$env:VITE_API_PROXY="http://localhost:5099"; npx vite --port 5199`.) `IF_BASE_URL` overrides the
default `http://localhost:5199`. The layout audit writes `.design-review/layout-audit.json`.

## Configuration

Copy `.env.example` → `.env.local` (gitignored) and fill what you need. Everything is optional:
with no key the app runs on fallback templates, with no Supabase keys it runs stateless.

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` / `NVIDIA_MODEL` | **The only LLM provider.** Default model `nvidia/nemotron-3.5-super-vl-120b-a12b` |
| `PORT` | Express port (default `4000`) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Optional dataset persistence + save/mentor routes |

NVIDIA is the only provider: no Gemini, Groq, Zen or other model is used. The API accepts an
optional per-request `nvidia_api_key` (validated, used for that request only, never logged or
stored) and exposes `POST /api/nvidia/verify`; the current five-page UI does not include a key
vault and sends only the server's managed key.

## API

| Route | Purpose |
|---|---|
| `GET /api/health` | `{ ok, version, llm_configured, provider_policy, db_configured, nvidia_default_model, nvidia_key_present }` |
| `GET /api/models` | NVIDIA model catalogue + default model |
| `POST /api/nvidia/verify` | validate a visitor NVIDIA key with a real completion probe (never stored/logged) |
| `POST /api/generate` | profile + engine settings → ranked ideas (+ `engine` receipt) |
| `POST /api/generate/stream` | same body, SSE: `phase`, `reasoning`, `content`, `slot`, `progress`, `done`; cancel by aborting the request |
| `POST /api/ideas` · `GET /api/ideas?session_id=` | save / list ideas (Supabase; not wired into current UI) |
| `POST /api/mentor` | intent-classified answer grounded in a saved idea (Supabase) |
| `POST /api/research` | market/gap/validation dossier for an idea |
| `GET /api/project-files/plan` | ordered five-document request plan (server truth for the UI queue) |
| `POST /api/project-files/:doc` | generate ONE document (`prd`/`architecture`/`brain`/`plan`/`plan-day`) with full project context + already-generated sibling documents |
| `POST /api/project-files` | legacy single-request pack (all five, kept for compatibility) |

## Repository layout

- `src/pages/` — the five route components (`LandingPage`, `ConfigurePage`, `IdeasPage`,
  `DeepDivePage`, `DocumentsPage`)
- `src/app/` — `store.tsx` (workspace state, session persistence, job guards), `routes.ts`
  (hash routing), `mapping.ts` (Configure form ↔ generation profile), `types.ts`
- `src/components/` — shared UI (`MarketingHeader`, `StageHeader`, `Footer`, `Icon`, `TechLogo`,
  `ArrowFillButton`, `shared/SelectMenu`); `src/components/archive/` holds retired Botanical
  Atelier screens and is excluded from typechecking and bundles
- `src/lib/` — API client (including the SSE parser), safe markdown renderer, ZIP writer,
  AGENTS.md builder, document contract (`docs.ts`), model catalogue (`models.ts`);
  `src/lib/archive/` is retired
- `src/styles/` — hand-written CSS for the design system; `src/styles/archive/` is retired
- `server/` — `index.mjs` Express API; `supabase.mjs` optional client
- `index.mjs` — Vercel Express entry re-exporting the app
- `lib/` — framework-free logic shared with the server: `prompt.ts`, `sanitize.ts`, `llm.ts`,
  `fallback.ts`
- `scripts/` — `check-logic.mjs`, `frontend-test.mjs`, `layout-audit.mjs`, `mcp-smoke.mjs`;
  `scripts/probes/` holds one-off QA probes from earlier passes (not wired to npm scripts)
- `design/` — static HTML source mockups; `docs/` — product, design and QA docs

## Design docs

`docs/` — PRD, architecture, research, sprint plan, pitch.
`docs/v2-plan/` — the 2.0 plan the build follows.
`docs/redesign/` — redesign history (numbered v1–v3 files, v4/v5 stitch exports and shots;
historical — describes earlier iterations of the UI).
`docs/qa/VERIFICATION.md` — QA playbook, known gaps and run log.
`tasks/` — completed / incomplete task register (stale, pre-v2).

## Known limitations

No auth, no rate limiting, no cross-request duplicate detection; ranking weights are reasoned,
not tuned; Supabase persistence is not configured, and the save-idea/mentor API routes are not
wired into the current UI; the UI uses the server's managed NVIDIA key only; fallback templates
are deterministic and generic by design (some unmatched fallback ideas can be outside the chosen
domain).
