# SYNTH EOS — Verification Playbook

> Run this after **every** full-page change, new feature, or bug fix — before saying a page is "done".
> Record every run in the Run Log at the bottom. A run is only PASS when every item in scope is checked
> and no unresolved Critical/High defect remains.

---

## 1. Tools

### 1.1 Installed browser-automation MCPs

Configured in `.mcp.json` at the repo root, installed as devDependencies (pinned), smoke-tested:

| MCP server | Package | Tools | What it is for |
|---|---|---|---|
| `playwright` | `@playwright/mcp@0.0.88` | 25 | Drive the app like a user: navigate, click, fill, snapshot, screenshots, console + network inspection. Headless Chrome, isolated profile, viewport 1536×900. Screenshots land in `.impeccable/shots/`. |
| `chrome-devtools` | `chrome-devtools-mcp@1.17.0` | 38 | Deep browser diagnostics: `list_console_messages`, `list_network_requests`, `get_network_request`, `take_snapshot`, `lighthouse_audit`, `performance_start_trace` / `performance_stop_trace`, CSS inspection, screenshots. Headless, isolated, viewport 1536×900. |

**Activation:** project MCP servers load when the Claude Code session starts. After adding `.mcp.json`
or editing it, restart the session and approve the project servers when prompted. Verify at any time with:

```bash
npm run mcp:smoke   # handshake + tools/list against both servers; prints tool counts and names
```

Typical tool calls used in this playbook:

- **Playwright:** `browser_navigate`, `browser_snapshot`, `browser_click`, `browser_fill_form`, `browser_select_option`,
  `browser_press_key`, `browser_resize`, `browser_console_messages`, `browser_network_requests`,
  `browser_take_screenshot`, `browser_evaluate`, `browser_wait_for`.
- **Chrome DevTools:** `new_page` / `navigate_page`, `take_snapshot`, `click`, `fill`, `list_console_messages`,
  `get_console_message`, `list_network_requests`, `get_network_request`, `take_screenshot`,
  `lighthouse_audit`, `performance_start_trace`, `performance_stop_trace`, `evaluate_script`, `resize_page`.

### 1.2 Repo scripts

| Command | Checks | When |
|---|---|---|
| `npx tsc --noEmit` | TypeScript types for `src/`, `lib/`, `vite.config.ts` (archive excluded) | Always |
| `npm run check` | 35 logic assertions (JSON parse, sanitise/clamp, rank, intent, fallback determinism/roadmap/stack) | Always |
| `npm run build` | Production bundle compiles | Before commit / deploy |
| `npm run dev` | Express :4000 + Vite :5173 (proxy `/api`) + Agentation collector :4747 | **Live/AI manual checks only** |
| `npm run mcp:smoke` | All `.mcp.json` servers (playwright, chrome-devtools, agentation) answer `tools/list`; non-zero exit on failure | After config/dependency changes |
| `npm run test:frontend` | 57-check Playwright acceptance suite for the current five routes — needs the deterministic no-key stack on :5199 → :5099 (see script header; fails preflight if `llm_configured:true`) | Every UI/flow change |
| `npm run test:layout` | 43-check responsive audit: 6 widths × 5 routes + gated states, overflow/control bounds/clipping; writes `.design-review/layout-audit.json` — same deterministic stack | Every layout/UI change |

### 1.3 Design verification (Impeccable)

```bash
"C:/Users/KABALI GAMER/.claude/skills/impeccable/scripts/impeccable" shot http://localhost:5173/<route> --viewport 1536x831
"C:/Users/KABALI GAMER/.claude/skills/impeccable/scripts/impeccable" detect --json <changed files>
```

Review the screenshot visually at desktop (1536×831) and mobile (390×844). Detector must return `[]`
or every finding must be intentionally dismissed.

### 1.4 Other tools worth adding (not installed yet — proposed)

