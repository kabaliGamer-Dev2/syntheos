# SYNTH EOS — Frontend Redesign Brief (single source of truth)

Status: authoritative for the five-agent council. Read this before touching anything.
Repo: `C:\Users\KABALI GAMER\Documents\Project\hackathon-2` (github.com/kabaliGamer-Dev2/ideaforge, branch `main`).
Baseline commit for the redesign: `8bb659b`.

---

## 1. Mission

Redesign the entire SYNTH EOS frontend as **BOTANICAL INTELLIGENCE — THE DIGITAL PROJECT ATELIER**:
a premium editorial workspace where a final-year student configures a profile, receives exactly
three ranked project ideas, opens one as a project deep dive, and generates/reads/downloads a
five-document starter pack plus a coding-agent handoff.

Not a generic AI dashboard. Not a card-grid SaaS template. Distinctive composition, controlled
hierarchy, one coherent design system, production-quality React + TypeScript + CSS.

## 2. Hard constraints (violating any of these fails the review)

1. **Frontend only.** Never modify: `server/**`, `lib/**` (backend logic), `api/**`, `vercel.json`,
   `.env*`, Supabase schema/config, `scripts/check-logic.mjs`, project docs outside `docs/redesign/`.
2. **No backend/API contract changes.** The endpoints below are fixed; consume them as-is.
3. **No fabricated data.** Never hardcode demonstration values into the product UI. Every idea,
   dossier, document, and mentor reply shown must come from a real API response (or the server's own
   deterministic fallback). If a field does not exist in the API payload, do not invent it.
4. **Provider policy: NVIDIA only.** Remove the model picker and the "your own Gemini key" field from
   the UI (obsolete provider UI). Every generation request sends `user_model: "nvidia"` and no
   `user_api_key`. Do not add any other provider UI. Do not touch provider code on the server.
5. **Preserve functionality**: generation, fit ranking display, research dossier, save idea, mentor
   chat, five-document generation, downloads (now also ZIP + copy + Markdown preview).
6. **No secrets in frontend code.** No `import.meta.env` secret reads, no keys in HTML/JS.
7. **Dependencies**: only `react`, `react-dom`, `lucide-react` (installed for icon consistency). No
   router, no animation library, no CSS framework, no Markdown library. Use platform APIs.
8. Do not use emojis as interface icons. Use `lucide-react` (one family, consistent stroke) plus the
   custom brand mark SVG (the only non-Lucide icon).
9. Do not remove `README.md`, `docs/**` (except adding `docs/redesign/**`), `AGENTS.md`, `CLAUDE.md`.

## 3. Current application (baseline, verified)

- React 19 + Vite 6 SPA, entry `src/main.tsx` → `src/App.tsx`, single screen, global `src/index.css`
  (~13 kB), Inter via Google Fonts in `index.html`.
- Components: `IdeaForm` (interests text + skill chip grid + difficulty + model picker + weeks +
  count + generate), `ResultsList` (fallback notice, idea list), `IdeaCard` (rank, fit gauge, chips,
  roadmap, save), `FitGauge` (12 segments), `ResearchPanel` (research + 5 downloads), `MentorChat`,
  `ApiKeyField`, `SkillPicker`, `InterestField`, `ModelPicker`.
- `src/lib/`: `types.ts` (data model), `pools.ts` (SKILL_POOL 55 items, INTEREST_POOL 28),
  `session.ts` (`sessionStorage`, `getSessionId`), `apikey.ts` (to be retired from UI),
  `model.ts` (to be retired from UI).
- Server listens on `:4000`, Vite dev on `:5173` proxying `/api`. `npm run dev` (both),
  `npm run build` → `dist/`, `npm start` → Express serving `dist/` + API.
- **LLM keys in `.env.local` are currently invalid (401)** → `/api/generate` returns HTTP 200 with
  `source:"fallback"` and deterministic ideas. That is the normal state for UI work here: cards
  render, `source` says fallback. **Supabase is not configured** (`db_configured:false`) → saving an
  idea returns HTTP 500 `{ok:false,error:"internal_error"}`; mentor chat therefore cannot be reached
  in this environment. Design and test the *error/disabled* paths honestly.
- Existing Playwright suite `scripts/frontend-test.mjs` targets the OLD UI and WILL be rewritten by
  QA for the new UI. Logic assertions `npm run check` must keep passing untouched.

### API contract (fixed — do not change)

`GET /api/health` → `{ ok, service, version, time, llm_configured, db_configured }`

