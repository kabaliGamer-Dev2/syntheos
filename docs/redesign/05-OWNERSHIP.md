# 05 — Target Component Architecture, Contracts & Ownership

Owner: Agent 1 (Frontend Architect & Auditor) · Status: complete · Authority: `docs/redesign/00-BRIEF.md` wins.
Inputs: `docs/redesign/01-AUDIT.md` (baseline evidence), `docs/redesign/02-DESIGN-SYSTEM.md` (values, tokens, variant/state
matrices), `docs/redesign/03-LAYOUT-SPEC.md` (composition/breakpoint math), `docs/redesign/06-MOTION.md` (choreography).
This document is binding for Agent 3 (Engineer) and checked for Agent 4 (Motion) and Agent 5 (QA).
It defines **responsibility, contracts, state and write ownership** — not pixel values.

**Cross-document precedence:** brief > `02-DESIGN-SYSTEM.md` (all token values, type roles, colour rules, icon rules, variant
matrices, composition grammar) > `03-LAYOUT-SPEC.md` (grid math/breakpoints) > this document (structure, contracts, ownership)
> `06-MOTION.md` (choreography, within 02 §9 tokens). Where this document names a token or variant, it means exactly the one
defined in `02-DESIGN-SYSTEM.md`; the engineer must not invent alternatives. Layout facts already fixed by 02 and adopted here:
rail **84px**, mobile nav **64px + `env(safe-area-inset-bottom)`**, `<nav aria-label="Views">`, focus ring 2px forest offset 2,
`Button` variants `primary | secondary | ghost | danger | on-emphasis` and sizes `sm | md | lg`, document rows 40px,
motion tokens from 02 §9 (`--dur-*`, `--ease-*`, `--stagger-*`).

---

## 1. Architecture at a glance

```
index.html (DM Sans, theme-color)
└─ src/main.tsx ── StrictMode ── <App/>
   └─ App.tsx  ……………………………………………………… shell + workspace state root + route switch
      ├─ useHashRoute()        src/lib/routes.ts   → view id, navigate(), gateFor()
      ├─ AppShell              src/components/shell/AppShell.tsx
      │  ├─ SkipLink (first in DOM)
      │  ├─ NavRail (desktop ≥1024, 84px)  /  MobileNav (<1024, 64px + safe area)
      │  ├─ <main id="main" tabIndex={-1}>
      │  │  ├─ AtelierView    …………………………………………… configure (hero h1 lives here)
      │  │  ├─ IdeasView      …………………………………………… 3 ranked ideas
      │  │  ├─ ProjectView    …………………………………………… deep dive + research + mentor
      │  │  ├─ DocumentsView  …………………………………………… 5 docs + AGENTS.md handoff
      │  │  ├─ GuideView      …………………………………………… explainer, corrected
      │  │  ├─ SettingsView   …………………………………………… policy + env health + reset
      │  │  └─ GatedView      …………………………………………… route entered without prerequisites
      │  ├─ StatusLine (aria-live polite, global save/copy/download feedback)
      │  └─ Toast (copy/download confirmation only, per 02 §10.5)
      └─ data layer  src/lib/api.ts → /api/generate, /api/ideas, /api/mentor, /api/research, /api/project-files
                     src/lib/tech.ts, markdown.ts, zip.ts, format.ts, clipboard.ts, session.ts, pools.ts, types.ts
```

**Layers and rules**

| Layer | Files | Rules |
|---|---|---|
| Shell / state root | `src/App.tsx` | Single owner of workspace state, gates, async lifecycles. Presents cross-view notices. No view fetches directly. |
| Views | `src/components/{atelier,ideas,project,documents,guide,settings}/` | Compose primitives and the composition grammar (02 §8); own only ephemeral UI state (open document, copied-id flash, active empty group). Receive workspace state + callbacks as props. |
| Shared primitives | `src/components/shared/`, `src/components/shell/` | Presentational; no `fetch`; no knowledge of API shapes beyond documented typed props. |
| Frontend libs | `src/lib/*` (frontend-owned except `types.ts`) | Pure functions/modules; no React; testable in Node. `types.ts` is shared with the backend (§10 R1). |
| Styles | `src/index.css` (`:root` tokens per 02 §4/§6/§9) → `@import` of `src/styles/base.css`, `components.css`, `views.css`, `motion.css` | Tokens first; base; primitives; view composition; motion last. Zero inline `style=` in TSX. |
| Motion | `src/styles/motion.css`, `src/components/motion/**` | Owned by Agent 4 after engineer hand-off; reuses 02 §9 tokens verbatim; never changes layout contracts. |

**Non-negotiable rules**
1. One writer per file at a time; the engineer owns all of `src/**` + `index.html` until it declares the implementation pass complete. Motion then owns only its two scopes and may touch other components only through the root.
2. `src/lib/types.ts` keeps every export the backend uses (`VALID_DIFFICULTY`, `Difficulty`, `Idea`, `GenerateInput`, `ResearchDossier`, `ProjectFiles`, `MentorIntent`, `MentorMessage`, `FitBand`, `Fit`, `ClientIdea`, `ModelChoice`); additive changes only; **no enums/namespaces/parameter properties** (Node type-stripping runs this file on the server).
3. Every value rendered in the product UI must exist in an API payload (idea/dossier/files/reply/health). Client vocabularies (`INTEREST_POOL`, `SKILL_POOL`, `TECH_GROUPS`) are input assistance only.
4. Every request to `/api/generate`, `/api/research`, `/api/project-files` sends `user_model: "nvidia"` and **no** `user_api_key`. `/api/mentor` sends no `user_api_key`.
5. No new dependencies. Icons: `lucide-react` named imports only, sizes 14/16/18/20, `strokeWidth={1.75}`, `currentColor` (02 §7); the only non-Lucide mark is `BrandMark`.
6. Every async action has the same four visible states: idle → loading (with status text) → success or error (with recovery). No dead ends.
7. Composition grammar is implemented **once** as primitives/classes and reused: `Sheet` (02 §8.1), `SectionRule` (ledger rule + filing tab, §8.2), paper stack (§8.3, once per view), margin column (§8.4, layout spec), specimen label (§8.5), measurement meter (§8.6), title block (§8.7), emphasis panel (§8.8, max twice: rail + AgentHandoff).

---

## 2. Workspace state model (state root in `src/App.tsx`)

State is in-memory only. Reload = fresh Atelier (documented honestly; nothing pretends to persist except the session id).
The engineer may extract the reducer into `src/lib/workspace.ts` if it keeps `App.tsx` readable; either way it is engineer-owned and the contract below is authoritative.

```ts
export type ViewId = "atelier" | "ideas" | "project" | "documents" | "guide" | "settings";
export type GenMode = "automatic" | "customized";

export interface Profile {
  mode: GenMode;                 // "automatic" default
  interests: string[];           // may be empty (automatic requires interests OR skills)
  skills: string[];              // may be empty          — server accepts either
  difficulty: Difficulty;        // default "medium"
  duration_weeks: number;        // default 12, clamp 1..52
}

export type Async<T> =
  | { status: "idle" }
  | { status: "loading"; startedAt: number }
  | { status: "ready"; data: T }
  | { status: "error"; message: string; code?: number; retryable: boolean };

export interface GeneratedResult {          // verbatim mapping of /api/generate
  ideas: ClientIdea[];
  source: "llm" | "fallback";
  provider: string | null;                  // null on fallback — never display a provider then
  requestedCount: 3;
  returnedCount: number;
  discardedCount: number;
}

export interface MentorTurn { role: "user" | "assistant"; content: string; pending?: boolean; error?: boolean }

export interface WorkspaceState {
  view: ViewId;                                   // derived from hash, not stored
  profile: Profile;
  generation: Async<GeneratedResult>;
  selectedIdeaId: string | null;                  // ClientIdea.id of the chosen idea
  save: Async<{ dbId: string }> & { clientId: string | null };
  research: Async<ResearchDossier> & { ideaId: string | null };
  files: Async<ProjectFiles> & { ideaId: string | null; generatedAt: number | null };
  mentor: { turns: MentorTurn[]; pending: boolean; error: string | null; lastIntent?: MentorIntent };
  ui: { notice: { tone: "info" | "success" | "warning" | "error"; message: string } | null };
}
```