| Tool | Why it matters here | How |
|---|---|---|
| `agentation-mcp` | Your Agentation toolbar already writes annotations to `~/.agentation/store.db`; the MCP server lets Claude read them directly instead of copy-paste. | `npm i -D agentation-mcp` (or `npx agentation-mcp`) and add to `.mcp.json`. |
| `@axe-core/playwright` | Automated WCAG checks (contrast, labels, roles, focus order) across all five pages. | `npm i -D @axe-core/playwright` + a small script or evaluate in MCP. |
| Lighthouse CI (`@lhci/cli`) | Performance / accessibility / SEO budgets in CI; complements one-off `lighthouse_audit`. | `npx @lhci/cli autorun` |
| Vercel MCP | Check deployments, env vars and build logs for production verification. | `claude mcp add --transport http vercel https://mcp.vercel.com` |
| GitHub MCP | Open issues/PRs from defect reports, inspect CI. | `claude mcp add --transport http github https://api.githubcopilot.com/mcp/` |
| Supabase MCP | Verify persistence once `SUPABASE_SERVICE_ROLE_KEY` is configured. | `claude mcp add ...` (Supabase dashboard → MCP) |

---

## 2. Test Layers

| Layer | What | Tool |
|---|---|---|
| **L0 Static** | TypeScript, production build, logic assertions | `tsc`, `npm run build`, `npm run check` |
| **L1 API contract** | Health, model catalogue, validation errors, SSE generation, fallback | `curl` / Playwright `browser_network_requests` |
| **L2 Page function** | Every control and state on each of the five pages | Playwright MCP |
| **L3 Critical path** | The full visitor journey (brief → ideas → deep dive → documents) | Playwright MCP |
| **L4 Diagnostics** | Console errors, failed requests, 4xx/5xx, layout overflow | Playwright + Chrome DevTools MCP |
| **L5 Visual / responsive / a11y** | Desktop + mobile screenshots, keyboard focus, contrast, Lighthouse | Impeccable CLI + Chrome DevTools MCP |

### Preflight (every run)

```bash
curl -s http://localhost:4000/api/health        # ok:true, llm_configured:true, nvidia_default_model expected
curl -s http://localhost:5173/api/health        # Vite proxy works
npx tsc --noEmit && npm run check && npm run build
```

Browser state must start clean: `sessionStorage.clear()` then reload (`syntheos.atelier.v6` snapshot is
session-scoped). Confirm the console has zero uncaught errors before testing.

**One dev stack only.** If `npm run dev` reports `EADDRINUSE` on 4000 or Vite picks 5174, a stale dev
server from an earlier session is still alive — kill the listeners on 4000/5173 first, then start again,
otherwise the API keeps running with stale environment (e.g. an old `NVIDIA_API_KEY` / `NVIDIA_MODEL`).

---

## 3. Critical Journeys (must pass before any release)

### J1 — Landing → Configure
- Load `http://localhost:5173/`. Hero headline visible, no top badge/rail. `#stack` has no top border.
- Header: brand lockup aligned to 1120px grid, "Open Studio" lime capsule with properly inset text; hover flips to deep forest.
- "Start Building" and "Open Studio" navigate to `#/configure`.
- Nav links Overview/Process/Stack/About scroll to sections and update the active dot.

### J2 — Configure starts blank and gates Generate
- Clear `sessionStorage`, open `#/configure`.
- Stack: `0 selected`, no technology card selected, no chips.
- Scope: Difficulty / Available time / Working format / Experience all show **Not chosen yet**; Domain and Project shape selects show placeholders with empty value.
- Focus: zero interest/skill tiles active.
- Brief: neither Automatic nor Customised is active; hint "Pick one of the two ways above to continue".
- Sidebar: every field reads **Not set**; "timeline not set"; Generate button disabled; "Before you generate — Still to choose: …" lists: at least one technology, difficulty, available time, working format, your experience, a domain, a project shape, how the brief is written.
- Select one tech → still disabled. Complete the scope → still disabled. Choose Automatic → **enabled**.
- Switch to Customised with empty fields → disabled with "at least one custom brief field". Fill Problem → enabled.
- Reload the page → selections persist within the session.

### J3 — Generate streams three ideas
- With a valid brief, click **Synthesise three ideas**.
- Button disappears, streaming panel appears with phase label, Cancel link, three slot progress bars (0→100%).
- Cancel mid-stream returns to idle, no stuck state.
- On completion: status `done`, "Three ideas are ready.", "Open your three ideas" link, sidebar receipt reflects model.
- Network: `POST /api/generate/stream` returns 200 `text/event-stream`; no 4xx/5xx; console clean.
- If NVIDIA is unreachable or key invalid: response still succeeds via fallback and UI labels it as fallback (never a dead demo).