`POST /api/generate`
body `{ interests: string[], skills: string[], difficulty: "low"|"beginner"|"medium"|"high"|"advanced",
duration_weeks: 1–52, count: 3–20, notes?: string, session_id?: string,
user_api_key?: string, user_model?: "auto"|"nvidia"|"gemini"|"zen" }`
→ `{ ok:true, source:"llm"|"fallback", provider:string|null, requested_count, returned_count,
discarded_count, ideas: Idea[] }` where your UI always requests `count:3`, `user_model:"nvidia"`.

`Idea` (client shape; `score` is stripped server-side): `{ id, title, domain, summary, why_fits,
difficulty, duration_weeks, features: string[], stack: string[], skills_used: string[],
roadmap: string[], fit: { matched_interests: string[], matched_skills: string[],
band: "weak"|"moderate"|"strong"|"excellent" } }`

`POST /api/ideas` body `{ session_id, idea }` → 201 `{ ok:true, id }` | 422 | 500.
`GET /api/ideas?session_id=` → `{ ok, count, ideas }` (idea is not needed by the new UI).

`POST /api/mentor` body `{ idea_id, session_id, message, history?: {role,content}[], user_api_key? }`
→ `{ ok:true, source, intent, reply, message_id }` | 404 when the idea is not saved | 500.

`POST /api/research` body `{ idea, interests, skills, difficulty, duration_weeks, count, ... }`
→ `{ ok:true, source, provider, dossier: { summary, market_context[], existing_solutions[],
gap, advanced_features[], validation_plan[], risks[] } }`

`POST /api/project-files` body `{ idea, ...profile, research?: dossier, ... }`
→ `{ ok:true, source, provider, files: { "PRD.md","BRAIN.md","ARCHITECTURE.md","PLAN.md",
"PLAN-DAY.md" } }` (each value full markdown).

## 4. Product decisions (already made — do not re-litigate)

- **Shell**: narrow vertical forest-green nav rail (desktop ≥1024px) with brand mark at top, six
  destinations, active indicator; collapses to a fixed bottom nav bar on mobile; content offset so
  nothing is covered. Hash routing (`#/atelier`, `#/ideas`, `#/project`, `#/documents`, `#/guide`,
  `#/settings`) via a tiny hand-written hook (no router dependency), so back/forward works.
- **Views**: Atelier (configure), Ideas (3 ranked results), Project (deep dive for the selected
  idea), Documents (five-doc workspace), Guide (existing explainer content, preserved), Settings.
- **Gate**: Ideas enabled after first generation; Project/Documents disabled (visibly, with reason)
  until an idea is selected; Documents additionally require generated files.
- **Exactly three ideas** per generation: remove the count control, always request `count:3`. All
  three must be equally usable (no "top pick only" emphasis); use rank numerals 01/02/03.
- **Generation modes** (progressive disclosure, default Automatic):
  - Automatic: interests only (optional), difficulty `medium`, 12 weeks → minimal friction.
  - Customized: interests, technology selection, difficulty, weeks.
  - Both enforce "at least one interest **or** one technology" (API contract allows either).
- **Technology palette**: replace the flat 55-chip grid with category-grouped selection
  (Frontend, Backend, Languages, Data, AI/ML, Mobile, Cloud, DevOps, Testing & Design) using
  `src/lib/tech.ts` (a client-side re-grouping of the same skill names — no data invention).
  Selection must be keyboard operable (buttons, `aria-pressed`), with clear selected/unselected
  states, and a compact "chosen" summary with one-click removal.
- **Deep-dive sections** must map only to real payload fields: brief (`summary`), why it fits
  (`why_fits` + `fit` matches), what you build (`features`), stack (`stack`, `skills_used`),
  feasibility (`difficulty`, `duration_weeks`), build journey (`roadmap`), research dossier
  (`/api/research`), mentor (`/api/mentor`, requires a saved idea). The payload has **no** target-user
  or innovation fields — do not invent them; label sections truthfully.
- **Documents workspace**: five documents, left document navigator (active state), readable preview
  area with a safe hand-written Markdown renderer (`src/lib/markdown.ts` — escape HTML, support
  headings, lists, tables, fenced code, bold/italic/inline-code, links, blockquotes, hr; no raw HTML
  injection), copy-to-clipboard, per-document download, ZIP of the complete set
  (`src/lib/zip.ts`, dependency-free STORE-method ZIP with CRC32), regenerate action, loading/error
  states. Generous typography for technical content (≥14px body, monospace code).