### 2.1 Derived values (never stored twice)

```ts
selectedIdea = generation.ready ? generation.data.ideas.find(i => i.id === selectedIdeaId) ?? null : null;
gates = {
  ideas:     generation.status === "ready" && generation.data.ideas.length > 0,
  project:   gates.ideas && selectedIdea !== null,
  documents: gates.project && files.status === "ready" && files.ideaId === selectedIdeaId,
  mentor:    gates.project && save.status === "ready" && save.clientId === selectedIdeaId,
};
```

### 2.2 Transitions and invalidations (mandatory)

| Event | Effects |
|---|---|
| `generate(profile)` | set `generation.loading`; on success reset `selectedIdeaId=null`, `save=idle`, `research=idle`, `files=idle`, `mentor` cleared; navigate to `#/ideas`. On error keep previous generation (if any) and show Notice with retry. |
| `selectIdea(id)` + navigate `#/project` | set `selectedIdeaId`; if `save.clientId !== id` reset save to idle; if `research.ideaId !== id` reset research to idle; if `files.ideaId !== id` reset files to idle; clear mentor turns. |
| `saveSelected()` | `save.loading` → ready `{dbId, clientId}` or error with retry. Never mark saved optimistically. |
| `runResearch()` | requires `selectedIdea`; `research.loading`; success stores `ideaId`; on selection change result is ignored (guard by ideaId). |
| `generateFiles()` / `regenerateFiles()` | requires `selectedIdea`; `files.loading`; server allows `research` optional (`server/index.mjs:378`) — pass the dossier if available, `undefined` otherwise. Success stores `ideaId + generatedAt`; enables the Documents gate. |
| `askMentor(message)` | requires `gates.mentor`; append optimistic user turn, send history of completed turns, replace on success, keep the user turn + inline error on failure (do not delete input text). |
| `resetWorkspace()` (Settings) | clear all of the above except session id; navigate `#/atelier`. |
| reload | state resets; hash preserved and the gated view explains the missing prerequisite. |

### 2.3 Route + gate contract (`src/lib/routes.ts`)

```ts
export interface RouteDef { id: ViewId; label: string; hash: `#/${ViewId}`; navIndex: string; icon: LucideIcon }
export const ROUTES: RouteDef[];                     // brief §4 order: Atelier, Ideas, Project, Documents, Guide, Settings
export function parseHash(hash: string): ViewId;     // unknown/empty → "atelier"
export function gateFor(view: ViewId, gates: Gates): { allowed: true } | { allowed: false; reason: string; cta: { label: string; view: ViewId } };
export function useHashRoute(): { view: ViewId; navigate: (view: ViewId) => void };
```

- `useHashRoute` subscribes to `hashchange`, cleans up, uses `history.replaceState` only for unknown hashes (no redirect loop), sets `document.title` from the route label, scrolls to top instantly (no smooth scroll on navigation) and moves focus to the view `<h1 tabIndex={-1}>` after each view change.
- Gated destinations stay **visible** in the nav at 55% with `aria-disabled="true"` and a reason on hover/focus (02 §10.4); they are not focusable links. Reaching the hash directly renders `GatedView` (heading + reason + CTA), never a redirect.
- `#/guide` and `#/settings` are always allowed.

---

## 3. Component tree per view + responsibilities

### 3.1 Shell (`src/components/shell/`)

| Component | Responsibility | Contract highlights |
|---|---|---|
| `AppShell` | Skip link, `<nav aria-label="Views">`, rail/bottom bar, `<main id="main" tabIndex={-1}>`, global `StatusLine`/`Toast`, view slot | props: `view`, `gates`, `onNavigate`, `notice`, `children`. Renders no business data. Main is offset by the rail (grid, not magic margin) and padded for the bottom bar; fixed elements never overlap content. |
| `NavRail` | Desktop ≥1024: forest rail **84px**, BrandMark 28px at top, six destinations (icon 20 + `--fs-micro` label), active indicator per 02 §10.4 | props: `items: RouteDef[]`, `active: ViewId`, `gateFor`, `onNavigate`. `<nav aria-label="Views">` lives in AppShell; items are links (route) or non-focusable locked items with tooltip reason. |
| `MobileNav` | <1024: fixed bottom bar **64px + safe-area**, six equal destinations, icon 20 + label, active top mark; `main` gets bottom padding | props same as NavRail; touch targets ≥44px; labels never hidden. |
| `BrandMark` | The single custom SVG brand mark (non-Lucide); 28px in the rail; wordmark hidden at rail width | props: `size?: number` (default 28), `decorative?: boolean`; `aria-label="SYNTH EOS"` when meaningful, `aria-hidden` when adjacent to the product name. |
| `ViewHeader` | View identity for Ideas/Project/Documents/Guide/Settings: full-width rule with the **filing tab** (index numeral) attached to the rule (02 §8.2; emphasis rule 2px `--rule-strong` per 02 §4/03 §3), then the view `<h1>` (`--fs-view`), optional lead and actions. **No kicker/eyebrow above the heading** (02 forbidden §12.3) and never sticky (03 §3). | props: `index: string`, `title: string`, `lead?: ReactNode`, `actions?: ReactNode`, `meta?: ReactNode`. Exactly one h1 per view; `title` node gets `tabIndex={-1}` for focus transfer. |
| `StatusPill` | Small status: source (`AI` / `Template fallback`), DB state, saved state; `--r-dot` 6px dot + `--fs-meta` label per 02 §10.5; used only here and beside `FallbackNotice` | props: `tone` (`"live"` / `"warning"` / `"error"` / `"idle"`), `label: string`. Text always present (colour never the only signal). |
| `GatedView` | In-place locked route state: view title, reason, one CTA (e.g. "Configure atelier", "Choose an idea") | props: `title`, `reason`, `cta: { label; view }`, `onNavigate`. |

### 3.2 Shared primitives (`src/components/shared/`)

```ts
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "on-emphasis"; // default "secondary" (02 §10.1)
  size?: "sm" | "md" | "lg";                                               // default "md"; geometry per 02 §10.1
  loading?: boolean;          // aria-busy + aria-disabled; label stays + inline "Generating…" status; width stable
  icon?: React.ReactNode; iconRight?: React.ReactNode;                     // decorative only (aria-hidden)
  fullWidth?: boolean;
}
interface IconButtonProps extends ButtonProps { label: string; icon: React.ReactNode } // accessible name REQUIRED
interface FieldProps { id: string; label: string; hint?: string; error?: string; required?: boolean; children: React.ReactElement }
interface NoticeProps { tone: "info" | "success" | "warning" | "error"; title?: string; children: React.ReactNode; action?: { label: string; onClick: () => void } }
interface EmptyStateProps { numeral?: string; title: string; body: React.ReactNode; action?: { label: string; onClick: () => void } }
interface SkeletonProps { variant: "lines" | "card" | "gutter"; lines?: number }
interface TooltipProps { label: string; children: React.ReactElement }   // text only, ≤2 lines, 300 ms delay, Esc dismiss
interface DialogProps { open: boolean; title: string; onClose: () => void; children: React.ReactNode; actions?: React.ReactNode } // destructive confirm only
interface SegmentedControlProps<T extends string> { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }
interface SheetProps { as?: keyof JSX.IntrinsicElements; paperStack?: boolean; children: React.ReactNode }   // paperStack once per view
interface SectionRuleProps { numeral: string; title: React.ReactNode; actions?: React.ReactNode }             // filing tab on a rule
```