### J4 — Ideas board
- `#/ideas` shows the three generated ideas with rank, fit band, matched interests/skills, and source receipt (LLM vs fallback notice).
- Selecting/placemarking an idea stores it and enables Deep Dive.
- Regenerate/back-to-configure works; direct visit without generation shows the gate with a clear CTA.

### J5 — Project deep dive
- `#/deep-dive` with a selected idea renders title, summary, roadmap, stack, features, research and mentor stations.
- Direct visit with no idea shows the "No project selected" gate.
- Save, Research, Mentor actions either work or show honest errors (Supabase disabled → disabled state with explanation).

### J6 — Documents & agent handoff
- `#/documents` shows the five-document request queue, context rail, preview.
- Generating one document works; generating all five updates each status; failed ones show error + retry.
- Copy / Download work; Download all (ZIP) produces 5 docs + AGENTS.md when 5/5 are done; handoff gate reads 5/5.
- Direct visit with no idea shows the gate.

### J7 — Reset
- Reset clears session storage and returns the configure form to the blank state.

---

## 4. Page Checklists

### Shared shell (all app pages)
- [ ] Header renders active page with lime dot; CTA "Open Studio" reaches Configure.
- [ ] Footer renders on non-landing pages; no overlap with content.
- [ ] Skip link appears on first Tab and jumps to `#main-content`.
- [ ] No horizontal page scroll at 1536×831 and 390×844.
- [ ] No console errors; no failed network requests (except intentionally offline APIs).

### `/` Landing
- [ ] Hero headline, subcopy, two CTAs; three journey steps (Discover / Compare / Ship).
- [ ] Stack marquee scrolls, pauses on hover, has no top border line.
- [ ] About section: 8 feature chips, stack grid, CTA, footer links work.
- [ ] Anchor links (Process / Stack / About) and footer links navigate correctly.
- [ ] Scroll-hide header behaves; keyboard focus visible on all interactive elements.

### `#/configure`
- [ ] Blank defaults (see J2) — nothing preselected.
- [ ] Tech search filter, category filter, add/remove chip, Clear all, Custom tech add/cancel.
- [ ] Category counts / "N selected" update correctly.
- [ ] Scope: all four segmented groups select/toggle and update the "Resulting scope" chip row + week count.
- [ ] Domain / Project shape selects update sidebar immediately.
- [ ] Focus tiles toggle on/off; optional.
- [ ] Step navigation (prev/next dots + journey steps) works; step indicator `N / 4` matches.
- [ ] Brief: Automatic summary lists selected values; Customised presets + fields + Clear fields work.
- [ ] Generate gating + missing checklist (J2) and streaming/cancel states (J3).

### `#/ideas`
- [ ] Requires generation; gate otherwise.
- [ ] Three ideas, ranking, fit explainability, source/fallback labeling.
- [ ] Placemark/select leads to Deep Dive; actions work.

### `#/deep-dive`
- [ ] Requires generated + selected idea; gate otherwise.
- [ ] All sections render from real payload; empty optional sections don't break layout.

### `#/documents`
- [ ] Requires generated + selected idea; gate otherwise.
- [ ] Document queue statuses, per-file generation, preview, copy/download, ZIP, AGENTS.md at 5/5.

---

## 5. API Checks

| Route | Expected |
|---|---|
| `GET /api/health` | `{ok:true, llm_configured, provider_policy:"nvidia-only", nvidia_default_model, nvidia_key_present, db_configured}` |
| `GET /api/models` | `{ok, base_url, default_model, models:[...]}` including `nvidia/nemotron-3.5-super-vl-120b-a12b` as default |
| `POST /api/generate` | 422 with field hints on empty brief; 200 ranked ideas + engine receipt otherwise |
| `POST /api/generate/stream` | SSE: `phase`, `reasoning`, `content`, `slot`, `done`; abort cancels cleanly |
| `POST /api/project-files/:doc` | One document; 422 on unknown doc key; includes sibling context |
| `GET /api/project-files/plan` | Ordered 5-doc plan |
| `POST /api/mentor` | Intent-classified answer; requires saved idea / DB or returns honest error |
| `POST /api/research` | Dossier or honest error; never 5xx uncaught |