- **AGENTS.md handoff**: a visually distinct sixth deliverable in Documents, assembled in-browser
  from the generated documents + selected idea (clear "assembled in-browser from your generated
  documents" label), copy + download, and included in the ZIP as an extra handoff file. Never counted
  as one of the five core documents.
- **Save + mentor**: keep explicit "Save to workspace" step (DB may be off → honest inline error
  with recovery), then mentor panel unlocks. Never fake a saved state.
- Remove the Gemini API-key UI and model picker entirely; remove `src/lib/apikey.ts`,
  `src/lib/model.ts` usage from the UI (files may be deleted if unreferenced).
- `index.html`: replace Inter with **DM Sans** (Google Fonts), keep `<title>`/meta, add theme-color.

## 5. Visual identity — mandatory tokens

Palette (exact):
`--forest:#1F3D28` (nav, primary, emphasis) · `--deep-forest:#14291B` (hover/dark) ·
`--muted-forest:#35543C` · `--soft-sage:#A9B9A0` · `--pale-sage:#E5E9DF` (selected surfaces) ·
`--stone:#D7D2C8` (app background) · `--warm-white:#F5F3ED` (cards) · `--ink:#20251F` (text) ·
`--muted-ink:#687064` (secondary text) · `--border-stone:#C5C0B5`. Semantic (restrained):
success `#3F6B4A`, warning `#A5762B`, error `#9E4A38`, info `#46607A`. Never introduce purple,
neon gradients, or bright blue.

Typography: **DM Sans** only (400/500/600/700). Hero `clamp(2.9rem, 6vw, 4.5rem)`, section heading
`clamp(1.7rem, 3vw, 2.5rem)`, card title 1.25–1.6rem, body 0.95–1rem, supporting 0.8–0.9rem,
metadata 0.68–0.78rem uppercase-tracked used sparingly. Line-height 1.5–1.65 for body, 1.02–1.12 for
display. Max reading width ~66ch.

Spacing scale: 4/8/12/16/24/32/48/64/96. Radius: 2px small, 4px default, 10px cards/panels, 999px
only for status dots. Borders: 1px `--border-stone` or forest-alpha. Shadow: warm, low, e.g.
`0 1px 0 rgba(32,37,31,.04), 0 18px 40px -30px rgba(20,41,27,.45)`; never neon/colored shadows.
Composition: asymmetric editorial grid; numbered sections (01…); architectural rules/dividers;
layered surfaces (stone background → warm-white panel → forest emphasis panel); controlled
whitespace; no identical-card repetition across all views.

Motion: 140–220 ms micro, 260–360 ms section/view, cubic-bezier(.2,.7,.2,1) or (.3,1,.35,1);
entrance stagger ≤60 ms; no infinite decorative animation; `prefers-reduced-motion` disables
transforms/opacity sequences and smooth scrolling. Motion must never block input.

Accessibility floor: semantic landmarks, one `<h1>`, labelled inputs, `aria-pressed`/`aria-current`,
visible `:focus-visible` ring (2px forest offset), 4.5:1 text contrast, 3:1 large text/UI borders,
keyboard-operable everything, 44px minimum touch targets on mobile, reduced-motion support.

## 6. Component contract (names are suggestions, responsibility is not)

Shell: `AppShell` (rail + main), `NavRail`, `MobileNav`, `BrandMark`, `ViewHeader`, `StatusPill`.
Atelier: `AtelierHero`, `ModeSwitch`, `InterestComposer`, `TechPalette` (+ `TechChip`), `SkillSummary`,
`PreferenceControls` (difficulty/weeks), `GenerateBar` (CTA + states).
Ideas: `IdeaBoard` (composition container), `IdeaSheet` (asymmetric editorial idea unit), `FitMeter`,
`SignalChips`, `EmptyState`, `FallbackNotice`, `SkeletonCard`.
Project: `ProjectHeader` (rank, domain, difficulty, duration, save action), `ProjectNarrative`,
`FeatureLedger`, `StackPanel`, `RoadmapSpine`, `ResearchStation` (idle/loading/dossier/error),
`MentorStation` (locked/saved/chat error states).
Documents: `DocumentWorkspace`, `DocumentNav`, `MarkdownView`, `DocumentToolbar` (copy/download/ZIP),
`AgentHandoff`, `DocSkeleton`.
Shared: `Button` (primary/secondary/ghost/danger + sizes), `Field`, `IconButton` (labelled),
`Notice`, `Tooltip`, `Dialog` (if needed), `Toast` or inline status.

Every control defines default/hover/active/focus-visible/disabled/loading (and selected where
applicable). No icon-only control without accessible name. No fixed element may overlap content.

## 7. File ownership (advisory; do not edit outside your scope)

| Agent | Owns | May read |
|---|---|---|
| 1 Architect/Auditor | `docs/redesign/01-AUDIT.md`, `docs/redesign/05-OWNERSHIP.md`, later `docs/redesign/07-ARCH-REVIEW.md` | everything |
| 2 Design Director | `docs/redesign/02-DESIGN-SYSTEM.md`, `docs/redesign/03-LAYOUT-SPEC.md`, later `docs/redesign/04-VISUAL-REVIEW.md` | everything |
| 3 Engineer | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/components/**`, `src/lib/**` (frontend), `src/styles/**`; may delete obsolete frontend files it proved unreferenced | docs + src |
| 4 Motion Engineer | `src/styles/motion.css`, `src/components/motion/**`, `docs/redesign/06-MOTION.md`; may edit `src/components/**` ONLY after engineer stops writing, coordinated via root | everything |
| 5 QA/Critic | `scripts/frontend-test.mjs`, `docs/redesign/08-QA-REPORT.md`, `.design-review/**` | everything |

Shared `src/index.css` and `src/components/**` have a single writer at a time; agents never edit
concurrently. Root integrates final fixes if two agents need the same file.

## 8. Phase plan

1. **Audit** (Agent 1) + **Design** (Agent 2) — parallel; Agent 2 may write the language/tokens
   before the audit lands, then align compositions to it.
2. Root reviews both, approves direction, then **Engineer** (Agent 3) implements everything in one
   focused pass (shell → atelier → ideas → project → documents → shared CSS).
3. **Motion Engineer** (Agent 4) pass: states, transitions, keyboard, reduced motion, loading.
4. **Independent review**: Agent 5 QA + Agent 1 architecture/ownership compliance + Agent 2 visual
   critique, in parallel, each writing their report and a 0–10 score per major component.
5. **Improvement cycle**: rejected/sent-back components fixed (engineer, or root for conflicts),
   then QA re-validates. Repeat until no critical issue remains.
6. **Final validation + report** by root.

## 9. Verification (every agent runs what applies to its work)

```powershell
cd "C:\Users\KABALI GAMER\Documents\Project\hackathon-2"
node node_modules/typescript/bin/tsc --noEmit   # must be clean
npm run check                                    # 29/29, untouched
npm run build                                    # must succeed
npm run dev                                      # :4000 + :5173 (root/QA owns the server lifecycle)
node scripts/frontend-test.mjs                   # new suite (QA owns)
```

Do not claim a check passed unless you ran it. Do not claim a viewport was inspected unless it was.
Screenshots go to `.design-review/` (gitignored). Never print secrets from `.env.local`.

## 10. Skill base

- Design Director: `frontend-design`, `impeccable` (read `~/.dsh/skills/impeccable/reference/craft-floor.md`
  and `new-work-world.md`; do NOT run the skill's downloadable launcher binary — markdown references only).
- Engineer: `frontend-design`, `web-design-engineer`.
- Motion: `animation-performance`, `find-animation-opportunities`, `improve-animations`;
  `review-animations` is **not installed** — report that and use `improve-animations`' review guidance.
- QA: `impeccable` critique/audit references, `web-design-guidelines`, `better-accessibility`, `wcag-audit-patterns`.
- Architect: `wiki-qa`/repo inspection guidance as needed; no design authority.

## 11. Definition of done

- Build, typecheck, logic checks, new Playwright suite all green; console clean.
- Six widths inspected with screenshots: 1440, 1280, 1024, 768, 390, 360. No horizontal scroll.
- Every major component scored by Agent 5 (and reviewed by Agent 2); no component below 8, none with
  critical accessibility/positioning defects.
- Backend diff empty: `git status --short` shows only allowed frontend/docs/test files.
- Final report (root) lists: original problems, design system decisions, modified/created files,
  agent summaries, scorecard, responsive + a11y + build results, remaining issues (honest).

---

## Addendum (Atelier v2, 2026-12-02) � provider policy updated by direct user request

- **NVIDIA is the only LLM provider** (was: "NVIDIA only" as a UI policy backed by a multi-provider
  server pool; the pool is now physically NVIDIA-only in lib/llm.ts). No Gemini/Groq/Zen/other model
  is ever called. Deterministic templates remain the last-resort answer and stay labelled as fallback.
- The visitor may now **save their own NVIDIA API key** in the Atelier (explicit Save ? this browser's
  localStorage; masked thereafter; Forget removes it). Supersedes �2.4's "remove key UI" rule, which
  applied to the retired Gemini/key-modal UI. No other provider UI may return.
- Default model is **
vidia/nemotron-3-ultra-550b-a55b** (Nemotron 3 Ultra 550B); the NVIDIA REST
  body uses top-level chat_template_kwargs: { enable_thinking: true } (the SDK's extra_body envelope
  is rejected by the REST API), 	emperature 1, 	op_p 0.95, max_tokens 16384, and consumes
  easoning_content when content is empty.
- Backend changes are authorised for this feature only; API additions are documented in
  10-ATELIER-V2-SPEC.md �3. The previous frontend-only constraint does not apply to this pass.