- `Field` wires `htmlFor`, `aria-describedby` (hint + error), `aria-invalid`; geometry per 02 §10.3 (44px controls, sentence-case label, "Required" marker text).
- `Notice` follows 02 §10.5 exactly: tone tint background, tone `-ink` text, leading 18px icon, **no left-border strip**, no manual dismiss unless recoverable; `role="alert"` for error, `role="status"` otherwise. `FallbackNotice` is a warning-tone `Notice` with title "Template mode".
- `EmptyState` is an editorial pale-sage ground block (02 §10.5), never a dashed box.
- `SegmentedControl` (difficulty) implements 02 §10.3: `role="radiogroup"`, roving tabindex, arrow keys, 40px segments.
- `StatusLine` (shell) is a single `aria-live="polite"` region for copy/download/save confirmations; `Toast` only for copy/download confirmation (02 §10.5).
- `Dialog` exists only for destructive confirmation (regenerate documents, reset workspace): `aria-modal`, labelled, focus trap/restore, Escape, initial focus on cancel.
- `Tooltip` is never the sole carrier of a required reason (also render text where it matters).
- `IconButton` without `label` must be a TypeScript error (required prop).
- Icon policy: `lucide-react` 14/16/18/20, `strokeWidth={1.75}`, `currentColor`, meaning map from 02 §7; loading indicator is the only allowed loop and stops under reduced motion.
- Every control defines default/hover/active/focus-visible/disabled/loading (and selected/invalid where applicable) via 02 §10; hover only under `@media (hover: hover)`.

### 3.3 Atelier view (`src/components/atelier/`)

| Component | Responsibility | Contract (props → events) |
|---|---|---|
| `AtelierView` | Compose hero + mode + inputs + generate bar; validates "≥1 interest or ≥1 tech"; automatic defaults (`difficulty:"medium"`, `duration_weeks:12`, `count:3`) | props: `profile`, `generation`, `onChange(profile)`, `onGenerate(profile)`, `onNavigate`. Owns no workspace state. |
| `AtelierHero` | The **hero h1** (`--fs-hero`, only `#/atelier` per 02 §5), lead, three-step explainer; **no kicker/eyebrow**; the hero is the only h1 in this view | props: none/content constants. |
| `ModeSwitch` | Automatic (default) vs Customized; progressive disclosure of preferences + TechPalette only in Customized; `role="radiogroup"` (`role="radio"` + `aria-checked`, arrow-key roving or native radios) | props: `mode`, `onChange`. Switching to Customized preserves entered values. |
| `InterestComposer` | Comma/Enter-separated interests + parsed chips with one-click removal + suggestions from `INTEREST_POOL`; keyboard operable; a random fill is optional tertiary behaviour only | props: `value: string[]`, `onChange(next: string[])`. De-dupes case-insensitively; suggestions are input vocabulary, not product data. |
| `TechPalette` | 9 category rows from `lib/tech.ts` (category label in the margin column + chip wrap per 02 §10.3), each chip a `<button aria-pressed>`; only renders names from `SKILL_POOL`; "+N more" is honest, never silent truncation; `SkillSummary` alongside | props: `groups: TechGroup[]`, `selected: string[]`, `onToggle(skill)`, `onClear`. |
| `TechChip` | One selectable technology: 30px tall, `--r-xs`; selected = forest fill + leading `Check` 14; focus ring 2px offset 1 (02 §10.3) | props: `skill`, `selected`, `onToggle`. `aria-pressed`, `type="button"`. |
| `SkillSummary` | Chosen technologies, count, per-item remove, "Clear all", empty hint; count changes announced | props: `selected`, `onRemove(skill)`, `onClear`. |
| `PreferenceControls` | Difficulty through shared `SegmentedControl` (5 values from `VALID_DIFFICULTY`) + weeks 1–52 with visible current value; Customized only | props: `difficulty`, `weeks`, `onChange(partial)`. |
| `GenerateBar` | The **single primary button** in Atelier (02 §10.1): CTA + validation notice + pending status ("Generating…" + elapsed seconds, label unchanged, width stable) + duplicate-click prevention; `position: sticky` at the bottom above the mobile nav (03 §4.1/§8) | props: `disabled: boolean`, `disabledReason?: string`, `pending: boolean`, `onGenerate`, `error?: string`, `onRetry`. No cancel (server requests are not aborted by design). |

Atelier validation is client-side but API-aligned: at least one interest OR one technology (`server/index.mjs:56`); no mandatory-skills rule.

### 3.4 Ideas view (`src/components/ideas/`)

| Component | Responsibility | Contract |
|---|---|---|
| `IdeasView` | Gate: no generation → `EmptyState` with CTA; loading → 3 `SkeletonCard`; error → `Notice` + retry; ready → view header (filing tab) + `FallbackNotice`/`StatusPill` + `IdeaBoard`. Renders truthfully `ideas.length` (1–3) | props: `generation`, `profile`, `selectedIdeaId`, `onSelect`, `onNavigate`, `onRegenerate`. |
| `IdeaBoard` | Editorial composition: three sheets share data contracts but not an identical skeleton image-for-image; ranks 01/02/03; equal affordances | props: `ideas`, `selectedIdeaId`, `onSelect`. |
| `IdeaSheet` | One idea as an editorial unit (03 §4.2): filing rank numeral in the margin column (01/02/03, `--fs-numeral` tabular), title (`--fs-sheet`, also a link to `#/project`), domain/difficulty/duration metadata plate, summary (66ch), "why it fits" pale-sage block, `FitMeter`, `SignalChips`, bounded stack chips ("+6 more" text is real), and one **secondary `sm`** "Open sheet" action with `ArrowRight` 14 (one primary per view; three equal secondaries are correct). No feature list here — Project owns the ledger; no card/shadow/paper-stack edge | props: `idea: ClientIdea`, `rank: number` (1–3), `selected: boolean`, `onSelect(idea)`. |
| `FitMeter` | Ruled 12-tick measurement meter (02 §8.6/§10.5): `role="meter"`, `aria-valuemin=0`, `aria-valuemax=12`, `aria-valuenow` from band (3/6/9/12), `aria-valuetext="Fit band: strong"`; band word in a metadata plate; no colour-only signal; no smooth/gradient bar | props: `band: FitBand`. |
| `SignalChips` | Two labelled specimen-label groups ("Interests matched" / "Skills matched", labels carry the match meaning, never colour alone); empty group renders nothing | props: `interests: string[]`, `skills: string[]`. |
| `FallbackNotice` | Honest source notice via `Notice` warning tone: fallback → "Template mode — generated from templates because the AI service is unavailable; ideas are complete and valid"; llm + provider → "Generated with NVIDIA" (provider never shown on fallback) | props: `source`, `provider`. |
| `SkeletonCard` | Loading placeholder matching the real sheet shapes (title line, prose lines, meter), static pale-sage blocks, pulse disabled under reduced motion | props: `rank: number`. |

### 3.5 Project view (`src/components/project/`)