---

## 6. Known Baseline Gaps (as of 2026-12-25)

These are recorded so each run can track them.

| # | Gap | Impact | Status |
|---|---|---|---|
| B1 | Ideas, Deep Dive and Documents pages are all implemented over the current store | Full journey works on the deterministic stack and with the live key | **RESOLVED 2026-12-25** (57/57 frontend, 43/43 layout) |
| B2 | Fresh page components replace the unmounted archived views | — | **RESOLVED 2026-12-25** |
| B3 | `scripts/frontend-test.mjs` and `scripts/layout-audit.mjs` rewritten for the five-route app | Suites run against the deterministic stack (:5199 → :5099) | **RESOLVED 2026-12-25** |
| B4 | Supabase `db_configured:false` | Dataset persistence + save/mentor routes disabled (graceful); save/mentor also not wired into the UI | Known |
| B5 | No auth / rate limiting | Documented limitation | Known |
| B6 | UI uses the managed server NVIDIA key only; no in-app key vault | Per-request `nvidia_api_key` + `/api/nvidia/verify` exist in the API only | Known, documented in README |

---

## 7. Defect Reporting & Severity

Every defect found during a run gets: **page/route, viewport, steps, expected, actual, evidence** (screenshot
path or console/network excerpt), and severity:

- **Critical** — blank page, crash, data loss, generation impossible.
- **High** — a primary control doesn't work, wrong result, console error on load.
- **Medium** — layout break, misleading state, missing validation feedback.
- **Low** — polish, copy, minor alignment.

---

## 8. Run Log

Add a new row for every verification run. Keep rows newest-first.

