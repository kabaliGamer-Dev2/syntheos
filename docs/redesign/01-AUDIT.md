# 01 — Existing Frontend Audit (baseline `8bb659b`)

Owner: Agent 1 (Frontend Architect & Auditor) · Status: complete · Authority: `docs/redesign/00-BRIEF.md` wins over this document.
Scope of inspection: `src/**`, `index.html`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`,
`scripts/check-logic.mjs`, `scripts/frontend-test.mjs`, `AGENTS.md`, `README.md`, plus read-only inspection of
`server/**`, `lib/**`, `api/**` to validate the fixed API contract. No application source was modified by this audit.

---

## 0. Method and baseline verification (run, not assumed)

| Check | Command | Result |
|---|---|---|
| Typecheck | `node node_modules/typescript/bin/tsc --noEmit` | **exit 0** — clean |
| Logic checks | `npm run check` | **29 passed, 0 failed** |
| Source LOC | 17 TS/TSX files | ~1,092 lines (36,154 bytes) |
| Stylesheet | `src/index.css` | 584 lines / 16,808 bytes (brief says "~13 kB" — actually 16.8 kB) |
| Installed versions | `node_modules/*/package.json` | react 19.2.8, react-dom 19.2.8, vite 6.4.3, typescript 5.9.3, lucide-react **1.84.0** (7,388 exports; verified all icons proposed below exist) |
| Git baseline | `git status --short` | `M .gitignore`, `M package.json` (lucide-react added by root), `M package-lock.json`, `?? api/`, `?? docs/redesign/` — **pre-existing; nobody may "clean" it** |
| Backend | read-only | `server/index.mjs` (434 lines), `lib/` (5 modules), `scripts/check-logic.mjs` imports `lib/*.ts`, which import `src/lib/types.ts` at **runtime** |

No dev server, browser, screenshot, or viewport claim is made in this audit. All layout/responsive statements are derived
from source; QA/design must confirm visually. Contrast values below were computed from the real hex values with the WCAG
2.x relative-luminance formula.

**Contract discrepancy found before any design work:**

1. Brief §3 says `SKILL_POOL` has 55 items and `INTEREST_POOL` 28. Measured: **54 skills and 30 interests** (`src/lib/pools.ts:1-16`), no duplicates. `src/lib/tech.ts` must re-group exactly these 54 names — adding a 55th to satisfy the brief's count would be data invention.
2. Brief §6 lists `FitMeter`; baseline has `FitGauge` (`src/components/FitGauge.tsx`). Rename is owned by the engineer.
3. The repo's `AGENTS.md:1-9` contains Next.js agent rules, but there is **no Next.js dependency** (verified: not in `package.json`, only Vite/React/Express). Treat as stale noise; do not add `"use client"`/Next directives. Existing `"use client"` lines in `src/lib/session.ts:1` and `src/lib/apikey.ts:1` are dead cargo-cult artifacts.

---

## 1. Executive summary

The baseline is a **single-scroll demo page**, not a product workspace: 4 marketing/explainer sections, an optional Gemini
key form, one form, then results appended underneath, then a mentor chat. There is **no navigation, no routing, no selected-idea
concept, no document workspace, no ZIP/copy/preview, no agent handoff**, and the provider UI directly contradicts the
NVIDIA-only policy. The CSS is one hand-maintained sheet with a coherent but wrong design language (teal/orange "flat SaaS"),
no spacing scale, no elevation, two media queries, and measured contrast failures on the exact labels the design brief says
to use "sparingly". The three result cards are structurally identical, only the first shows features, and "Top pick" makes
the other two explicitly second class — the precise anti-pattern the brief forbids.

Ten findings that determine the redesign (details and evidence in §5–§8):

- **A1** One page = one `<main>`; no shell, no rail, no hash routing, no view switching (`src/App.tsx:45-150`).
- **A2** Three identical cards + a full `ResearchPanel` mounted under **each** idea (`src/components/ResultsList.tsx:47-64`).
- **A3** Unequal ideas: `featured` card shows features, others do not; absolute "Top pick" badge (`IdeaCard.tsx:19,48-57`; `index.css:329-343`).
- **A4** Provider policy violated in 8 places, including a 61-line Gemini-key form and a 4-provider picker.
- **A5** Documents are not a workspace: one click fires **five separate downloads** and nothing is previewed, copied, or zipped (`ResearchPanel.tsx:65-67`).
- **A6** Measured WCAG failures: label text 2.56:1, chip text 3.74:1, fallback notice 3.07:1, input border 1.26:1, inputs have `outline:none`.
- **A7** No spacing/typography system: 36 distinct px spacing values, 13 font sizes, no shadow, all micro-labels in monospace (22 declarations).
- **A8** State is scattered per-card; research/dossier/files die on re-render, reload loses everything with no honest empty state.
- **A9** Requirements §4/§5 satisfiable today: shell 0/4, Atelier 1/6, Ideas 1/5, Project 3/7, Documents 0/6, AGENTS.md 0/1, Settings 0/1 — see §7.
- **A10** Critical integration risk: `src/lib/types.ts` is imported by the backend at runtime (`server/index.mjs:6`, `lib/sanitize.ts:1`, `lib/fallback.ts:1`, `lib/prompt.ts:1`). A "clean" type rewrite can break `npm run check` and the server entry.

---

## 2. Inventory

### 2.1 Source files

| Path | Lines | Bytes | Role | Verdict |
|---|---|---|---|---|
| `index.html` | 22 | 793 | Single document shell, Inter from Google Fonts, title/meta | **rewrite** (DM Sans, theme-color) |
| `src/main.tsx` | 10 | 229 | `createRoot` + `StrictMode` + `index.css` import | keep, extend imports |
| `src/App.tsx` | 151 | 5,690 | Everything: page frame, explainer copy, form, results, save, mentor, footer | **rewrite** → shell + router + state root |
| `src/index.css` | 584 | 16,808 | Entire design system: tokens, base, every component | **rewrite** (single writer: engineer) |
| `src/components/IdeaForm.tsx` | 149 | 4,986 | Profile form + generate fetch + validation | **rewrite** (split into 6 components) |
| `src/components/ResultsList.tsx` | 67 | 1,968 | Meta strip, fallback notice, loop of cards + research panel | **replace** (IdeaBoard) |
| `src/components/IdeaCard.tsx` | 108 | 3,288 | Card: meta, title, summary, why, gauge, features (featured only), stack, roadmap, save | **replace** (IdeaSheet) |
| `src/components/FitGauge.tsx` | 14 | 511 | 12-segment gauge, magic 3/6/9/12 fill | **replace** (FitMeter) |
| `src/components/ResearchPanel.tsx` | 146 | 5,516 | Per-card research fetch, dossier, 5-file download loop | **replace** (ResearchStation + Documents) |
| `src/components/MentorChat.tsx` | 97 | 3,178 | Chat turns, optimistic send, error handling | **rewrite** (MentorStation) |
| `src/components/ApiKeyField.tsx` | 61 | 1,808 | Gemini key form + sessionStorage key status | **delete** (obsolete provider UI) |
| `src/components/ModelPicker.tsx` | 35 | 1,067 | 4-provider `<select>` (auto/zen/gemini/nvidia) | **delete** (obsolete provider UI) |
| `src/components/SkillPicker.tsx` | 49 | 1,736 | 54 flat chips + random fill | **replace** (TechPalette + SkillSummary) |
| `src/components/InterestField.tsx` | 62 | 2,091 | Comma input + 6 random suggestions + random fill | **rewrite** (InterestComposer) |
| `src/lib/types.ts` | 65 | 1,531 | Data model; **shared with backend at runtime** | **preserve + additive only** |
| `src/lib/pools.ts` | 25 | 1,276 | 54 skills, 30 interests, `pickRandom` | keep (source of truth for `tech.ts`) |
| `src/lib/session.ts` | 17 | 354 | `sessionStorage` session id | keep |
| `src/lib/apikey.ts` | 23 | 547 | Gemini key in sessionStorage | **delete** |
| `src/lib/model.ts` | 13 | 378 | Model preference in sessionStorage | **delete** |

**Hooks: 0 custom hooks. Context: 0. Router: 0. Lazy routes: 0. Tests for components: 0.** All state is local `useState`.

### 2.2 Configuration / tooling

| Path | Relevant facts |
|---|---|
| `package.json` | `"type":"module"`; scripts `dev` (concurrently server+vite), `dev:client`, `dev:server`, `build` (vite), `start`, `check`, `test:frontend`. Runtime deps: react, react-dom, lucide-react 1.84.0, express, @supabase/supabase-js. Dev: vite 6, TS 5.9, playwright, concurrently. **No router / animation / CSS framework / markdown lib** — matches brief §2.7. |
| `vite.config.ts` | React plugin; `@` → `src`; dev port 5173; `/api` proxy → `localhost:4000`; build outDir `dist`. |
| `tsconfig.json` | ES2022, `strict`, `noUnusedLocals`, `noUnusedParameters`, `jsx: react-jsx`, `noEmit`, `include: ["src","vite.config.ts"]` → **`server/`, `lib/`, `api/` are not typechecked**. |
| `index.html` | `lang="en"`, title, description, Inter 400/500/600/700. **No theme-color, no color-scheme, no favicon.** |
| `.env.example` | Provider variable names only (LLM/GEMINI/NVIDIA/ZEN + Supabase). Frontend never reads env; no secrets in client today. |
| `AGENTS.md` / `CLAUDE.md` | Next.js-only rules + `@AGENTS.md`; framework mismatch (see §0). Brief §2.9 requires they stay. |

### 2.3 Backend touchpoints the redesign must respect (read-only for the frontend team)

| Interface | Facts verified in `server/index.mjs` |
|---|---|
| `POST /api/generate` | Body limit 1 MB (`:14`). Requires ≥1 interest **or** ≥1 skill (`:56`). `difficulty` normalized, invalid → `medium` (`:65-70`). `duration_weeks` 1–52, `count` 3–20 (`:72-80`). Response `{ok, source, provider, requested_count, returned_count, discarded_count, ideas}` (`:182-190`); `provider` is `null` on fallback (`:109-110`). **Returned ideas can be fewer than `count`** if the model returns fewer and sanitisation keeps them. |
| `POST /api/ideas` | Requires `session_id` (`:195-198`) and a sanitizable `idea` (`:200-203`); 201 `{ok,id}`, 422 validation, 500 `internal_error` + message `"Could not save the idea."` when DB is off (`:226-229`). |
| `POST /api/mentor` | Requires `idea_id` + `session_id` + `message` (`:266-268`); history filtered to 20 turns (`:270-278`); **404 `idea_not_found` unless the idea was actually saved** (`:280-290`); reply `{ok,source,intent,reply,message_id}`. With DB off the route returns 500 before any reply (`:287-289`). |
| `POST /api/research` | Accepts the same profile body + `idea`; `research` not required; returns `dossier` with the 7 fixed fields (`:336-365`). |
| `POST /api/project-files` | Accepts `idea` + profile + optional `research`; returns exactly 5 keys `PRD.md, BRAIN.md, ARCHITECTURE.md, PLAN.md, PLAN-DAY.md`, each full markdown (`:390-415`). Missing model output is merged from the deterministic pack (`:395-401`). |
| LLM latency | 45 s per provider timeout, up to 3 retries, providers tried in order, calls **serialised** behind a single queue (`lib/llm.ts:1-6,91-98,184-195`). Worst case a user can wait minutes; generate/research/files calls queue behind each other. UI must show honest long-running state and never depend on a fast response. |
| Fallback | Always HTTP 200 with `source:"fallback"` and deterministic, plausible content (`lib/fallback.ts:131-167,190-224,226+`). `why_fits` can be an empty string if the model omitted it; arrays can be empty; strings can be long. |

### 2.4 Test assets

| Path | Status |
|---|---|
| `scripts/check-logic.mjs` | 29 assertions, imports `lib/sanitize.ts` + `lib/fallback.ts` → which import `src/lib/types.ts` at runtime. **Must stay untouched and green** (brief §2.1). |
| `scripts/frontend-test.mjs` | 28 Playwright checks against the old UI. Will fail by design after provider removal: model picker (`:31-35`), Gemini key heading (`:27`), `.sec li` (`:28`), `.picker-grid` (`:46-51`), count control (`:65-67`), `.idea.featured` (`:91`), 5 download events (`:101-105`), etc. QA owns the rewrite. |

---

## 3. Current user journey (verified from source)

1. **Land** on a single `<main class="wrap">` (`App.tsx:45-54`). Above the fold: brand kicker + h1 + lead, then three explainer sections "What SYNTH EOS does" (01), "What it is capable of" (02), "Who it is for" (03) — roughly 100 lines of copy before any control (`App.tsx:56-93`).
2. **Provider detour**: "Your own Gemini key" section 04 (`ApiKeyField.tsx:14-58`), optional, stores key in `sessionStorage` and injects it into every later request.
3. **Step 1 — profile** (`App.tsx:97-110`): interests free-text with comma parsing + 6 random suggestions (`InterestField.tsx`), 54-chip skill grid with a "Random" fill (`SkillPicker.tsx`), difficulty select (5), **model select (4 providers)** (`ModelPicker.tsx`), weeks number (default 12), ideas count (default 4, min 3), CTA. Validation requires **interests or skills AND at least one skill** (`IdeaForm.tsx:45-52`) — stricter than the API and than brief §4.
4. **Generate** → POST `/api/generate` with `count`, `user_model`, `user_api_key` (`IdeaForm.tsx:55-68`). Button shows a spinner dot + "working" blink text (`IdeaForm.tsx:142-146`); no progress, no cancel, no elapsed time, no duplicate-click protection beyond `disabled`.
5. **Step 2 — ranked ideas** appended below the form (`ResultsList.tsx:30-65`): mono meta strip, amber fallback notice, then 3–4 identical cards. Card: rank numeral, domain/difficulty/weeks, title, summary, "Why it fits", 12-segment gauge + band, match chips, features (**first card only**), stack chips, roadmap blocks, save button. Under **every** card a `ResearchPanel` with two buttons.
6. **Research** is per-card and per-click (`ResearchPanel.tsx:27-48` → `/api/research`), rendering 7 dossier sections inline. 3 cards = 3 isolated dossier states.
7. **Documents**: "Full project files" is disabled until research ran on that card (`ResearchPanel.tsx:81`), then fires `/api/project-files` and immediately downloads **5 markdown files in a loop** (`:65-67`). No preview, names, sizes, copy, or ZIP; only a one-line green note (`:139-143`).
8. **Save** (per card) → `/api/ideas`; the button stays disabled with "Saved — mentor ready" (green). With DB off it returns 500 and the error appears **outside the results list**, below all cards (`App.tsx:131-136`) — far from the trigger.
9. **Step 3 — mentor** appends at the very bottom only after a successful save (`App.tsx:138-143`): chat with optimistic user turn, error drops the optimistic turn (`MentorChat.tsx:44-48`), no heading, an unused `ideaTitle` prop (`MentorChat.tsx:11-12`).
10. **Footer** (`App.tsx:145-148`).
11. **Reload** → everything lost except `sessionStorage` session id, optional key, optional model. No routing, no deep links, browser Back leaves the app. There is no way to revisit a previous generation without regenerating.

**Failure paths in the journey:** generate error shown inline in the form (`IdeaForm.tsx:135-140`, `▲` glyph); fallback is honest in copy (`ResultsList.tsx:40-45`) but `provider` is shown only for LLM (`ResultsList.tsx:37`); save 500 error is displaced and offers no retry affordance beyond the original button; mentor is unreachable when DB is off (by the time it renders, save succeeded — impossible here) and there is no "why is this locked" explanation anywhere.

---

## 4. Current state ownership (who owns what)

| State | Where | Lifetime | Problems |
|---|---|---|---|
| `interests, skills, difficulty, weeks, count, model` | `IdeaForm.tsx:29-34` | lost on unmount | Never visible outside the form; Automatic mode impossible because skills are mandatory. |
| `ideas, source, provider, lastInput` | `App.tsx:9-12` | lost on reload | `lastInput` duplicates the input state; `provider` is cosmetic. |
| `savedId (DB), savedClientId, savedTitle, saving, saveError` | `App.tsx:13-17` | lost on reload | Save lifecycle global; no per-idea state; no retry state; error rendered far from origin. |
| `dossier, files, pending, filesPending, error, source` | `ResearchPanel.tsx:20-25` | **per card**, lost on generation/remount | Three copies; research for one card is invisible to Documents/Project; files only exist in the card. |
| `turns, input, pending, error` | `MentorChat.tsx:13-16` | lost on reload | No per-idea isolation; history is component state, not durable (fine, but must be scoped to selected idea). |
| `session id` | `src/lib/session.ts` | `sessionStorage` | Good; keep. |
| `Gemini key`, `model choice` | `apikey.ts`, `model.ts` | sessionStorage | **Obsolete; delete.** |

**There is no selected idea.** The concept `selectedIdeaId` does not exist; consequently Project/Documents views cannot be built without lifting state to the shell. This is the single largest architectural change in the redesign.

---

## 5. CSS architecture analysis — `src/index.css`

### 5.1 Measured facts

| Metric | Value | Consequence |
|---|---|---|
| Lines / bytes | 584 / 16,808 | One 16.8 kB sheet; no layers, no modules, no `@layer`, no scope |
| Rule blocks | 106 | Flat, global namespace |
| Media queries | **2** (`:217` form-grid at 700px; `:579` reduced motion) | No rail/desktop/mobile layout; nothing at 1024/768/390/360 |
| `!important` | 2 (both in the reduced-motion block) | Acceptable, but only global animation kill — no transform/opacity choreography |
| `px` occurrences | 180 | No `rem` except `<h1>` clamp; zoom-hostile, no spacing scale |
| Distinct spacing values | 36 (`1,1.5,2,3,4,6,7,8,9,10,11,12,13,14,15.5,16,18,19,20,22,26,28,38,40,44,48,60,120,220,700,940,999…`) | Brief scale is 4/8/12/16/24/32/48/64/96 — current values are ad hoc |
| Hex colours | 36 (24 tokens + hardcoded `#FFFFFF` ×9, plus rgba ×4) | Token set is a brand palette, not semantic roles; no dark/emphasis surface roles |
| `var(--…)` uses | 175 | Tokenised enough to prove the concept, not enough to constrain it |
| Font sizes | 13 distinct: `10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15.5, 18, 19, clamp(28,4.5vw,40)` | No modular scale; brief mandates hero `clamp(2.9rem,6vw,4.5rem)`, section `clamp(1.7rem,3vw,2.5rem)`, 1.25–1.6 card titles |
| Monospace declarations | 22 | Micro-labels, chips, meta, errors, gauge, footer all mono — the old visual signature; new identity is DM Sans only |
| Border radii | `--r-sm:8px`, `--r-md:12px`, `--r-full:999px` + hardcoded `2px` ×2, `50%`, `0 var(--r-sm) …` | Brief: 2px small, 4px default, 10px cards, 999 only status dots |
| Shadows | **1** — the focus ring `0 0 0 3px rgba(13,148,136,.22)` (`:141`) | No elevation at all; “layered surfaces” requirement unmet |
| Keyframes | 2 (`spin`, `blink`), both infinite | `blink` is decorative infinite animation, forbidden by brief §5 motion |
| Transition tokens | `150ms ease` / `200ms ease` | Brief: 140–220 / 260–360 with cubic-bezier curves |
| Dead / unreachable rules | `.empty-state` in results unreachable; `.keyrow/.key-status` die with ApiKeyField; `.top-pick` dies; `.btn-cta` orange; `.sec` explainer | Rewrite, don't patch |

### 5.2 Token layer

`:root` (`:9-50`) defines 24 colour variables with a **brand-palette** naming model (`--teal-600`, `--orange-600`, `--amber-…`, `--red-…`, `--slate-…`), i.e. names describe hue, not role. There are no spacing, type-scale, radius-scale, motion-curve, elevation, layout, or z-index tokens. Consequences:

- `--teal-600` is used for text, borders, gauge fill, accent dots and focus rings — one variable serving four incompatible contrast/weight roles. It measures **3.74:1 on white** (normal text) and **3.59:1 on `--teal-50`** — below 4.5.
- `--line: #99F6E4` is the input/select border and measures **1.26:1 on white**, far below the 3:1 non-text minimum (WCAG 1.4.11).
- `--surface:#FFFFFF` + `--paper:#F0FDFA` is the only surface pair; no warm-white/stone/forest layering exists. The required stone-background → warm-white-card → forest-emphasis stack must be built from scratch.
- `--r-full:999px` is used on chips, rank numerals, top-pick badge, small buttons and status tags — blanket pill styling, which the new radius rules restrict to status dots.

### 5.3 Selector, specificity and duplication problems

- **One concept, five rule blocks.** "Chip" is spread across `.chip` (`:393-402`), `.chip.match` (`:403-408`), `.picker-grid button.chip` (`:419-433`), `.picker-grid button.chip.match` (`:446-453`), `.picker-suggest button.chip` (`:454-464`). Selected-state colours are declared **twice** (`:403-408` and `:446-453`); hover behaviour differs between the two pickers; adding a third chip context would require a sixth block. This is the direct cause of the "settings-shaped" UI the brief rejects.
- **Specificity escalation instead of variants.** State selectors combine element + two classes (`.picker-grid button.chip:hover:not(.match)`), so any override needs matching specificity. New code must use variant classes, not descendant element selectors.
- **Layout utilities are component styles.** `.form-grid` (`:216-217`) bakes the 2-column form layout; `.chiprow` (`:467`) is a flex wrapper; `.keyrow` (`:210-211`) lays out a form that will be deleted; inline `style={{ display:"grid", gap:10 }}` is repeated because no stack primitive exists (`ResearchPanel.tsx:76`, `MentorChat.tsx:63`).
- **Cross-section leakage.** `.sec` styles the explainer (`:175-207`) *and* wraps the API-key form (`ApiKeyField.tsx:15`); `.form-error` is used for form, save and research errors; `.idea-block-label` is reused inside `.dossier` (`ResearchPanel.tsx:99-135`). Components cannot be changed independently.
- **Redesign implication:** the current sheet cannot be "tuned". It must be replaced with a token layer + primitives (`Button`, `Notice`, `Field`) + per-view composition classes; see `05-OWNERSHIP.md` §9.

### 5.4 Responsive behaviour

- Only one content breakpoint (`@media (max-width:700px)` → single column form, `:217`) and the global reduced-motion block. No 1024 breakpoint (desktop nav), none at 768, none at 390/360.
- `.wrap { max-width: 940px; padding: 44px 22px 60px }` (`:148`) — a centred document width; the required narrow forest nav rail and offset main column do not exist.
- `.picker-grid { repeat(auto-fill, minmax(120px,1fr)) }` (`:418`): 54 chips become a ~9-row wall at 360 px (2 columns) — the brief's single biggest Atelier problem; category grouping plus a chosen-summary is mandatory.
- `.keyrow input { min-width: 220px }` (`:211`) + `.keyrow { flex-wrap: wrap }` merely tolerates overflow.
- `html, body { overflow-x: clip }` (`:54`) **masks** horizontal-overflow defects. QA's current check `documentElement.scrollWidth > clientWidth` can silently pass; the new suite must also assert element bounding boxes stay inside the viewport.
- `.meta-strip` (`:308-315`), `.btn { white-space:nowrap }` (`:87`) and `.chat-form` (`:551-552`) have no small-screen treatment; `.gauge .seg` is flex-1 and fine.
- `h1` is `clamp(28px,4.5vw,40px)` — the only fluid type in the sheet; the mandated hero (`clamp(2.9rem,6vw,4.5rem)`) and section scale are absent.

### 5.5 Motion

Two tokens (`--t-fast:150ms ease`, `--t-base:200ms ease`) applied ad hoc to background/border/transform. There are **no sectional/view transitions, no entrance choreography, no stagger, no `prefers-reduced-motion` choreography** (only global `animation:none; transition:none` at `:579-584`). `@keyframes blink` (`:252-259`) runs forever while generating. Motion is not a system; the motion engineer must own a token-based layer.

### 5.6 Inline styles (13 occurrences — drift evidence)

| File:line | Value | Problem |
|---|---|---|
| `App.tsx:97,132,139` | `marginTop: 26 / 18 / 26` | Section rhythm decided in JSX; 26 is off-scale |
| `ResultsList.tsx:31` | `marginTop: 26` | Same magic number duplicated |
| `IdeaForm.tsx:136` | `marginTop: 14` | Different error margin than other errors |
| `MentorChat.tsx:63,77,90` | `display:grid;gap:10`, `marginTop:12`, `marginTop:12` | Stack primitive missing; error spacing disagrees with `IdeaForm` |
| `ResearchPanel.tsx:76` | `display:grid;gap:10` | Duplicate stack |
| `IdeaCard.tsx:37,90` | `marginTop:8`, `marginTop:"auto";alignSelf:"flex-start"` | Sticky save-button hack pushes layout into JSX |
| `InterestField.tsx:53` | `marginTop:8` | Duplicate |
| `ApiKeyField.tsx:24` | `height:10` | Spacer div |

The redesign obligation is explicit: **zero inline `style=` in `src/**`** except computed values that cannot be expressed as a class (there should be none in this UI).

### 5.7 Accessibility issues measured against the brief's floor

| # | Issue | Evidence | WCAG / brief ref |
|---|---|---|---|
| 1 | Muted label/body text fails contrast | `--slate-400 #94A3B8` on white = **2.56:1**, used for `.idea-block-label` (`:379`), `.hint` (`:227`), `.fit-band.weak` (`:510`), placeholder (`:144`) | 1.4.3 (4.5:1) |
| 2 | Teal chip/label text fails | `--teal-600` on white = **3.74:1**, used `.chip` text (`:401`), `.fit-band.strong` (`:508`), `.sec-head .num` on `--teal-50` = 3.59 | 1.4.3 |
| 3 | Warning notice text fails | amber-600 on amber-50 = **3.07:1** (`:266-273`) | 1.4.3 |
| 4 | Input border invisible | `--line` on white = **1.26:1** (`:129`) | 1.4.11 (3:1) |
| 5 | Form inputs remove outline | `input:focus-visible { outline:none; box-shadow: 0 0 0 3px rgba(...) }` (`:138-142`) — no 2 px outline ring | 2.4.7 / brief §5 |
| 6 | Touch targets below 44 px | `.btn-small` ≈24 px tall (`:108`), `.picker-grid button.chip` = 38 px min-height (`:421`), default `.chip` ≈23 px | 2.5.8 / brief §5 |
| 7 | Unassociated control label | `<label>Skills — select, don't type</label>` has no `htmlFor`/`id` and the group is a div with `aria-label` (`IdeaForm.tsx:98`; `SkillPicker.tsx:30`) | 1.3.1, 3.3.2 |
| 8 | Landmark misuse | `<header>` and `<footer>` nested inside `<main>` (`App.tsx:47,145`); no `<nav>`; single `<main>` holds everything | 1.3.1 / brief §5 |
| 9 | No live announcements | Generate results, save outcome, dossier arrival, download completion are not announced; only `aria-busy` on the button (`IdeaForm.tsx:142`) | 4.1.3 |
| 10 | Heading outline wrong | 4 × `<h2>` for explainer + key sections, then idea `<h3>`; results section has no heading at all (`ResultsList.tsx:32`) | 1.3.1 / brief one-`h1`, sectioned views |
| 11 | Improvised glyph icons | `▲` error marker repeated with no accessible semantics (`IdeaForm.tsx:137`, `App.tsx:133`, `ResearchPanel.tsx:92`, `MentorChat.tsx:91`); `✓` (`SkillPicker.tsx:41`); `◎`/`◆` match markers (`IdeaCard.tsx:40`); `+`/`·` used as iconography | brief §2.8 (Lucide only) |
| 12 | Decorative infinite animation | `@keyframes blink` loops while pending (`:252-259`) | brief §5 motion |
| 13 | Gauge encoded by segments+colour only? | `role="img"` + `aria-label` is present (`FitGauge.tsx:6`) — acceptable, but band word is a separate span and the 12 segments carry no text | keep text + shape distinction in FitMeter |
| 14 | No skip link / focus management | none in `App.tsx`; `main` has no `tabIndex={-1}` target | 2.4.1 |

### 5.8 Dead and unreachable styles

- `.empty-state` in `ResultsList.tsx:26-28` is **unreachable**: `App.tsx:112` only renders `ResultsList` when `ideas.length > 0`.
- `.keyrow`, `.key-status`, `.mono`-key styling (`:64,209-213`) die with `ApiKeyField`.
- `.top-pick`, `.idea.featured` (`:329-343`) must disappear: brief §4 removes "top pick" emphasis.
- `.btn-cta` (orange-700, `:93-95`) and every orange/amber token contradict the mandated palette; `--orange-*`, `--amber-*`, `--red-*`, `--green-*` will be replaced by `success/warning/error/info` roles.
- `.sec`, `.sec-head`, `.num`, `.kicker`, `.page-footer` describe the marketing page, not the product shell (Guide may reuse the *editorial numbered-section* idea, not these rules).
- The comment header (`:1-7`) claims "accessibility-checked pairs" and "8 states"; measured contrast and state coverage contradict it — treat CSS comments as unverified.

---

## 6. Previous design mistakes (evidence-based)

> These are the mistakes the redesign must not repeat. Each has a file:line anchor and a concrete obligation (O#) carried into §10 and `05-OWNERSHIP.md`.

### M1 — Generic, identical cards and repeated layouts
Three results are the same `.idea` block (`index.css:318-343`) with the same sub-block cadence: meta row → title → summary → why → gauge/chips → features (conditional) → stack → roadmap → save (`IdeaCard.tsx:17-107`). Each is followed by the same `ResearchPanel` (`ResultsList.tsx:49-62`). The explainer repeats the identical `.sec`/`.sec-head`/`.num` construction four times (`App.tsx:56-93`, `ApiKeyField.tsx:15-19`), and the form is a uniform 2-column `.field` grid (`IdeaForm.tsx:92-134`). **Nothing in the composition differentiates an idea from an essay or a settings panel.**
→ **O1:** three ideas must share *data contracts* but not *composition*; IdeaSheet must be asymmetric editorial (rank numeral as architectural element, title/why/stack as distinct zones), and no two views may reuse the same block skeleton.

### M2 — Weak hierarchy, tool buried under marketing
The h1 is a marketing claim ("Tell us what you know…", `App.tsx:49`), ~100 lines of copy precede the first control (`App.tsx:56-93`), the working tool is labelled "Step 1" in 11.5 px mono (`App.tsx:98`), and results appear as an unlabelled section with no heading (`ResultsList.tsx:31-32`). The mentor is a section labelled "Step 2" that only appears at the bottom after a save (`App.tsx:138-143`). There is no visual answer to "where am I / what do I do next".
→ **O2:** shell + `ViewHeader` must make view identity and the next action explicit; Atelier is a first-class view, not content below marketing; each view owns one h1 and a numbered section system (01…).

### M3 — The "top pick" pattern directly violates the brief
`featured={i === 0}` (`ResultsList.tsx:53`) drives an absolute orange "Top pick" badge (`IdeaCard.tsx:19`; `index.css:330-343`), a 1.5 px teal border (`:329`), and **features are rendered only for the featured idea** (`IdeaCard.tsx:48-57`). The other two are visibly lower-value and structurally incomplete.
→ **O3:** remove `featured` entirely; all three ideas render the same field set, same interaction affordances, rank numerals 01/02/03 only; selection is user-driven in Project/Documents.

### M4 — Arbitrary positioning and spacing
Absolute badge offset `top:-11px` (`index.css:331-332`); inline section margins 26/18/14/12/8 px decided in JSX (§5.6); `26`, `22`, `18`, `14`, `10`, `6`, `3` px rhythm — none on the mandated 4/8/12/16/24/32/48/64/96 scale; transition durations 150/200 ms vs mandated 140–220/260–360; radius 8/12 vs mandated 2/4/10. Each screen was tuned independently.
→ **O4:** one spacing scale, one radius scale, one motion scale, one type scale, defined once as tokens and used only via classes; zero inline styles.

### M5 — Weak icon treatment
No icon system is used at all: the same 7-path "random" SVG is hand-copied into `SkillPicker.tsx:20-26` and `InterestField.tsx:36-42`; a third inline SVG check in `IdeaCard.tsx:94-96`; unicode `▲ ✓ ◎ ◆ + ·` stand in for icons (see §5.7 #11). No icon conveys nav, document type, copy, download, lock, or provider state — all text.
→ **O5:** every icon comes from `lucide-react` (one family, consistent stroke, tree-shaken named imports) plus the single custom `BrandMark`; icons are decorative (`aria-hidden`) or accompanied by accessible names; **no icon-only control without a label**; no unicode glyphs as UI icons.

### M6 — Provider UI contradicts the NVIDIA-only requirement
The obsolete provider UI is not a small remnant — it is a first-class part of the page: a 61-line Gemini-key form with status copy (`ApiKeyField.tsx:1-61`), a four-option provider picker (`ModelPicker.tsx:16-21`), provider/key plumbing in every request (`IdeaForm.tsx:34,65-66`; `ResearchPanel.tsx:34,57`; `MentorChat.tsx:37`), two storage libs (`apikey.ts`, `model.ts`), a capability bullet advertising it (`App.tsx:78`), and README copy (`README.md:54`). Measured references are listed in §7.
→ **O6:** delete `ApiKeyField`, `ModelPicker`, `src/lib/apikey.ts`, `src/lib/model.ts`; every request sends `user_model:"nvidia"` and **no** `user_api_key` (verified by grep in the integration checklist); Settings may *state* the policy and show health, but exposes no key field and no provider choice; the Guide bullet must be rewritten (see O14).

### M7 — Cramped, unusable document/download UX
Documents are a by-product of a per-card button: disabled until research (`ResearchPanel.tsx:81`), then five separate `download()` calls in a loop (`:65-67`) — browsers commonly block multi-download, filenames are only sanitised (`:66`), Blob URLs are revoked synchronously (`:13`), nothing is previewed, copied, named, sized, or zipped, and after reload the "documents" are gone. There is no document navigation, no reading typography, no regenerate, no loading skeleton, no per-document error state.
→ **O7:** dedicated Documents view: 5-document navigator with active state, generous Markdown preview (escape-first hand-written renderer), copy, per-document download, full-set ZIP, regenerate, loading/error states, and the AGENTS.md handoff as a distinct sixth deliverable assembled in-browser.

### M8 — Accessibility treated as a stylesheet footer
The reduced-motion block is the only global concession (`index.css:579-584`); the rest is ad hoc: measured contrast failures on labels/chips/notice/borders (§5.7 #1-4), `outline:none` on inputs (#5), 24–38 px touch targets (#6), an unassociated skills label (#7), landmark misuse (#8), no live regions (#9), broken heading outline (#10), no skip link (#14). `aria-pressed` on skill chips (`SkillPicker.tsx:36`) and `role="alert"` on errors (`IdeaForm.tsx:136`) are the good parts to preserve.
→ **O8:** the brief's a11y floor is a build gate: semantic landmarks, one h1 per view, labelled controls, `aria-pressed`/`aria-current`, visible 2 px forest focus ring, 4.5:1 text, 3:1 UI borders, 44 px mobile targets, keyboard-complete, reduced-motion choreography, live announcements for async results.

### M9 — State/lifecycle mistakes
`ResearchPanel` fetches are per card (`ResearchPanel.tsx:20-25`) so the same idea can be researched three times across views and lost on remount; generation replaces `ideas` and clears `saved*` (`App.tsx:100-107`) but not `lastInput` typo-safety; reload silently resets to an empty page with no explanation; `savedId` and `ResearchPanel.files` are the only places downstream state exists. Optimistic mentor turn is deleted on error (`MentorChat.tsx:44-48`), losing the user's message. Duplicate React keys are possible because LLM text arrays are rendered with `key={string}` (`IdeaCard.tsx:52,63,75`; `ResearchPanel.tsx:104-134`) — duplicate strings in model output produce console key warnings (QA requires a clean console).
→ **O9:** lift state to shell with an explicit state machine (§ `05-OWNERSHIP.md` §3), key arrays by index-composite, keep user input on error, and define invalidations (new generation clears selection/documents/save/research/mentor).

### M10 — Missing product architecture (nothing to extend)
One screen, zero routes, zero hooks, zero shared components beyond `FitGauge` (14 lines). Every requirement in brief §4 (six views, gates, modes, palette, deep dive, documents, handoff, settings) has no seam to attach to. This is why the redesign is a rewrite of composition, not a restyle.
→ **O10:** build `AppShell` + hash router + shared primitives first; views compose shared components; `src/lib/` gains `routes.ts`, `api.ts`, `tech.ts`, `markdown.ts`, `zip.ts`, `format.ts` (see ownership contract).

---

## 7. Requirement gap analysis (brief §2/§4/§5/§6 vs baseline)

| Brief item | Status | Evidence / note |
|---|---|---|
| §4 Shell: forest nav rail ≥1024, brand mark, 6 destinations, active indicator; mobile bottom nav; content offset | **ABSENT** | No `<nav>`, no rail, one `<main>` (`App.tsx:45`) |
| §4 Hash routing `#/atelier…#/settings`, back/forward | **ABSENT** | No router, no `location.hash` usage anywhere in `src/` |
| §4 Six views (Atelier, Ideas, Project, Documents, Guide, Settings) | **ABSENT** | One view; Guide copy exists only as marketing sections; Settings has no analogue |
| §4 Gates (Ideas after generation; Project/Documents after selection; Documents after files) | **ABSENT** | Conditional render only (`App.tsx:112,138`); no disabled states or reasons |
| §4 Exactly three ideas, remove count, no top-pick emphasis, rank numerals | **VIOLATED** | Count UI default 4, min 3 (`IdeaForm.tsx:33,123-133`); "Top pick" + featured-only features (`IdeaCard.tsx:19,48`; `index.css:329`) |
| §4 Generation modes Automatic/Customized, default Automatic, progressive disclosure, ≥1 interest **or** ≥1 tech | **ABSENT** | One flat form; client *requires* a skill even when interests exist (`IdeaForm.tsx:45-52`), contradicting the API (`server/index.mjs:56`) |
| §4 Technology palette grouped by 9 categories from `src/lib/tech.ts`, keyboard, `aria-pressed`, chosen summary | **PARTIAL** | Flat 54-chip generator (`SkillPicker.tsx:30-46`); `aria-pressed` good (`:36`); no groups, no summary, no removal affordance, plus a Random fill |
| §4 Deep-dive sections mapped only to real payload fields | **PARTIAL** | All fields are rendered somewhere but distributed inside the card (`IdeaCard.tsx`), not a deep-dive view; research sits per card; mentor per saved idea |
| §4 Documents workspace (nav, preview, safe Markdown, copy, per-doc download, ZIP, regenerate, loading/error, ≥14 px body) | **ABSENT** | See M7 |
| §4 AGENTS.md handoff: distinct sixth deliverable, assembled in-browser, labeled, copy+download, in ZIP | **ABSENT** | No code path |
| §4 Save + mentor with honest DB-off error and unlocked mentor | **PARTIAL** | Save exists (`App.tsx:19-43`); error displaced (`:131-136`); mentor only rendered after save, no locked explanation, no 404/500 recovery UI |
| §4 Remove Gemini key + model picker; always `user_model:"nvidia"`, no `user_api_key`; retire libs | **VIOLATED** | 8 UI files reference provider/key; measured refs: `ApiKeyField.tsx:2,5,6,17,22,29,32`; `IdeaForm.tsx:3,4,34,65,66`; `ResearchPanel.tsx:3,4,34,57`; `MentorChat.tsx:3,37`; `ModelPicker.tsx:19`; `apikey.ts:3,5`; `model.ts:5,9`; `App.tsx:78` |
| §4 `index.html`: DM Sans, keep title/meta, add theme-color | **VIOLATED** | Inter link (`index.html:10`); no theme-color; title/meta present |
| §5 Palette tokens (forest/deep-forest/muted-forest/soft-sage/pale-sage/stone/warm-white/ink/muted-ink/border-stone + 4 semantics) | **VIOLATED** | Teal/orange/amber/red/green/slate palette (`index.css:11-38`) |
| §5 DM Sans only 400–700; hero/section/card/body/supporting/meta scale; line-heights; 66ch | **VIOLATED** | Inter + 13 ad-hoc sizes + 22 mono labels (`index.css:41-42`) |
| §5 Spacing 4/8/12/16/24/32/48/64/96; radius 2/4/10/999-status-only; 1 px borders; warm low shadow | **VIOLATED** | 36 ad-hoc px values; radius 8/12/999 + 2; one box-shadow (focus ring) |
| §5 Composition: asymmetric editorial grid, numbered sections, architectural rules, layered surfaces, no identical-card repetition | **VIOLATED** | See M1/M2/M4 |
| §5 Motion 140–220 / 260–360 cubic-bezier, stagger ≤60 ms, no infinite decorative, reduced motion | **VIOLATED** | 150/200 ms ease; infinite `blink`; only global animation kill |
| §5 Accessibility floor | **PARTIALLY VIOLATED** | §5.7 above; keep and extend the good parts: `aria-pressed` chips, `role="alert"` errors, `aria-busy`, focus rings on `.btn` |
| §2.1 Frontend only / no backend contract change | **HOLDS** | Baseline untouched; the redesign must keep it that way (`git status` allowed files only) |
| §2.3 No fabricated data | **HOLDS** | All displayed data comes from API/fallback; `INTEREST_POOL`/`SKILL_POOL` are client-side input vocabularies, not product data |
| §2.6 No secrets in frontend | **HOLDS** | No `import.meta.env` secret reads; user-supplied key flow is obsolete and will be deleted |
| §2.7 Dependencies | **HOLDS** | Only react, react-dom, lucide-react (+ server deps). `lucide-react` installed but currently **0 imports** — the new UI is its first consumer |
| §2.8 Lucide only + brand mark; no emoji icons | **VIOLATED** | See M5 (unicode glyphs + hand-inlined SVGs) |
| §2.9 Keep README/docs/AGENTS/CLAUDE | **HOLDS** | Must be preserved; `README.md:54` will go stale (out of redesign scope, acceptable — note in final report) |
| §6 Component contract names/responsibilities | **ABSENT** | Only 11 monolith files, no shared primitives |

**Coverage summary:** §4 requirements met or partly met: 4 of 14. §5 identity requirements met: 0 of 9. The redesign is a
greenfield frontend composition on a preserved backend contract — exactly what the brief authorises.

---

## 8. Functional risks for the redesign (ordered by impact)

| ID | Risk | Evidence | Required mitigation |
|---|---|---|---|
| R1 | **`src/lib/types.ts` is a runtime dependency of the backend.** A "clean" type rewrite can break the server process and the 29 logic checks. | `server/index.mjs:6` imports `VALID_DIFFICULTY`; `lib/sanitize.ts:1`, `lib/fallback.ts:1`, `lib/prompt.ts:1` import types; `scripts/check-logic.mjs:2-3` → `lib/*.ts` | Treat `types.ts` as a contract: keep `VALID_DIFFICULTY` value and all exported names (`Difficulty, ModelChoice, ResearchDossier, ProjectFiles, FitBand, Fit, Idea, GenerateInput, ClientIdea, MentorIntent, MentorMessage`); additive changes only; **no `enum`/`namespace`/parameter properties** (Node type-stripping would fail); run `npm run check` after every types touch. |
| R2 | Backend is **not typechecked** (`tsconfig.json:18` includes `src`, `vite.config.ts` only), so a type change that breaks `lib/**` is only caught by `npm run check` at runtime. | `tsconfig.json:18`; `server/index.mjs`/`lib` are `.ts`/`.mjs` outside include | Keep R1; run `npm run check` + a server smoke (`npm start` by root) after integration. |
| R3 | **Long, serialised LLM latency** — worst case minutes for generate/research/files; research/files queue behind each other. UI that assumes fast success fails the product. | `lib/llm.ts:1-6` (45 s × up to 4 attempts), `:91-98` serialised queue, `:184-195` provider fallback loop | Event-handler-driven fetch (not effects), explicit pending state with status text + elapsed, disabled duplicate actions, no spinner-only feedback, never block input, honest error + retry; QA timeouts ≥150 s for document generation. |
| R4 | **`returned_count` may not be 3** even when `count:3` is requested (LLM returns fewer, sanitisation discards). Brief says "exactly three". | `server/index.mjs:119-149,186-189` returns whatever survives | Request `count:3` always; render `ideas.length` items truthfully; if `<3`, show an honest "the model returned N usable ideas" notice with regenerate — never fabricate a third card. |
| R5 | **Supabase is off** → save always 500, mentor unreachable; the brief requires honest disabled/error design. | `server/index.mjs:226-229` (500 message), `:280-290` (404/500 mentor); brief §3 | Save action with inline error + retry; MentorStation locked state explains prerequisite and DB state (health `db_configured:false`); no fake saved state; no dead-end CTA. |
| R6 | **Duplicate React keys** from untrusted string arrays → console errors, QA "console clean" fails. | `IdeaCard.tsx:52,63,75`; `ResearchPanel.tsx:104-134` use string keys | Key by index + value composite (`key={`${i}-${value}`}`) or index for display-only lists. |
| R7 | **Hash routing edge cases**: deep link without prior generation (`#/project`), unknown hash, back/forward, gate redirect loops, scroll restoration. | No routing baseline | `useHashRoute` normalises unknown → `#/atelier` (replace), gated views render an in-place locked state with reason + CTA (no redirect loop), scroll to top + focus main heading on view change, `aria-current` on nav, one h1 per view. |
| R8 | **State loss on reload.** In-memory ideas/selection/files; only session id persists. | `App.tsx` state; `sessionStorage` only for session id | Define policy explicitly (in-memory workspace, reload = fresh Atelier) and design honest empty/gated states; do not promise persistence the backend list endpoint is not needed for. QA must reload between test sections. |
| R9 | **Clipboard requires a secure context.** LAN/HTTP previews have `navigator.clipboard === undefined`. | Platform API | `copyText()` helper with `navigator.clipboard.writeText` → fallback textarea+`execCommand` → visible inline error; success announced (`aria-live`). |
| R10 | **Multi-download is blocked by browsers**; Blob URL revoked too early. | `ResearchPanel.tsx:13,65-67` | One ZIP (STORE + CRC32) for the full set; per-document single downloads only; revoke URL on a `setTimeout`/`requestAnimationFrame` after click; name files with a stable prefix. |
| R11 | **ZIP/markdown correctness** (dependency-free code) — CRC32, local headers, UTF-8 flag, DOS timestamp, filename encoding, table parsing, XSS in preview. | New `src/lib/zip.ts`, `src/lib/markdown.ts` per brief | Pure functions + unit-style checks; markdown must escape HTML **before** parsing, whitelist link schemes (`http/https/mailto`), render React nodes (no `dangerouslySetInnerHTML`); ZIP verified by extracting with a real unzip tool in QA. |
| R12 | **StrictMode double-invocation** in dev (`main.tsx:7`): effects run twice, so any fetch in `useEffect` double-calls. | `main.tsx:7` | Generation/research/save/mentor only in event handlers; health fetch in Settings must be abort-guarded/idempotent. |
| R13 | **Old Playwright suite encodes obsolete UI** and will fail after provider removal; QA must rewrite without weakening coverage. | `scripts/frontend-test.mjs:27,31-35,46-51,65-67,91,101-105` | QA owns new suite (brief §9). Architecture review checks the new suite covers gates, provider policy, documents/ZIP/markdown/copy, a11y focus, reduced motion, 6 widths. |
| R14 | **`package.json` already modified** (lucide) and `api/` is untracked at baseline; final `git status` must not be "cleaned" by agents. | §0 git evidence | Engineer must not touch `package.json`/lockfile; nobody deletes `api/`; final backend-diff check compares against this recorded baseline. |
| R15 | **Text overflow with real model output** (long unbroken stack names/URLs, very long summaries, empty arrays). | Baseline prose has `overflow-wrap` in a few places only (`index.css:169,368`) | Every text container: `overflow-wrap:anywhere`/`min-width:0`; empty arrays → omit section or honest "not provided" (never invent); test with worst-case strings (QA `break-ui` pass). |
| R16 | **Icon name drift** in `lucide-react@1.84.0` (non-standard major version). | Installed package verified: 7,388 exports; all proposed names exist (`ArrowRight, Copy, Download, FileText, FileArchive, Settings, Sparkles, ShieldCheck, Lock, LoaderCircle, RotateCcw, BookOpen, Layers, Compass, Database, Code2, Cpu, Cloud, TestTube, Smartphone, Palette, GitBranch, Clock, Info, Plus, Minus, Check, X, Menu, ChevronRight, FolderOpen, SlidersHorizontal, MessageSquare, Save, Trash2...`) | Import named icons only (tree-shakes); no dynamic string-based icon lookups; if a planned name is absent at build time, choose another verified export — do not add dependencies. |

---

## 9. What must be preserved (functional inventory for the rewrite)

Keep as behaviour (not layout): generation via `/api/generate` with `count:3`; fit ranking display using `fit.band`, `fit.matched_interests`, `fit.matched_skills`; `why_fits`; `features`; `stack`/`skills_used`; `roadmap`; research dossier (7 fields) with `source`/`provider` honesty; five project files with exact keys; per-file download; save (`/api/ideas` → `id`); mentor turns with history and intent-grounded replies; session id via `getSessionId()`; difficulty values (`low|beginner|medium|high|advanced`); week clamp 1–52; interest/skill vocabularies from `pools.ts`; `source:"fallback"` notice honesty; error notices with retry; `StrictMode`; the `@` Vite alias; `tsc` strictness; the 29 logic checks.

Do **not** preserve: provider/model UI and plumbing, "top pick" emphasis, count control, 5-download loop, marketing-first page order, teal/orange flat palette, Inter, mono micro-label system, inline styles, `.idea` card skeleton, `ResearchPanel` per card, `ApiKeyField`.

---

## 10. Redesign obligations handed to `05-OWNERSHIP.md` (traceable)

Each obligation maps to brief text and to a component/data contract in the ownership document.

| ID | Obligation | Brief ref | Owner component(s) |
|---|---|---|---|
| O1 | Distinct editorial composition per idea; no identical-card repetition; no two views share a block skeleton | §5 Composition, §4 Ideas | `IdeaSheet`, `IdeaBoard`, `ProjectNarrative`, `FeatureLedger` |
| O2 | Shell with view identity, explicit next action, one h1 per view, numbered sections | §4 Shell/Views, §5 | `AppShell`, `NavRail`, `MobileNav`, `ViewHeader` |
| O3 | Exactly 3 equally usable ideas, ranks 01/02/03, no featured/top-pick | §4 | `IdeaBoard`, `IdeaSheet`, `IdeaRank` |
| O4 | Token-only styling: spacing/type/radius/motion scales, zero inline styles | §5 | `src/styles/tokens.css` (engineer) |
| O5 | Lucide-only icon system + single custom BrandMark; no glyph icons | §2.8, §6 | all components, `BrandMark`, `IconButton` |
| O6 | NVIDIA-only: no key field, no model picker; every request `user_model:"nvidia"`, no `user_api_key`; delete libs | §2.4, §4 | `GenerateBar` + `lib/api.ts`; Settings copy |
| O7 | Documents workspace: nav, markdown preview, copy, per-doc download, ZIP, regenerate, loading/error, handoff | §4 | `DocumentWorkspace`, `DocumentNav`, `MarkdownView`, `DocumentToolbar`, `AgentHandoff`, `lib/markdown.ts`, `lib/zip.ts` |
| O8 | Accessibility floor as a gate (landmarks, h1, labels, focus ring, contrast, 44 px, keyboard, reduced motion, live regions) | §5 a11y | shared primitives + every view |
| O9 | Shell-owned state machine with explicit gates/invalidations; honest empty/disabled/error states | §4 Gates | `App` state root, route gate module |
| O10 | Views compose shared primitives; frontend libs (`routes/api/tech/markdown/zip/format`) with typed contracts | §6 | `src/lib/**` new modules |
| O11 | Generation modes (Automatic default / Customized) + §4 validation (interest OR tech) | §4 | `ModeSwitch`, `InterestComposer`, `TechPalette`, `PreferenceControls`, `GenerateBar` |
| O12 | Technology palette: 9 category groups over **exactly 54** existing names, keyboard, `aria-pressed`, chosen summary + one-click removal | §4, §0 discrepancy | `TechPalette`, `TechChip`, `SkillSummary`, `lib/tech.ts` |
| O13 | Deep dive maps only to real payload fields, sections labelled truthfully | §4 | `ProjectNarrative`, `FeatureLedger`, `StackPanel`, `RoadmapSpine` |
| O14 | Guide preserves explainer content **minus** the Gemini/provider claim; state honest limitations | §4 Guide, §4 provider | `GuideView` |
| O15 | `index.html` DM Sans + theme-color + preserved title/meta; `prefers-reduced-motion` respected by motion layer | §4, §5 | `index.html`, `src/styles/motion.css` |

**Non-negotiable for the engineer:** every one of O1–O15 is verified in the integration checklist (`05-OWNERSHIP.md` §12) and the architecture review (`07-ARCH-REVIEW.md`). A component that renders data not present in the API payload is a defect, not a design flourish.