| Component | Responsibility | Contract |
|---|---|---|
| `ProjectView` | Gate on selection; composes header + narrative + ledger + stack + roadmap + research + mentor; one h1 (idea title, view-h1 role) | props: `idea`, `rank`, `profile`, `save`, `research`, `files`, `mentor`, action callbacks (§2.2). |
| `ProjectHeader` | One sheet with the paper-stack edge (03 §4.3): rank numeral in the margin, h1 idea title (`--fs-view`), one-line real-fields meta (domain/difficulty/weeks/fit band), and the 02 §8.7 title block (`label / value` rows: Difficulty · Duration · Fit · Status). Carries the view's **one primary** `Save to workspace` until saved; after success it becomes a `secondary` + `Check` "Saved" (`aria-disabled`, not a fake disable) and the mentor Ask becomes primary; inline DB-off recovery | props: `idea`, `rank`, `save`, `onSave`. |
| `ProjectNarrative` | §01 "Brief" (`summary` verbatim, 66ch, no heading duplication) and §02 "Why it fits" (`why_fits` + evidence ledger row: `FitMeter` + `SignalChips`). No invented target-user/innovation fields (payload has none) | props: `idea`. |
| `FeatureLedger` | §03 numbered feature ledger (01…n) from `features`; ruled rows, 2 columns only ≥1280; honest line when `features.length === 0` ("No feature list was returned for this sheet.") | props: `features: string[]`. |
| `StackPanel` | §04 two ruled tables "Stack" / "Skills used" from `stack` / `skills_used`; honest line when empty; no invented technologies | props: `stack`, `skillsUsed`. |
| `FeasibilitySpec` | §05 spec table built only from real fields `difficulty`, `duration_weeks`, `fit.band`; no invented effort estimates | props: `idea`. |
| `RoadmapSpine` | §06 numbered weekly roadmap from `roadmap` (strings rendered verbatim — never parse/invent week numbers); duration context from `duration_weeks`; forest rule + square nodes (03 §4.3) | props: `roadmap: string[]`, `weeks: number`. |
| `ResearchStation` | Idle (explain + "Generate dossier") → loading (skeleton + status) → ready (7 dossier sections with truthful labels; fallback notice; "Refresh dossier") → error (`Notice` + retry). Never auto-fetches; guarded by `ideaId` | props: `ideaId`, `state`, `onRun`, `onRetry`, `source`, `provider`. |
| `MentorStation` | Locked (no saved idea: explain prerequisite, disabled composer with reason, no fake input) → saved/idle (suggested intents) → pending → turns (visually distinct user/mentor) → error (`Notice` + retry last message). 404 → re-save prompt; 500 → honest DB-off message | props: `ideaId`, `saved: boolean`, `state`, `onAsk(message)`, `onRetry()`. |

### 3.6 Documents view (`src/components/documents/`)

| Component | Responsibility | Contract |
|---|---|---|
| `DocumentsView` | Gate: needs selected idea + files. No idea → `GatedView`; idea but no files → intro + primary "Generate starter pack"; loading → `DocSkeleton`; error → `Notice` + retry; ready → `DocumentWorkspace` | props: `idea`, `files`, `profile`, `researchDossier?`, `onGenerate`, `onRegenerate`, `state`. |
| `DocumentWorkspace` | Three-pane composition at ≥1200 (nav + preview + toolbar), two-pane 1024–1199, single column + sticky tab strip <1024 (03 §4.4/§6); `DocumentNav` + preview + toolbar; preserves scroll position per document; only one sticky bar per viewport | props: `files`, `activeDoc`, `onSelectDoc`, `onCopy`, `onDownload`, `onDownloadZip`, `onRegenerate`, action state. |
| `DocumentNav` | The five core documents in fixed order with display names (PRD, BRAIN, ARCHITECTURE, PLAN, PLAN-DAY), 40px rows, `aria-current="true"` on active, numeral in micro type, `Lock`+reason only when unavailable; roving tabindex with arrow/Home/End; sticky tab strip below 1024; the `AgentHandoff` entry is visually and semantically **separate** from the five | props: `documents: DocMeta[]`, `active: DocKey`, `onSelect`. |
| `MarkdownView` | Safe preview from `lib/markdown.ts` as React nodes (escape HTML first; headings, lists, tables, fenced code, bold/italic/inline-code, links, blockquotes, hr). No `dangerouslySetInnerHTML`. Reading body 16px (`--fs-body`, brief ≥14px), monospace only inside code, `--measure-read` (72ch) | props: `source: string`, `ariaLabel: string`. |
| `DocumentToolbar` | Copy current, download current, download complete ZIP (5 docs + AGENTS.md), regenerate (primary only in this toolbar context; ZIP secondary per 02 §10.1); labels visible on desktop, icon+label/tooltip on mobile; per-action pending + success via `StatusLine`; copy failure inline | props: `activeDoc`, `busy`, `onCopy`, `onDownload`, `onDownloadZip`, `onRegenerate`, `zipError?`. |
| `AgentHandoff` | Sixth deliverable, visually distinct **forest emphasis panel** (one of the two allowed, 02 §8.8): label "Assembled in-browser from your generated documents", preview (collapsible), copy, download, included in ZIP as `AGENTS.md`; never counted among the five | props: `content: string`, `onCopy`, `onDownload`. Built in-browser from `files` + selected idea (no API call). |
| `DocSkeleton` | Loading placeholder for navigator + preview + toolbar, static pale-sage, reduced-motion safe | props: none. |

Document file keys are the exact API keys (`PRD.md` … `PLAN-DAY.md`); display names come from `format.ts`; ZIP entry names are the API keys + `AGENTS.md`.

### 3.7 Guide view (`src/components/guide/GuideView.tsx`)

Preserve the explainer substance (what it does / what it is capable of / who it is for) inside the new shell as a measured
editorial essay (02 "measured essay" composition). Mandatory corrections: remove the "Your own Gemini key" capability bullet
(`App.tsx:78` baseline); state NVIDIA-only generation, template fallback, save/mentor prerequisites, and honest limitations
(no auth, no rate limiting, DB-dependent save). No API calls; content constants only; no fabricated metrics.

### 3.8 Settings view (`src/components/settings/SettingsView.tsx`)