| Date | Scope | Layers run | Result | Passed | Failed | Defects found | Notes / evidence |
|---|---|---|---|---|---|---|---|
| 2026-12-26 | Production deploy of Ideas/DeepDive redesign + Saved projects (Vercel `hackathon-2` → https://hackathon-2-liart-five.vercel.app) | L0–L5 | **PASS** | `tsc` 0, `check` 35/35, `build` ok, `test:frontend` 57/57, `test:layout` 43/43; production `/api/health` `llm_configured:true`, `/api/generate/stream` 200 (125s, `source:"llm"`, `provider:"nvidia"`, 3 ideas), `/api/research` 200 (62s, `llm`, full dossier), `/api/project-files/prd` 200 (72s, `llm`, 9,417 chars); browser production `/`, `#/configure`, `#/ideas`, `#/deep-dive`, `#/documents` 0 console errors | 0 | Fixed: production fell back silently because `NVIDIA_API_KEY`/`NVIDIA_MODEL` were missing from Vercel env (only pre-v2 `LLM_*`/`ZEN_*`/`SUPABASE_URL` existed) — added both to Production + Preview and redeployed. `vercel.json` now declares `maxDuration: 300` for `index.mjs`. First local `test:frontend` run failed 2 console checks (55/57) only because Agentation `:4747` was not running; with collector running 57/57. Obsolete Vercel env cleanup pending explicit approval. | Deterministic stack :5199 → :5099 with Agentation :4747 for local suites; production browser via Playwright. |
| 2026-12-25 | Error-audit sweep + fixes (server, shared logic, client state, docs, tooling) | L0–L5 | **PASS** | `tsc` 0, `check` 35/35, `build` ok, `test:frontend` 57/57, `test:layout` 43/43, `mcp:smoke` 3/3; live NVIDIA `/api/generate` (3 ideas, 52.5s) and `/api/generate/stream` (5 phases, 3 slots ready, done) | 0 | Fixed: ZIP EOCD central-directory size off by 12 bytes (archives failed strict unzip); SSE abort wrote to closed socket; LLM cooldown keyed by credential hash (no cross-visitor poisoning, no cooldown on 401/4xx, stream retries 429/5xx); research dossier list normalisation; prototype slugs (`__proto__`) rejected; fallback roadmap kept all phases and honoured selected languages/skills; score/duration clamped; stray-brace JSON parse; intent word-boundary matching; async route error handling; streamed generation persisted; provider null on fallback; mentor DB error check; store job tokens separated (selectIdea no longer kills generation), interrupted jobs settled, failed regeneration keeps previous docs/handoff/ZIP, docs auto-select follows generated file; custom-tech id collisions/pruning; custom-weeks clamp/nudge; route back-to-anchor + instant scroll; missing `arrow-up` icon; markdown link parentheses; clipboard/download failure handling; sessionStorage write debounced; README/tests/env/tsconfig/engines updated; retired Gemini/Groq copy removed | Deterministic stack :5174 → :4100 with current code; screenshots `.impeccable/shots/audit-*.png`; layout report `.design-review/layout-audit.json`. Live key SSE verified via curl. |
| 2026-12-24 | Deep research stuck >5 min — root cause + fix | L2, L3, L4 | **PASS (research completes; interrupted state retryable)** | Root cause: `node --watch` watched node_modules → dependency file change restarted API, killing in-flight research/docs (ECONNRESET 3:38 am); restored session kept `status:"running"` → button disabled forever. Fixes: dev server now `--watch-path=server --watch-path=lib --watch-path=src/lib`; restoreSnapshot converts interrupted research/docs from `running` → retryable `error`; in-memory `researchRunningRef` guard; elapsed-seconds timer + one-request-at-a-time notice on Deep Dive. Verified: simulated stuck running → restored as error + button enabled; clicked Run deep research → running with timer (67s) → **done, source `llm`, provider nvidia** in ~95s (6 market / 6 existing / 5 advanced / 6 validation / 5 risks) | none | — | Chrome DevTools MCP on page 2; console clean; server log no restarts from node_modules. |
| 2026-12-24 | Deep Dive + Documents pages built; Agentation console errors fixed | L0, L2, L3, L4 | **PASS (J5–J6 core flows)** | DeepDive renders plan + research + 5-file queue; **Run deep research**: `source:"llm"`, provider nvidia (5 market / 5 existing / 5 advanced / 5 validation / 6 risk items); **PRD.md generation** via Documents page: `source:"llm"`, 14,386 chars, 181s, markdown preview rendered; Copy / Download / Download all (ZIP) all fired status feedback; AGENTS.md gate showed 1/5 correctly; session persistence kept research + docs across reload; console errors = **0** after starting `agentation-mcp` collector on :4747 | Full 5/5 file run + ZIP-of-5 + AGENTS.md handoff at 5/5 not run yet (long: ~2–3 min per file) | Aborted PRD during earlier reload showed retryable error state correctly | Verified via Chrome DevTools MCP (`evaluate_script`, `list_console_messages`, `take_screenshot`). Screenshot `.impeccable/shots/documents-page.jpeg`. Desktop-visible Chrome + DevTools window opened; `.mcp.json` headed. `npm run dev` now starts Express + Vite + Agentation collector. |
| 2026-12-24 | Full Chrome DevTools MCP pass (landing → configure → real AI → ideas → gates) | L0, L1, L2, L3, L4 | **PASS through J4; J5/J6 blocked** | Landing (h1/swash, no stack border, header+hero aligned 1328px, ArrowFillButton CTA pad 18/49, no overflow); Configure blank defaults + missing checklist; custom time 4→5→4 via ±; SelectMenu domain (5 options) + shape; Automatic mode unlocks Generate; real AI stream: `POST /api/generate/stream` 200, progress 18% (1.9k reasoned) → 42% (21.2k reasoned) → done (~2 min); auto-navigated to `#/ideas`; 3 unique LLM ideas (Python Dependency Health Dashboard / CSV Log Explorer and Pandas Code Exporter / Webhook Catch and Replay Service); placemark sets `selectedIdeaId`; Ideas empty gate works | `#/deep-dive` and `#/documents` render 0 children after selecting an idea (B1 remaining) | B1 now only DeepDivePage/DocumentsPage; B2 open | Chrome DevTools MCP (`new_page`, `navigate_page`, `evaluate_script`, `list_network_requests`, `list_console_messages`). Console after reload: only `:4747` Agentation polling refused (filtered as non-app); zero app errors; all `/api/*` 200. MCP config switched to headed (takes effect next session). |
| 2026-12-24 | Generate flow: single NVIDIA model, uniqueness prompt, real progress, auto-nav to Ideas page | L0, L1, L2, L3 | **PASS through J4 (partial J5)** | `/api/models` returns only `nvidia/nemotron-3.5-super-vl-120b-a12b`; prompt requires exactly 3 distinct projects; streaming emits `progress` events (observed 42% mid-stream, driven by reasoning+content chars); UI shows overall AI progress bar + per-idea bars; on completion auto-navigates `#/configure` → `#/ideas`; Ideas page renders 3 cards (LLM source, distinct titles: Syllabus-to-Study-Plan Generator / Spaced-Repetition Flashcard Queue / Interactive Concept-Map Builder from Notes); "Placemark this project" sets `selectedIdeaId` and persists | Deep Dive + Documents pages still empty stubs | B1 now only DeepDivePage/DocumentsPage; B2 open for those views | Verified with Playwright MCP live run against real NVIDIA key (~84s). Screenshot `.impeccable/shots/ideas-page.png`. Console errors only Agentation `:4747`. |
| 2026-12-24 | Real AI test after new API key + custom time/select menus | L0, L1, L2, L3 | **AI path PASS; UI flow FAIL at J4** | `POST /api/generate` direct: 200, `source:"llm"`, provider nvidia, model `nvidia/nemotron-3.5-super-vl-120b-a12b`, managed key, 3 ideas, 82.8s. Front-end UI flow (Python + Intermediate + Custom 4 weeks + Individual + Basics + Education & Study Tools + Web Application + Automatic) → `POST /api/generate/stream` 200 → "Three ideas are ready."; sessionStorage 3 LLM ideas. `POST /api/project-files/prd`: 200, `source:"llm"`, 12,911 chars, 139.2s. Server log: no LLM/fallback errors. | J4 Ideas page blank (0 children) after generation; J5/J6 still blocked | B1 confirmed again; B2 open; B3 open. Console errors only Agentation polling `localhost:4747` (collector not running), none from app/AI. | Custom `SelectMenu` (portal, fixed) + Custom weeks (default 4, sidebar "4 weeks", header "4-week plan") exercised in the same run. Earlier ECONNRESET in Vite log was the dev server auto-restarting when `.env.local` changed mid-stream. |
| 2026-12-23 | Full pass after restart + new API key (Playwright MCP) | L0, L1, L2, L3 | **FAIL (blocked at J4)** | Preflight (tsc, 29/29 checks, build, health new key, model `nemotron-3.5-super-vl-120b-a12b`); J1 landing; J2 configure blank defaults + gating + all controls; J3 real NVIDIA generation streamed → "Three ideas are ready." (200 SSE, 0 console errors) | J4 Ideas page blank; J5/J6 blocked by J4 | B1 confirmed live: `#/ideas` renders empty `<main>` (0 children) after generation; B2 still open; B3 open | Session storage cleared; screenshots/snapshots in `.impeccable/shots/`. Found + killed stale dev processes holding 4000/5173 (EADDRINUSE, old env); restarted single clean stack. |
| 2026-12-23 | Tooling + baseline audit (no page changes) | L0, MCP smoke | PASS (tooling) / GAPS (product) | tsc, check 29/29, build, MCP smoke 25+38 tools | J3–J6 blocked | B1 blank Ideas/DeepDive/Documents pages; B2 unmounted views; B3 stale test script | `npm run mcp:smoke`; screenshots in `.impeccable/shots/` |
| 2026-12-23 | Configure blank defaults | L0 + L2 | PASS | 0 preselected, gating checklist, unlock after selections, custom field requirement, persistence | 0 | none | verified via Playwright script + screenshots |
| 2026-12-23 | Landing hero + header | L0 + L5 | PASS | rail removed, headline-first hero, header grid aligned, lime CTA insets, detector `[]` | 0 | none | screenshots 1536×831 + 390×844 |

### Run template

```
Date:
Scope (pages/components changed):
Preflight: tsc [ ] check [ ] build [ ] health [ ] proxy [ ]
L2 page checks:
J1 [ ] J2 [ ] J3 [ ] J4 [ ] J5 [ ] J6 [ ] J7 [ ]
Diagnostics: console errors __ ; failed requests __
Viewports: 1536×831 [ ] 390×844 [ ]
Design detector: [ ] clean / findings:
Defects (severity, page, steps, expected, actual, evidence):
Result: PASS / FAIL
```