`GET /api/health` on mount (abort-guarded, StrictMode-safe), showing `service`, `version`, `llm_configured`, `db_configured`
as a system ledger (02 composition); provider policy statement ("Generation runs on NVIDIA NIM only. No API keys are entered
or stored in the browser."); workspace reset action with `Dialog` confirmation that clears in-memory state and returns to
Atelier; loading/error states; no key field, no model picker, no other provider UI.

---

## 4. Frontend lib contracts (`src/lib/`)

| Module | Owner | Contract | Notes |
|---|---|---|---|
| `types.ts` | Engineer | **Shared with backend.** Preserve all current exports; additive extensions allowed; erasable TS syntax only | `server/index.mjs:6`, `lib/*.ts` import it; `npm run check` guards it |
| `pools.ts` | KEEP | `SKILL_POOL` (54 names), `INTEREST_POOL` (30 names), `pickRandom` | Brief says 55/28 — measured truth is 54/30; do not invent a 55th |
| `session.ts` | KEEP | `getSessionId()` | Remove the dead `"use client"` directive if touching |
| `tech.ts` | **NEW** | `TECH_GROUPS: { id, label, skills: string[] }[]` covering **all 54** `SKILL_POOL` names exactly once across 9 groups (Frontend, Backend, Languages, Data, AI/ML, Mobile, Cloud, DevOps, Testing & Design); derive `ALL_TECH` | Coverage invariant: flattened set === new Set(SKILL_POOL); no invented names |
| `routes.ts` | **NEW** | §2.3 | No router dependency |
| `api.ts` | **NEW** | `generateIdeas(profile): Promise<GeneratedResult>` (count:3, `user_model:"nvidia"`, no key), `saveIdea(idea): Promise<{id}>`, `researchIdea(idea, profile): Promise<{dossier, source, provider}>`, `generateProjectFiles(idea, profile, research?): Promise<{files, source, provider}>`, `askMentor({ideaId, message, history}): Promise<{reply, source, intent}>`, `getHealth(): Promise<Health>`; maps non-2xx/network to typed `ApiError { code, message, retryable }` | No component calls `fetch` directly (grep gate) |
| `markdown.ts` | **NEW** | `renderMarkdown(source): React.ReactNode`; escape-first; headings, ordered/unordered lists, tables, fenced code, bold/italic/inline code, links (scheme whitelist `http/https/mailto`), blockquotes, hr | No HTML injection path; no dependency |
| `zip.ts` | **NEW** | `createZip(files: { name: string; content: string }[]): Blob`; STORE method, UTF-8 flag, CRC32, DOS date/time, correct local + central directory + EOCD | Dependency-free; verified by extracting in QA |
| `format.ts` | **NEW** | display labels: difficulty, weeks phrase, band label/description, document display names, safe download filename, duration formatting | Single place for copy formatting |
| `clipboard.ts` | **NEW** | `copyText(text): Promise<boolean>` with Clipboard API + textarea fallback | Secure-context failure is a normal path with visible error |

---

## 5. Style architecture (`src/index.css` + `src/styles/`)

`02-DESIGN-SYSTEM.md` places every token in `src/index.css :root` (§4 colour, §6 spacing/radii/elevation/z-index, §9 motion).
That is authoritative: `src/index.css` = token `:root` blocks **as written in 02** plus an import manifest; the other
stylesheets hold rules only and never redefine tokens. Class naming is 03 §0: **`if-` prefix, one BEM block per component**
(`if-view`, `if-header`, `if-sheet`, `if-rule`, `if-tab`, `if-margin`, `if-ledger`, `if-panel`, `if-btn`, `if-field`, `if-chip`,
`if-meter`, `if-notice`, `if-nav`, `if-rail`, `if-workspace`, `if-md`, `if-skeleton`; `__element` / `--variant`). No other
naming scheme may be introduced.

| File | Writer | Contents |
|---|---|---|
| `src/index.css` | Engineer | `:root` token blocks copied **verbatim** from `02` §4/§6/§9 (no invented tokens, no hex aliases), then `@import` of the stylesheets below in cascade order. |
| `src/styles/base.css` | Engineer | Reset; `html/body` on `--stone` (no `overflow-x` masking); typography defaults from 02 §5; `:focus-visible` 2px `--ring` offset 2; `::selection`/caret/scrollbar theming (02 §11.9); layout primitives (`if-grid`, margin column, stack/cluster) and the six-state breakpoint table from 03 §2.1; reduced-motion baseline. |
| `src/styles/components.css` | Engineer | Shared primitives + shell classes, including the composition grammar implemented once (`if-sheet`, `if-rule` + `if-tab`, paper-stack, specimen label, measurement meter, title block, emphasis panel) per 02 §8 / 03 §2.2. |
| `src/styles/views.css` | Engineer | Per-view composition classes (form bench, ledger of sheets, title block + spine, three-pane workspace, measured essay, system ledger) per 03 §4. |
| `src/styles/motion.css` | **Motion only** (empty file created by engineer phase 1, imported here) | Choreography: entrance/reveal classes, transitions, keyframes, route cross-fade, reduced-motion overrides. Uses `--dur-*`/`--ease-*`/`--stagger-*` from 02 §9 verbatim; redefining tokens is a defect (proposals go through 02/root). |

Hygiene gates: zero `style={{…}}` in `src/**`; no `!important` outside reduced-motion; **no hex value outside `src/index.css :root`**
(02 §12.15); no `px` type sizes (rem); every interactive component has all states; no `outline:none` without an equivalent visible
ring; no 999px radius outside status dots; no pill buttons/chips/tabs/nav items; no breakpoint outside the six mandated widths
and the four internal ones (03 §2.1); every class uses the `if-` BEM convention.

---

## 6. Single-writer file ownership map (all five agents)

> "Single writer" = only this agent may modify the path during its window. Cross-agent changes go through the root.
> The Agent 3 window closes only when the engineer declares the implementation pass complete; Agent 4's window then opens.

| Path / scope | Agent 1 (Architect) | Agent 2 (Design) | Agent 3 (Engineer) | Agent 4 (Motion) | Agent 5 (QA) | Root |
|---|---|---|---|---|---|---|
| `docs/redesign/01-AUDIT.md`, `05-OWNERSHIP.md`, `07-ARCH-REVIEW.md` | **WRITE** | read | read | read | read | read |
| `docs/redesign/02-DESIGN-SYSTEM.md`, `03-LAYOUT-SPEC.md`, `04-VISUAL-REVIEW.md` | read | **WRITE** | read | read | read | read |
| `docs/redesign/06-MOTION.md` | read | read | read | **WRITE** | read | read |
| `docs/redesign/08-QA-REPORT.md` | read | read | read | read | **WRITE** | read |
| `index.html` | — | — | **WRITE** | — | read | integration only |
| `src/main.tsx`, `src/App.tsx`, `src/index.css` (token `:root` + imports, per 02) | — | — | **WRITE** | — | read | integration only |
| `src/styles/base.css`, `components.css`, `views.css` | — | — (values in 02) | **WRITE** | read | read | — |
| `src/styles/motion.css` | — | — | create empty + import (phase 1) | **WRITE** (phase 2) | read | conflict resolver |
| `src/components/shell/**`, `shared/**`, `atelier/**`, `ideas/**`, `project/**`, `documents/**`, `guide/**`, `settings/**` | — | — | **WRITE** | edit only after engineer window closes, via root | read | conflict resolver |
| `src/components/motion/**` | — | — | — | **WRITE** | read | — |
| `src/lib/**` (frontend) | — | — | **WRITE** | no (imports only) | read | — |
| `src/lib/types.ts` | read-only contract | — | **WRITE (additive only, §1.2)** | no | read | escalation required for any export change |
| `scripts/frontend-test.mjs` | read | — | — | — | **WRITE** (rewrite for new UI) | read |
| `.design-review/**` (gitignored) | read | read | read | read | **WRITE** (screenshots/traces) | read |
| `package.json`, `package-lock.json` | — | — | **do not touch** (lucide already added by root) | — | — | **WRITE** only |
| `README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/**` outside `docs/redesign/` | — | — | do not touch | — | — | do not touch |
| `server/**`, `lib/**`, `api/**`, `vercel.json`, `.env*`, `config.json`, `scripts/check-logic.mjs` | read-only for **everyone** (brief §2.1) | read-only | read-only | read-only | read-only | read-only |

Rules: (a) nobody edits another agent's path even to "fix a typo" — report through the root; (b) Agent 4 may not edit
`src/index.css` or view files during phase 2; if a motion fix needs a component change, the root sequences a short
engineer window after motion's pass; (c) docs are append-only for their owner, never edited by others.

---

## 7. Obsolete files and deletion protocol

Delete **only after** the new implementation no longer references them, and only after the proof commands return empty.

| File | Current references (baseline) | Deletion prerequisite |
|---|---|---|
| `src/components/ApiKeyField.tsx` | `src/App.tsx:5,95` | App rewritten without it |
| `src/components/ModelPicker.tsx` | `src/components/IdeaForm.tsx:8,111` | IdeaForm replaced |
| `src/lib/apikey.ts` | `ApiKeyField.tsx:2`; `IdeaForm.tsx:3`; `ResearchPanel.tsx:3`; `MentorChat.tsx:3` | all four files replaced/deleted |
| `src/lib/model.ts` | `IdeaForm.tsx:4`; `ResearchPanel.tsx:4`; `ModelPicker.tsx` | as above |
| `src/components/FitGauge.tsx` | `IdeaCard.tsx:2` | replaced by `FitMeter` |
| `src/components/IdeaCard.tsx` | `ResultsList.tsx:2` | replaced by `IdeaSheet` |
| `src/components/ResultsList.tsx` | `App.tsx:3` | replaced by `IdeasView`/`IdeaBoard` |
| `src/components/ResearchPanel.tsx` | `ResultsList.tsx:3` | replaced by `ResearchStation` + `DocumentsView` |
| `src/components/SkillPicker.tsx`, `InterestField.tsx`, `IdeaForm.tsx`, `MentorChat.tsx` | App/results | replaced by the atelier/project component sets (delete old names, not new) |
| `ModelChoice` type | `src/lib/types.ts:4`, `IdeaForm.tsx:5`, `ModelPicker` | **Only remove after** no `src` reference; `types.ts` is backend-shared, so prefer leaving a harmless unused export over risky removal |
| Old CSS classes (`.idea*`, `.picker-*`, `.keyrow`, `.msg`, `.btn-cta`, `.sec*`, `.top-pick`, `.chip*`, `.mono`, `.tool-label`, `.meta-strip`, `.dossier`, `.files-note`, `.roadmap`, `.gauge`, `.fit-*`, `.form-grid`, `.wrap`, `.page-*`, `.kicker`, `.empty-state`, `.fallback-notice`, `.pending`) | `src/index.css` | deleted with the stylesheet rewrite (no partial edit) |
| Old Playwright assertions for provider/model/top-pick/5-downloads | `scripts/frontend-test.mjs:27,31-35,46-51,65-67,91,101-105` | QA rewrites the suite; **file is not deleted**, it is QA-owned |

**Proof commands** (run by engineer before each deletion; all must be empty except the file being deleted):

```powershell
# after the rewrite, these must print nothing:
git grep -n "ApiKeyField\|ModelPicker\|FitGauge\|IdeaCard\|ResultsList\|ResearchPanel" -- src
git grep -n "getApiKey\|setApiKey\|getModelChoice\|ideaforge_gemini_key\|ideaforge_model" -- src
git grep -n "user_api_key" -- src index.html
git grep -n "user_model" -- src/components src/App.tsx
git grep -n "Gemini\|gemini" -- src index.html
git grep -n "Top pick\|featured" -- src
git grep -n "style={{" -- src
```

Expected after deletion: zero UI occurrences of provider/model plumbing (the constant lives inside the request body literal in
`src/lib/api.ts` only), zero key fields, zero `Top pick`/`featured`, zero inline styles. `npm run check`, `tsc --noEmit` and
`npm run build` must stay green after every deletion batch.

---

## 8. Component contracts — data mappings (no invention)

| UI field | Source (must exist in payload) | Where rendered |
|---|---|---|
| Idea rank 01/02/03 | array index 1..3 from `/api/generate` | `IdeaSheet`, `ProjectHeader` |
| Title, domain, difficulty, duration | `idea.title/domain/difficulty/duration_weeks` | `IdeaSheet`, `ProjectHeader` |
| Brief / summary | `idea.summary` | `IdeaSheet`, `ProjectNarrative` |
| Why it fits | `idea.why_fits` + `idea.fit.matched_interests/matched_skills/band` | `IdeaSheet`, `ProjectNarrative`, `FitMeter`, `SignalChips` |
| Features | `idea.features[]` | `FeatureLedger` only (not on the ideas list) |
| Stack / skills | `idea.stack[]`, `idea.skills_used[]` | `IdeaSheet` (bounded), `StackPanel` |
| Roadmap | `idea.roadmap[]`, `idea.duration_weeks` | `RoadmapSpine` |
| Research dossier | `dossier.summary/market_context/existing_solutions/gap/advanced_features/validation_plan/risks` + `source`/`provider` | `ResearchStation` |
| Documents | `files["PRD.md"]`, `files["BRAIN.md"]`, `files["ARCHITECTURE.md"]`, `files["PLAN.md"]`, `files["PLAN-DAY.md"]` + `source`/`provider` | `DocumentWorkspace` |
| AGENTS.md handoff | **derived in-browser** from `files` + selected idea (label it clearly) | `AgentHandoff` |
| Mentor reply | `reply`, `source`, `intent` | `MentorStation` |
| Health/policy | `GET /api/health`: `ok, service, version, llm_configured, db_configured` | `SettingsView` |

Forbidden without a payload field: target user, innovation score, market size, timeline dates, ratings, votes, testimonials,
"AI confidence", invented provider names, invented document counts. `returned_count < 3` must be shown truthfully with a
regenerate action, never padded.

---

## 9. Ordered integration checklist (gated, single-writer)

**Phase 0 — Setup & freeze (root, before engineer starts)**
- [ ] `docs/redesign/01-AUDIT.md` + `05-OWNERSHIP.md` approved; `02`/`03` available; `06` motion plan available.
- [ ] Baseline recorded: `tsc --noEmit` 0; `npm run check` 29/29; `npm run build` success; `git status` snapshot (M package.json/lock/.gitignore + ?? api/ + ?? docs/redesign/ are expected).
- [ ] `lucide-react@1.84.0` present; icon names verified; no `package.json` edits by engineer.
- [ ] Engineer window opens; all other agents stop writing `src/**`/`index.html`.

**Phase 1 — Engineer implementation (Agent 3, in this order)**
1. Create the new filesystem skeleton (`src/styles/*`, `src/components/{shell,shared,atelier,ideas,project,documents,guide,settings}`, `src/lib/{routes,api,tech,markdown,zip,format,clipboard}.ts`) and an empty `src/styles/motion.css` imported by `src/index.css`.
2. `index.html`: DM Sans 400/500/600/700, keep title/description, add theme-color, remove Inter.
3. `src/index.css`: copy the token `:root` blocks from `02` §4/§6/§9 verbatim + import manifest; then `base.css` (reset, type, focus, browser surfaces, layout primitives, reduced-motion baseline), `components.css` (primitives + composition grammar), `views.css` (view compositions).
4. `lib/types.ts` additive review (R1 rules); `lib/tech.ts` (54 names, coverage invariant); `lib/routes.ts`; `lib/api.ts` (NVIDIA-only body, typed errors); `lib/format.ts`; `lib/clipboard.ts`.
5. Shell: `AppShell` (`<nav aria-label="Views">`), `NavRail` (84px), `MobileNav` (64px + safe area), `BrandMark`, `ViewHeader` (rule + filing tab, no kicker), `StatusPill`, `GatedView`, skip link, focus management, hash routing, unknown-hash normalisation.
6. Shared primitives per 02 §10: `Button` (3 sizes × 5 variants, stable-width loading), `IconButton`, `Field`, `SegmentedControl`, `Notice`, `Tooltip`, `EmptyState`, `Skeleton`, `Sheet`, `SectionRule`, `StatusLine`, `Dialog` (only if used), `Toast` (copy/download only).
7. State root in `App.tsx`: §2 model, gates, invalidations, action handlers, error taxonomy.
8. Atelier view (hero h1, mode switch, interest composer, tech palette, summary, preferences, generate bar) + API-aligned validation.
9. Ideas view (board, sheet, meter, signal chips, fallback notice, skeletons, empty state).
10. Project view (header/save, narrative, ledger, stack, roadmap) then research station, then mentor station.
11. Documents: `lib/markdown.ts`, `lib/zip.ts`, `DocumentWorkspace`, nav, toolbar, `AgentHandoff`, regenerate, states.
12. Guide (corrected copy) and Settings (health, policy, reset).
13. Delete obsolete files (§7) with proof; remove `types`' `ModelChoice` only if provably unreferenced.
14. Responsive pass at 1440/1280/1024/768/390/360: no horizontal scroll, no fixed-element overlap, 3/9 split at ≥1024, bottom-nav padding, 44px targets.
15. A11y pass: one h1/view, labels, 2px forest focus ring, measured contrast pairs, live regions, keyboard traversal (incl. roving tabindex in SegmentedControl/DocumentNav), reduced-motion baseline.
16. Gates: `tsc --noEmit` clean · `npm run check` 29/29 · `npm run build` success · grep matrix §7 empty · zero inline styles · no provider/key UI · one primary button per view · no hex outside `:root` · 999px only on status dots.
17. Declare engineer window closed (message to root).

**Phase 2 — Motion (Agent 4, after phase 1 gate)**
- [ ] Edit only `src/styles/motion.css` + `src/components/motion/**`; component edits via root only.
- [ ] Reuse 02 §9 tokens verbatim; one authored sheet reveal per view + ≤48ms stagger ≤4 items; state changes 140–200ms; no infinite decorative loop; no layout animation; content never opacity-gated.
- [ ] `prefers-reduced-motion` disables transforms/opacity sequences and smooth scrolling; keyboard-triggered actions get no motion.
- [ ] `tsc` + `build` clean; no layout shift introduced; declare window closed.

**Phase 3 — Independent review (parallel)**
- [ ] Agent 5: rewritten `scripts/frontend-test.mjs` + `08-QA-REPORT.md` (gates, provider removal, documents/ZIP/markdown/copy, a11y, reduced motion, 6 widths, console clean).
- [ ] Agent 1: `07-ARCH-REVIEW.md` against this document + brief (state model, contracts, single-writer, no fabricated data, traceability, forbidden patterns).
- [ ] Agent 2: `04-VISUAL-REVIEW.md` visual critique with 0–10 scores per major component.
- [ ] Root collects verdicts; any component < 8 or critical issue → phase 4.

**Phase 4 — Fix loop**
- [ ] Engineer (or root for cross-owner conflicts) fixes rejected items; QA re-validates affected checks; repeat until no critical issue.
- [ ] Regression gates re-run after every fix: tsc, check, build, frontend suite, grep matrix.

**Phase 5 — Final validation (root)**
- [ ] All gates green; backend diff empty relative to the recorded baseline; screenshots at 6 widths; final report with original problems, decisions, files, agent summaries, scorecard, remaining issues.

---

## 10. Requirement traceability matrix (brief §2/§4/§5/§6 → component → verification)

### §2 Hard constraints

| ID | Requirement | Owner component/mechanism | Verified by |
|---|---|---|---|
| 2.1 | Frontend only; no backend/API/config edits | write scopes (§6); nobody touches `server/ lib/ api/ vercel.json .env* config.json scripts/check-logic.mjs` | `git status` allowed-file check + `git diff --stat -- server lib api vercel.json .env.example scripts/check-logic.mjs` empty |
| 2.2 | No API contract changes | `lib/api.ts` maps the fixed shapes; no query changes beyond the fixed body | code review in `07`; network payload checks in QA |
| 2.3 | No fabricated data | §8 mapping table; empty arrays omit/announce; `returned_count<3` truthful | `07` data audit + QA fallback run |
| 2.4 | NVIDIA only; no key field/provider picker; every request `user_model:"nvidia"`, no `user_api_key`; no other provider UI | `lib/api.ts`; absence of ApiKeyField/ModelPicker; Settings policy copy | grep matrix §7 empty; Playwright asserts no key/model controls and request body |
| 2.5 | Preserve functionality (generation, fit display, dossier, save, mentor, 5 docs, downloads + ZIP + copy + Markdown preview) | Atelier→Ideas→Project→Documents chain | QA functional suite |
| 2.6 | No secrets in frontend | `lib/api.ts` only; no env reads | `git grep -n "import.meta.env" -- src`; bundle scan |
| 2.7 | Only react/react-dom/lucide-react frontend deps off the platform | no imports beyond these; `package.json` untouched | `git diff package.json` empty; `npm ls` |
| 2.8 | Lucide only (14/16/18/20, stroke 1.75) + BrandMark; no emoji/Unicode icons | all icon usages; `BrandMark` | grep for `▲ ✓ ◎ ◆ ✨` and inline `<svg` outside BrandMark |
| 2.9 | Keep README/docs/AGENTS/CLAUDE | not in any write scope | `git status` shows no change |

### §4 Product decisions

| ID | Requirement | Component(s) | Verified by |
|---|---|---|---|
| 4.1 | Forest nav rail ≥1024 (84px), brand mark, six destinations, active indicator; mobile bottom nav (64px + safe area); content offset | `AppShell`, `NavRail`, `MobileNav`, `BrandMark` | 6-width screenshots; no overlap; `aria-current` |
| 4.2 | Hash routing for six routes; back/forward works | `useHashRoute`, `lib/routes.ts`, `App` | Playwright hash/back/forward test |
| 4.3 | Six views exist | view set §3 | route smoke test per hash |
| 4.4 | Gates: Ideas after generation; Project/Documents after selection; Documents after files; visibly with reason | `gateFor`, nav locked states, `GatedView` | direct-URL gate tests + `aria-disabled` assertions |
| 4.5 | Exactly three ideas; no count control; equal usability; rank numerals | `IdeasView`, `IdeaBoard`, `IdeaSheet` | payload `count:3`; no count input; no featured class/text; 1–3 cards rendered truthfully |
| 4.6 | Modes Automatic (default, minimal) / Customized; progressive disclosure | `ModeSwitch`, `PreferenceControls`, `TechPalette` | default-state test; custom reveal test |
| 4.7 | Both modes enforce ≥1 interest OR ≥1 tech | `AtelierView` validation | empty submit blocked with message; interests-only and tech-only both allowed |
| 4.8 | Technology palette 9 groups from `tech.ts`, keyboard, `aria-pressed`, chosen summary + one-click removal | `TechPalette`, `TechChip`, `SkillSummary`, `lib/tech.ts` | coverage check (54 names), keyboard test, `aria-pressed`, removal test |
| 4.9 | Deep-dive sections map only to real fields, truthful labels | `ProjectView` subcomponents §3.5 | `07` data audit + visual labels |
| 4.10 | Documents workspace: nav, preview, safe Markdown, copy, per-doc download, ZIP, regenerate, loading/error, ≥14px body | `DocumentsView` set, `lib/markdown.ts`, `lib/zip.ts` | ZIP extraction; copy test; XSS payload test; regenerate test |
| 4.11 | AGENTS.md handoff: distinct sixth deliverable, labeled assembled in-browser, copy + download, in ZIP | `AgentHandoff`, `DocumentToolbar`, ZIP builder | ZIP contains `AGENTS.md` + 5 docs; label present; still 5 core docs |
| 4.12 | Save then mentor unlock; honest DB-off error with recovery; never fake saved state | `ProjectHeader` save, `MentorStation` locked/saved states | DB-off run: 500 → inline error + retry; mentor locked with reason |
| 4.13 | Remove Gemini key + model picker, retire libs; requests `user_model:"nvidia"` no key | deletion list §7, `lib/api.ts` | grep matrix; network body assert |
| 4.14 | `index.html`: DM Sans, title/meta kept, theme-color added | `index.html` | DOM check; no Inter link |
| 4.15 | Guide preserves explainer content | `GuideView` | content review (three sections) |
| 4.16 | Settings view | `SettingsView` | health states; policy statement; reset |

### §5 Visual identity

| ID | Requirement | Owner | Verified by |
|---|---|---|---|
| 5.1 | Exact palette tokens; no purple/neon/bright blue | `index.css :root` per 02 §4; Agent 2 spec | computed styles; token diff vs `02` |
| 5.2 | DM Sans only; hero/section/card/body/supporting/meta scale; line-heights; ~66ch | 02 §5 tokens in `index.css`; `base.css` | computed font-family/size checks; reading-width check |
| 5.3 | Spacing 4/8/12/16/24/32/48/64/96 | 02 §6 `--sp-*` + semantic gaps; no ad-hoc px | grep for off-scale px in styles |
| 5.4 | Radius 2/4/10, 999 only status dots | 02 §6 `--r-*` | grep `border-radius` |
| 5.5 | 1px borders `--border-control`/`--border-stone`/`--rule`; warm low shadow; no neon shadows | 02 §4/§6 | computed styles |
| 5.6 | Asymmetric 3/9 editorial composition, filing-tab numerals, rules, layered surfaces, no identical-card repetition | `IdeaBoard`, `ViewHeader`, `SectionRule`, `Sheet`, view CSS; 02 §8 + 03 | Agent 2 review + `07` composition audit |
| 5.7 | Motion tokens/cubic-beziers, stagger ≤60ms, no infinite decorative, reduced motion | `motion.css` (Agent 4) using 02 §9 | motion review + reduced-motion Playwright |
| 5.8 | A11y floor (landmarks, one h1, labels, aria-pressed/current, 2px forest focus ring, 4.5:1 text, 3:1 UI, 44px mobile, keyboard, reduced motion) | shared primitives + all views | QA a11y checks; contrast computation; keyboard pass |
| 5.9 | Content: no emojis as icons; restrained semantics; truthful labels | all copy | grep + review |

### §6 Component contract

All §6 names exist (or are explicitly renamed with reason recorded): `AppShell, NavRail, MobileNav, BrandMark, ViewHeader, StatusPill; AtelierHero, ModeSwitch, InterestComposer, TechPalette (+TechChip), SkillSummary, PreferenceControls, GenerateBar; IdeaBoard, IdeaSheet, FitMeter, SignalChips, EmptyState, FallbackNotice, SkeletonCard; ProjectHeader, ProjectNarrative, FeatureLedger, StackPanel, RoadmapSpine, ResearchStation, MentorStation; DocumentWorkspace, DocumentNav, MarkdownView, DocumentToolbar, AgentHandoff, DocSkeleton; Button, Field, IconButton, Notice, Tooltip, Dialog, StatusLine`. Additions beyond the brief's list (recorded): `SegmentedControl, Sheet, SectionRule, GatedView, SkipLink, Toast, FeasibilitySpec` (03 §4.3 §05 expected a feasibility section; it is rendered from real fields only). Any deviation must be recorded in `07-ARCH-REVIEW.md` with justification.

---

## 11. Conflicts, concurrency and escalation

1. **Single-writer discipline is mandatory**; path overlap is a process error, not a merge problem. If two agents need the same file, the root creates a short sequential window and only one edits.
2. **Engineer-first ordering.** Agent 4 must not start until the engineer's phase-1 gate passes; Agent 5 may write the new test suite only after the engineer's shell+routes land.
3. **Docs never edit code; code never edits docs** (except by the owning agent's own doc file).
4. **Escalation:** design value/layout conflict → Agent 2's `02/03` wins over this document; structural/contract conflict → this document wins over individual components, brief wins over this document; implementation impossibility → root decides and records in `07`.
5. **Backend rule:** any temptation to "just add a field to the API" is out of scope — map only existing payload fields; if data is missing, omit the section (and state the honest limitation in Guide).
6. **Baseline git dirt** (`M package.json`, `M package-lock.json`, `M .gitignore`, `?? api/`, `?? docs/redesign/`) is expected; no agent reverts or "cleans" it. Final backend-diff evidence must be taken against this snapshot.

---

## 12. Architecture-review checklist (drives `07-ARCH-REVIEW.md`)

- [ ] Component tree per view matches §3; no missing/renamed §6 component without recorded justification; additions recorded.
- [ ] State root is the only workspace owner; no duplicated derived state; invalidations per §2.2 implemented.
- [ ] Gates match §4.4; direct URL access renders `GatedView` with reason; no redirect loop; locked nav items visible with reason.
- [ ] Every rendered value is traceable to an API payload (§8); no fabricated content; `returned_count<3` handled honestly.
- [ ] Provider policy: no key/model UI, requests `user_model:"nvidia"` and no `user_api_key`; obsolete libs deleted; grep matrix clean.
- [ ] Documents: five exact API keys + in-browser `AGENTS.md`; copy/per-doc download/ZIP/regenerate; ZIP contains 6 entries; markdown escapes and whitelists link schemes; no `dangerouslySetInnerHTML`.
- [ ] Shared primitives implement every state per 02 §10 (default/hover/active/focus-visible/disabled/loading + selected/invalid); no icon-only control without accessible name; icon sizes/stroke per 02 §7.
- [ ] One primary button per view; `SegmentedControl` and `DocumentNav` roving tabindex; `FitMeter` `role="meter"` with values.
- [ ] Composition grammar implemented once (sheet, section rule + filing tab, paper stack once per view, specimen label, meter, title block, emphasis panel max twice) per 02 §8; no kicker/eyebrow; no identical-card page structure.
- [ ] A11y floor: landmarks, `<nav aria-label="Views">`, one h1/view, labels wired, `aria-current`/`aria-pressed`, 2px forest focus ring, measured contrast pairs only, 44px mobile, live announcements, reduced motion.
- [ ] Styles: tokens only in `index.css :root`; zero inline styles; no hex outside `:root`; motion confined to `motion.css`/`components/motion`; no `overflow-x` masking; browser surfaces themed.
- [ ] Responsiveness: 1440/1280/1024/768/390/360 inspected; rail/bottom-nav offset; no horizontal scroll; worst-case text handled; 03 §11 layout acceptance checklist passes.
- [ ] Composition matches 03: six-view model, gating reasons, honest counts (`ideas.length`, no fabricated third), 3/9 ledger margin at ≥1024, Documents 3-pane/2-pane/1-pane breakpoints, one paper-stack edge and at most one forest emphasis panel per view (Documents handoff is the second, with the rail).
- [ ] Verification: `tsc --noEmit` clean; `npm run check` 29/29 untouched; `npm run build` success; new Playwright suite green; console clean; backend diff empty.
- [ ] Single-writer compliance evidenced by path ownership in commits/diff; docs written by their owners.

---

## 12. Recorded deviations (root-approved, post-implementation)

| # | Deviation | Decision | Rationale |
|---|---|---|---|
| D1 | Documents route unlocks on sheet selection, not on generated files | **Approved** | The Documents view owns the "Generate starter pack" action; gating on files would deadlock the flow with no entry point. The empty state explains the step and carries the single primary action. |
| D2 | StatusLine from �3.2 replaced by inline ole="status" regions + Toast | **Approved** | Same announcement semantics with less chrome; verified by QA/a11y audit. |
| D3 | Mobile document tab strip scrolls horizontally inside its container | **Approved** | Page-level horizontal scroll remains zero; strip is keyboard operable and auto-scrolls the active tab into view. |
| D4 | /api/research and /api/project-files do not send session_id | **Approved** | The fixed server contract does not require it; persistence is not part of those endpoints. |
| D5 | Project �05 (Feasibility) and Settings �03 (status table) duplicate metadata shown elsewhere | **Deferred to next iteration** | The QA gate asserts that anatomy; removing it is a structural change that needs a suite update, not a defect in this pass. Header = summary, section = detail reading. |
| D6 | SectionShell / Guide rules are hand-rolled instead of reusing SectionRule | **Accepted (LOW, tracked)** | Visual output is identical; refactor scheduled with the next component change to avoid churn in the fix pass. |
