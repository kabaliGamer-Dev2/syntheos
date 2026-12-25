# 03 — Layout Spec: BOTANICAL INTELLIGENCE · THE DIGITAL PROJECT ATELIER

**Owner:** Agent 2 (Design Director) · **Status:** authoritative for composition, grids, regions and
responsive behaviour · **Companion:** `02-DESIGN-SYSTEM.md` (tokens, type, states). Where this file and
`02` disagree, `02` wins on tokens and states; this file wins on geometry.
**Scale here; taste in 02.** Implement these numbers; do not re-derive them.

Naming convention (all CSS classes): `if-` prefix — `if-view`, `if-header`, `if-sheet`, `if-rule`,
`if-tab`, `if-margin`, `if-ledger`, `if-panel`, `if-btn`, `if-field`, `if-chip`, `if-meter`, `if-notice`,
`if-nav`, `if-rail`, `if-workspace`, `if-md` (markdown), `if-skeleton`. One BEM block per component,
`__element` / `--variant`. No inline `style={{}}` for layout (the current `App.tsx`/`ResultsList.tsx`
pattern is retired).

---

## 1. The six-view model

| # | Route | View | Mode | Enabled when | Disabled reason (visible) |
|---|---|---|---|---|---|
| 01 | `#/atelier` | Atelier — configure the sheet | Operate | always | — |
| 02 | `#/ideas` | Ideas — three ranked sheets | Operate | ≥1 successful generation | "Generate your three ideas first" |
| 03 | `#/project` | Project — one sheet, deep dive | Operate | an idea is selected | "Open a sheet from Ideas first" |
| 04 | `#/documents` | Documents — five-document workspace + handoff | Read | documents generated | "Generate documents from a project first" |
| 05 | `#/guide` | Guide — how SYNTH EOS works | Read | always | — |
| 06 | `#/settings` | Settings — provider, session, workspace status | Operate | always | — |

Default route on load: `#/atelier` (missing/unknown hash → Atelier). `hashchange` → render view, reset
scroll to top **instantly**, move focus to the view `<h1 tabIndex={-1}>`. Back/forward must work.

**Gating rule:** gated destinations stay **visible** in the rail/nav with `aria-disabled="true"`, the
disabled visual state (`02` §10.4) and the reason as tooltip + `aria-describedby`. A direct hash visit to a
gated view renders the **gated empty state inside the real view frame** (header + EmptyState + CTA), never a
redirect — deep links and back/forward must not trap the user. No view shadows another: exactly one `<main>`
per view.

**State policy (audited reality, R8):** the workspace is **in-memory**. A reload returns to `#/atelier` with
empty state; only the session id persists (`sessionStorage`). Views must therefore never *require* prior
state to render: every view is reachable by hash and renders its honest empty/gated composition (§4). Do not
add persistence, and do not promise it in copy.

**Honest counts (audited risk R4):** `POST /api/generate` with `count:3` can return fewer than three usable
ideas. Ideas renders `ideas.length` sheets — never a fabricated third — and the header count plate and all
copy use the **real** count ("02 sheets"). If `1 ≤ n < 3`, an info `Notice` states that the model returned
`n` usable ideas and offers "Generate again"; if `n === 0`, the view's error composition applies. Nothing
anywhere may claim three when the payload has fewer.

---

## 2. Shell geometry

```
≥1024px                                   <1024px
┌────┬──────────────────────────────┐     ┌──────────────────────────────┐
│rail│  main (pad-page, max-width)  │     │  main (pad-page, max-width)  │
│ 84 │                              │     │                              │
│ px │                              │     │                              │
│    │                              │     └──────────────────────────────┘
└────┴──────────────────────────────┘     ┌──────────────────────────────┐
                                          │  fixed bottom nav 64 + safe  │
                                          └──────────────────────────────┘
```

```css
.if-shell            { display: block; min-height: 100dvh; background: var(--surface-app); }
.if-rail             { position: fixed; inset: 0 auto 0 0; width: 84px; z-index: var(--z-rail); }
.if-main             { margin-left: 84px; padding: var(--pad-page); }
.if-view             { max-width: var(--content-max); margin-inline: auto; }
.if-nav              { position: fixed; inset: auto 0 0 0; height: calc(64px + env(safe-area-inset-bottom));
                       z-index: var(--z-nav); }
@media (max-width: 1023.98px) {
  .if-main           { margin-left: 0; padding-bottom: calc(64px + 24px + env(safe-area-inset-bottom)); }
}
```

The view is optically centred inside the usable area (max-width + `margin-inline: auto`); **the asymmetry
lives inside the grid** (the 3/9 margin split in §4), never in page centring.

### 2.1 Breakpoint table (exact — implement these six states)

| Viewport | Rail | `--pad-page` | Usable width | `--content-max` | Grid | `--gap-grid` | Column width |
|---|---|---|---|---|---|---|---|
| **1440** | 84 fixed | 48 | 1440−84−96 = **1260** | **1240** | 12 | 24 | **81.33px** |
| **1280** | 84 fixed | 48 | 1280−84−96 = **1100** | 1160 (effective **1100**) | 12 | 24 | **69.67px** |
| **1024** | 84 fixed | 32 | 1024−84−64 = **876** | 960 (effective **876**) | 12 | 20 | **54.67px** |
| **768** | none, bottom nav | 32 | 768−64 = **704** | 704 | **8** | 16 | **74.00px** |
| **390** | none, bottom nav | 20 | 390−40 = **350** | 350 | **4** | 12 | **78.50px** |
| **360** | none, bottom nav | 16 | 360−32 = **328** | 328 | **4** | 12 | **73.00px** |

Internal breakpoints (only where a component needs them): **1200** (Documents 3-pane → 2-pane),
**1024** (rail ↔ bottom nav), **768** (12/8 → 4 columns, margin column dissolves), **480** (chip/touch
geometry). No other breakpoints may be introduced.

```css
:root {
  --content-max: 1240px; --pad-page: 3rem; --gap-grid: 1.5rem;
}
@media (max-width: 1279.98px) { :root { --content-max: 1160px; } }
@media (max-width: 1023.98px) {
  :root { --content-max: 960px; --pad-page: 2rem; --gap-grid: 1.25rem; }
}
@media (max-width: 767.98px) {
  :root { --content-max: 704px; --gap-grid: 1rem; }
}
@media (max-width: 479.98px) { :root { --pad-page: 1.25rem; --gap-grid: 0.75rem; } }
@media (max-width: 374.98px) { :root { --pad-page: 1rem; } }

.if-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr));
           column-gap: var(--gap-grid); }
@media (max-width: 1023.98px) { .if-grid { grid-template-columns: repeat(8, minmax(0, 1fr)); } }
@media (max-width: 767.98px)  { .if-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
```

`minmax(0, 1fr)` is mandatory on every track (long titles must not create horizontal scroll).

### 2.2 The Ledger Margin (the composition system, implemented once)

At **≥1024**, every view and every section uses the same split:

| Zone | Columns | Width @1440 | Role |
|---|---|---|---|
| **Margin** | 1–3 | 292 | filing tab numeral, marginalia, row labels, secondary/destructive actions |
| **Content** | 4–9 | 608 | headings, prose, forms — the 66ch measure lives here |
| **Ledger** | 10–12 | 292 | evidence, metadata, title block, status — *optional per section* |

`content` is never wider than `--measure-prose` (66ch) inside its 6 columns; the leftover width is
deliberate whitespace, not a reason to stretch text. The `ledger` zone is used where the view has real
metadata (Ideas sheet, Project §02/§03, Settings, Documents handoff) and left empty where it does not
(Atelier §01, Guide). Empty ledger zones are the asymmetry; never fill them with decoration.

At **768–1023** the margin collapses to **2 columns** (margin 1–2, content 3–8). At **<768** the margin
dissolves entirely: the filing tab sits **on the rule line** (never above a heading as an eyebrow) and the
heading starts at the left edge.

**Section anatomy (implement once as `.if-section`):**

```
┌──────────────────────────────────────────────────────────────────┐
│ [01] ─────────────────────────────────────────────────────────── │  ← 1px --rule; tab plate hung 10px above the rule
│                                                                  │
│                    Heading (h2, --fs-section, at col 4)          │
│                    Body / panel (at col 4, ≤66ch)                │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘   ← section gap: 48px desktop / 32px tablet / 24px mobile
```

- `.if-rule` = `border-top: 1px solid var(--rule); position: relative;` full content width.
- `.if-tab` (`.if-section__num`) = 20px tall forest plate with 11px/600 tabular numeral, hung at
  `top: -10px; left: 0`, `border-radius: 2px 2px 0 0`. It labels the **rule** (a filing tab), which is why it
  is not the banned "kicker above a heading": it is offset into the margin, attached to the line, and the
  heading below starts at the body column.
- Section vertical rhythm: `padding-block: 48px` desktop, `40px` at 1024, `32px` at 768, `28px` at <768;
  space above a heading (24px) > space below it (12px).
- Section numbers **carry information** (craft-floor condition): they are the product's step order
  (Atelier 01–03, Project 01–08), the payload's real rank (Ideas 01–03) and the document ledger order
  (Documents 01–05). They are navigation anchors, not decoration.

**Paper stack:** at most **once per view** (`02` §8 item 3). Atelier → the form sheet;
Project → the title block sheet; Documents → the preview panel; Guide → the essay sheet; Settings → the
system ledger panel. **Ideas → none** (three equal sheets must not be hierarchically distinguished; the board
is a bare ledger spread, rules only).

---

## 3. Shared view frame (all six views)

```
ViewHeader (12 cols)
  margin 1–3   : metadata plate — "02 / IDEAS" (fs-meta 600 uppercase, --muted-forest) — beside the h1, never above it
  content 4–9  : h1 (--fs-view, one per view) + one lead line (--fs-lead, ≤--measure-lead)
  ledger 10–12 : optional view status (StatusPill, count plate) aligned to the h1 baseline
  ── 2px --rule-strong under the header, full width, margin-top 24 ──
```

Exceptions: **Atelier hero** is the opening spread — h1 at cols **1–8** (display type may start at the grid
edge exactly once, on this one view), SessionLedger at 9–12, no rule above the h1. **Guide/Documents** h1
follows the standard frame (col 4).

Page paddings: header block `padding-block: 56px 32px` desktop, `40px 24px` tablet, `32px 16px` mobile.
After the last section: `padding-bottom: 96px` desktop / `72px` tablet / `48px` mobile (+ bottom-nav
padding on small screens, already added by `.if-main`).

`ViewHeader` is **not sticky** on any view (Documents uses its own sticky toolbar, §8).

---

## 4. Per-view composition

### 4.1 Atelier — `#/atelier`

Purpose: turn a profile into three sheets with minimal friction. Mode: Operate. Emphasis: **the bench** —
the Session Ledger and GenerateBar must make the run's parameters legible at a glance, so the user always
knows what "Generate" will ask for.

```
12-col
┌───────────────────────────────────────────────┬──────────────────┐
│ HERO  (cols 1–8)                              │ SESSION LEDGER   │
│ h1 --fs-hero, max 16 words                    │ (cols 9–12)      │
│ lead ≤56ch                                    │ ModeSwitch       │
│                                               │ 3 param rows     │
├───────────────────────────────────────────────┴──────────────────┤
│ [01] ───────────────────────────────────────────────────────────│
│  01 in margin  │ heading col 4      │ 10–12 empty                  │
│                │ InterestComposer (cols 4–9)                      │
│                │ hint / validation                               │
│ [02] ───────────────────────────────────────────────────────────│
│  SKILL SUMMARY │ heading col 4                                    │
│  (cols 1–3,    │ TechPalette: category label cols 4–5,            │
│   sticky,      │              chips cols 6–12                     │
│   chosen list) │                                                  │
│ [03] ───────────────────────────────────────────────────────────│
│  03            │ heading │ PreferenceControls:                    │
│                │ SegmentedControl difficulty cols 4–7             │
│                │ Weeks field cols 8–9                             │
├──────────────────────────────────────────────────────────────────┤
│ GENERATE BAR (sticky bottom, 72px)  status/summary  |  [Generate] │
└──────────────────────────────────────────────────────────────────┘
```

| Region | Grid @1440 | Height / spec | Contents |
|---|---|---|---|
| `AtelierHero` | 1–8 | auto, `padding-top 8px` | h1, lead. No kicker. |
| `ModeSwitch` | 9–12 | 40px segmented control (2 options: Automatic / Customized) | Automatic = interests only, difficulty medium, 12 weeks; Customized reveals Technology + Constraints. `role="radiogroup"`. |
| `SessionLedger` | 9–12 | panel, `--r-panel`, `--shadow-sheet`, padding 24 | 3 ruled rows: `Mode`, `Difficulty`, `Horizon` (weeks) + a top metadata plate "This sheet". Values update live from form state; unset values show "—" and helper "not set". No fabricated data. |
| §01 Your practice | tab 1; heading 4–9; composer 4–9 | `InterestComposer`: label, token input (`Field`), token chips below (specimen labels with `X` IconButton 14), hint "Separate with commas or Enter" | Optional in Automatic ("Optional — add interests to sharpen the fit"); required-by-rule: at least one interest **or** one technology. |
| §02 Technology palette | chosen ledger 1–3; heading 4–9; palette 4–12 | `SkillSummary` sticky at `top: 24px` in margin: title "Chosen", count plate "N / 55", chip list with remove buttons, "Clear all" ghost sm | `TechPalette`: 9 category rows; category label `--fs-meta`/600 uppercase `--muted-forest` at cols 4–5; `TechChip`s cols 6–12, `gap: 8px` |
| §03 Constraints | tab 1; heading 4–9 | `Difficulty` segmented 4–7 (5 options); `Weeks` field 8–9 (`type=number`, 1–52, suffix "weeks") | Validation inline per field. **No count control** (always 3). No model picker. |
| `GenerateBar` | 1–12 | 72px, sticky `bottom: 24px`, `--surface-bar`, 1px top `--rule`, `--shadow-bar`, `--z-sticky` | Left: live summary `"3 sheets · medium · 12 weeks"` + validation/error (`role="alert"`) or status (`role="status"`). Right: `Button primary lg` "Generate three ideas" + hint `--fs-chip` "Exactly three, ranked". |

Behaviour: validation errors appear **in the bar** (and beside the offending field); Generate is never
disabled for missing input — pressing it surfaces the validation (discoverability > pre-emptive disabling).
While generating: button `aria-busy`, label unchanged, status "Composing three sheets…", 2px indeterminate
rule above the bar; the view is **not** blocked and the bar remains scroll-stable.

Empty / loading / error: initial state = SessionLedger with "—" rows and a one-line instruction; no data
fakery. Loading = as above; on success the app routes to `#/ideas`. Error = error `Notice` inside the bar
with the server's own message + "Try again".

Responsive deltas: **1280** unchanged. **1024**: hero 1–7, SessionLedger 8–12; palette category label 4–4
+ chips 5–12. **768**: hero full width, SessionLedger becomes a full-width 3-row strip under the hero
(rows become horizontal: mode | difficulty | weeks); SkillSummary becomes a horizontal chosen strip above
the palette (chips wrap, count plate right). **390/360**: single column; hero `--fs-hero` with **≤7-word
copy** (must fit 3 lines at 2.9rem/360px); ModeSwitch full width; sections stack with the tab on the rule;
GenerateBar becomes `position: sticky; bottom: calc(64px + safe-area + 12px)`, height auto (56px), summary
line hidden below 390 (status only), Generate button full width.

### 4.2 Ideas — `#/ideas`

Purpose: receive three ranked sheets and choose one. Mode: Operate. Emphasis: **the three sheets
themselves** — equal weight (no "top pick"), with the *reason* for each rank visible without opening.

```
┌ ViewHeader: margin "02 / IDEAS" | h1 "Three sheets" (4–9) | 10–12: StatusPill(source) + "03 sheets" ┐
│ ── 2px rule ──                                                                                     │
│ FallbackNotice (1–12, only when source === "fallback")                                             │
├───────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ╔═ SHEET 01 (1–12, 1px rule separator, padding-block 40) ═══════════════════════════════════════╗ │
│ ║ margin 1–3            │ narrative 4–9                    │ ledger 10–12                        ║ │
│ ║ 01  (--fs-numeral)    │ domain plate                     │ FitMeter (12 ticks)                 ║ │
│ ║ duration / difficulty │ h2 title (--fs-sheet)            │ SignalChips (interests/skills)      ║ │
│ ║ [Open sheet →]        │ summary (66ch)                   │ Stack (max 6 + "+N")                ║ │
│ ║                       │ why-fits block (pale-sage, 1px)  │                                     ║ │
│ ╚═══════════════════════════════════════════════════════════════════════════════════════════════╝ │
│ (sheets 02 and 03 identical structure — equal hierarchy, no featured/top-pick styling)             │
└───────────────────────────────────────────────────────────────────────────────────────────────────┘
```

| Region | Spec |
|---|---|
| `IdeaBoard` | container col 1–12; sheets separated by `border-top: 1px solid var(--rule)`, `padding-block: 40px` (desktop) / 32 / 28; **no cards, no shadows, no paper-stack edge on any sheet** (`02` §8 item 3 — equal hierarchy overrides the mounted-sheet signature here). |
| `IdeaSheet` margin (1–3) | rank numeral `--fs-numeral` 600 tabular `--forest`; metadata plate `DOMAIN · DIFFICULTY` (fs-meta, 600, uppercase, `--muted-forest`); duration row "12 weeks"; then `Button secondary sm` "Open sheet" + `ArrowRight` 14. |
| narrative (4–9) | title `--fs-sheet` (max 3 lines, clamp); `summary` `--fs-body`/66ch; `why_fits` block: `--pale-sage` bg, 1px `--rule`, `--r-xs`, padding 16, label plate "Why it fits" above the text (metadata, ≤3 words). |
| ledger (10–12) | `FitMeter` + band word; `SignalChips` two labelled groups; stack: specimen labels, first 6 + "＋N more" text (count real); nothing else. |
| `FallbackNotice` | warning `Notice`, full width 1–12, directly above the board, title "Template mode", body: what happened + "these sheets are complete and usable". |

Hover/focus: whole sheet is not a link; the title is a link to `#/project` (forest, underline on hover,
focus ring) and the "Open sheet" button is its twin. Sheet gets `background: transparent → --wash-hover`
at 4% only on `:hover` of the action area? **No** — no hover tint on a non-interactive sheet; hover styling
belongs to the two interactive affordances only (`:hover: hover` only).

Empty / loading / error: gated empty state = `EmptyState` with `00` tab, title "No sheets yet", body
"Three ranked sheets arrive here after your first generation.", primary "Configure your atelier".
Loading = `IdeaBoard` renders **3** `SkeletonCard` sheets (the requested count) matching the 3-zone geometry
(numeral block, title bar, 3 prose lines, meter ticks) — static, no shimmer; when the response arrives with
fewer, the skeletons are replaced by the real count (§1 honest counts, `Notice` info for 1–2). Error = error
`Notice` + "Try again" (re-runs the last profile) + secondary "Edit profile"; the previous sheets remain on
screen if they exist (never destroy good data for a failed retry).

Responsive: **1280** same 3 zones (ledger 280). **1024** same 3 zones but ledger 220 + narrative measure
stop at 60ch. **768**: 2 zones — margin 1–2 (rank + "Open"), narrative 3–8; the ledger becomes a
**horizontal metadata strip below the narrative** (meter + chips inline, wraps). **390/360**: single
column: rank plate **inline at the left of the title line** (not above it), then meta plate row, title,
summary, why-fits block, meter row, chips, then "Open sheet" full-width secondary. Hint text is dropped
before any control is; nothing truncates silently.

### 4.3 Project — `#/project`

Purpose: deep dive on the selected sheet and unlock research + mentor. Mode: Operate. Emphasis:
**the title block and the build journey spine** (a student must feel "this is a real, finishable project",
then see the week-by-week order).

```
┌ TITLE BLOCK SHEET (1–12, paper-stack edge) ─────────────────────────────────────────────┐
│ margin 1–3: 01 (rank numeral)          │ h1 title 4–8            │ title block 9–12    │
│                                        │ domain · summary line   │ Difficulty / Weeks  │
│                                        │                         │ Fit band            │
│                                        │                         │ [Save to workspace] │
└─────────────────────────────────────────────────────────────────────────────────────────┘
[01] Brief              margin 1–3 | heading 4–9 | summary 4–9 (66ch)
[02] Why it fits        heading 4–9 | why_fits 4–8 (66ch) | FitMeter + SignalChips 9–12 (evidence ledger)
[03] What you build     heading 4–9 | FeatureLedger 4–12: 2 columns of ruled rows at ≥1280, 1 column below
[04] Stack              heading 4–9 | StackPanel 4–6 (stack) | 7–9 (skills_used) — two ruled tables
[05] Feasibility        heading 4–9 | spec table 4–7: Difficulty / Duration / Fit band (real fields only)
[06] Build journey      heading 4–9 | RoadmapSpine 4–9 (66ch) — 1px forest rule at col 4, 6px square nodes
[07] Research           heading 4–9 | ResearchStation panel 4–12 (--r-panel, --shadow-sheet)
[08] Mentor             heading 4–9 | MentorStation panel 4–12 (pale-sage when locked; sheet when active)
```

| Region | Spec |
|---|---|
| `ProjectHeader` | One sheet (paper-stack edge). Rank numeral `--fs-numeral` tabular in margin; h1 `--fs-view` at 4–8; `<p>` one-line domain + duration line (**real fields only**: domain, difficulty, duration_weeks, fit band). |
| title block (9–12) | 1px `--rule` box, rows separated by 1px `--rule`; each row = metadata label (fs-meta 600 uppercase `--muted-forest`) + value (`--fs-support`/600 `--ink`). Rows: Difficulty · Duration · Fit · Status. `Save to workspace` = **the view's one primary button**, sits under the block (`full width of 9–12`). After success: primary becomes `Button secondary` + `Check` "Saved" (disabled-look but `aria-disabled`, not a fake disabled state) and Mentor Send becomes the primary. |
| §01 Brief | `summary` verbatim, 66ch. No heading for the summary itself. |
| §02 Why it fits | `why_fits` verbatim in content; evidence ledger right: `FitMeter` + `SignalChips`. This is the only section using the ledger zone besides §03 — the eye pairs claim with evidence. |
| §03 What you build | `FeatureLedger`: ruled rows, numeral in the margin of the row, `--fs-body`; 2 columns only ≥1280 (each ~3–4 rows). Empty array → "No feature list was returned for this sheet." (honest) |
| §04 Stack | `StackPanel`: two ruled tables with header plates "Stack" / "Skills used"; values as specimen labels; no invented technologies. Empty → honest line. |
| §05 Feasibility | spec table only from `difficulty`, `duration_weeks`, `fit.band`. No invented effort estimates. |
| §06 RoadmapSpine | 1px `--rule-strong` vertical line at the section's left content edge; each `roadmap[i]` = 6px square node + the string **verbatim** (never parse/invent week numbers); node square `--forest`, `padding-left 24px`, row gap 16. |
| §07 ResearchStation | panel with internal 2-col ledger ≥1280 (label 1–2 of the panel, prose right); states below. `--r-panel`, `--shadow-sheet`, padding 32. |
| §08 MentorStation | **locked**: `--pale-sage` panel, `Lock` 18, title "Mentor unlocks after saving", body explains the save step, primary/secondary per state; **active**: transcript ledger (speaker plate + text rows separated by hairlines, no chat bubbles), input row (`Field` + `Button` "Ask"). |

State machines (mandatory):

- `ResearchStation`: `idle` → explanation + `Button secondary` "Run research" (never auto-fires);
  `loading` → 3 skeleton prose lines + status "Researching…" (`aria-busy`); `dossier` → 6 numbered
  sub-sections in payload order (Summary, Market context, Existing solutions, The gap, Advanced features,
  Validation plan, Risks — render only non-empty); `error` → `Notice` error with server message + "Try again";
  fallback source → `FallbackNotice` above the dossier (warning tone, "Template mode").
- `MentorStation`: `locked` (not saved) → save CTA; `saving` → bar status; `save-error` → error `Notice`
  with the server's message verbatim (Supabase off ⇒ honest 500 explanation + "Retry save"), mentor stays
  locked; `saved` → transcript empty state ("Ask about scope, skills, stack, timeline, or what the
  examiner will probe."); `thinking` → user turn stays visible + `StatusPill` "Mentor is thinking"
  (`role="status"`); `chat-error` → error `Notice` under the input, input text preserved for retry.

Empty / loading / error (view): gated = `EmptyState` "No sheet selected" + secondary "Go to Ideas".
Missing idea id in hash → same empty state. Research/mentor errors are inline, never page-level.

Responsive: **1280** §03 two columns, evidence ledger 9–12 stays. **1024** title block 9–12 narrows to
200px (rows stack label above value); §03 single column; §02 evidence ledger moves **below** the prose as a
horizontal band (meter + chips). **768** header = title block below the title as a horizontal 3-row strip;
§01–§08 full width; roadmap spine keeps its line at the content's left edge. **390/360** title block rows
collapse to a 2-col grid (`label | value`); Save button full width; mentor transcript rows full width;
FeatureLedger numerals become inline prefixes (`01` at 11px before the text) instead of a margin column.

### 4.4 Documents — `#/documents`

Purpose: read and take away the five documents + the handoff. Mode: Read. Emphasis: **the reading surface**;
the second emphasis is the **forest AgentHandoff panel** — the product's most distinctive object and the
only place (besides the rail) where forest is a surface.

```
┌ ViewHeader: "04 / DOCUMENTS" | h1 "Project documents" (4–9) | 10–12 idea title plate + source pill ┐
│ ── 2px rule ──                                                                                    │
├────────────────┬───────────────────────────────────────┬──────────────────────────────────────────┤
│ DOCUMENTNAV    │  TOOLBAR (sticky, 56px, cols 4–9)     │  AGENTHANDOFF (forest panel, 10–12)      │
│ (1–3, sticky   │  [PRD.md]      Copy · MD · ZIP · Regen│  ── Handoff · assembled ──               │
│  top 24)       │  ───────────────────────────────────  │  assembled in-browser from your           │
│ 01 PRD.md      │  MARKDOWN VIEW  (measure 72ch)        │  generated documents                     │
│ 02 BRAIN.md    │  h1/h2/h3, lists, tables, code, quote  │  [Copy handoff] [Download]               │
│ 03 ARCHITECTURE│  ...                                  │  included in the ZIP as an extra file    │
│ 04 PLAN.md     │                                       │                                          │
│ 05 PLAN-DAY.md │                                       │                                          │
└────────────────┴───────────────────────────────────────┴──────────────────────────────────────────┘
```

| Region | Spec |
|---|---|
| `DocumentNav` | 1–3, sticky `top: 24px`, `align-self: start`, `max-height: calc(100dvh - 48px)`, `overflow: auto`. Rows 40px: numeral (fs-micro 600 tabular `--muted-forest`) + filename (`--fs-support`/500). Active = pale-sage fill + forest text + 600. Locked rows (before generation) = `Lock` 14 + reason tooltip. A 24px gap + 1px rule, then **`AgentHandoff` entry is NOT in this list** (it is not one of the five). |
| `DocumentToolbar` | 4–9, sticky `top: 0`, height 56, `background: var(--surface-bar)`, `backdrop-filter: none`, 1px bottom `--rule`, `--z-sticky`. Left: active filename (fs-support 600, forest) + source plate. Right: `IconButton`s with labels where space allows → at <1280 the labels collapse to tooltips but each button keeps `aria-label`; `Copy`, `Download MD`, `Download all (ZIP)` = **primary** action of the view, `Regenerate` = secondary (opens `Dialog` confirm: "Regenerating replaces the current five documents." with Cancel / Regenerate). |
| `MarkdownView` | 4–9, `--measure-read` 72ch, body `--fs-body`/1.68; h1 1.75rem/600, h2 1.35rem/600, h3 1.0625rem/600 (levels shift down because documents bring their own h1); lists `padding-left 1.25rem`, `li + li` gap 6; blockquote = 1px `--rule` top/bottom + `--muted-forest` (no left bar — banned); `hr` = 1px `--rule`; tables = hairline rows, pale-sage head, `--fs-body-sm`, wrapper `overflow-x: auto; tabindex=0; role="group" aria-label="Table, scrollable"`; fenced code = `--pale-sage` ground, 1px `--rule`, `--r-xs`, padding 16, `--font-code .8125rem`/1.6, `overflow-x:auto`; inline code = `--wash-hover` ground, 2px radius, `--font-code`. Never render raw HTML (brief's renderer contract). |
| `AgentHandoff` | 10–12, the **second and last forest surface** in the product: `--surface-emphasis`, `--r-panel`, padding 24, `--ink-on-emphasis`, sticky `top: 24px`. Contents: metadata plate "Handoff · assembled", title `--fs-panel`, explanation "Assembled in-browser from your generated documents" (must be literally visible), `Button on-emphasis` "Copy handoff" + "Download .md", footnote "Included in the ZIP as an extra file. Not one of the five core documents." |
| `DocSkeleton` | loading state of the preview: 8 ruled placeholder lines at 60–100% widths, one code block block, static `--pale-sage`, no shimmer. |

States: `empty` (no documents) = `EmptyState` in the workspace frame ("No documents yet" + reason + "Open
your project" secondary); `loading` = `DocSkeleton` + toolbar busy; `error` = error `Notice` filling the
preview pane with server message + "Try again" (nav stays usable); `success` = workspace. Per-document
copy/download confirms with a toast; ZIP download shows a status while building (ZIP is synchronous STORE —
if it takes >100ms show `aria-busy` on the button, never a blocking overlay).

Copy is a **secure-context** capability (audited risk R9): `navigator.clipboard` may be undefined on a LAN/HTTP
preview. The toolbar's Copy and the handoff Copy must therefore (1) try `navigator.clipboard.writeText`, (2)
fall back to a hidden-textarea + `execCommand("copy")`, (3) on total failure show an inline error `Notice`
("Copy isn't available in this browser — download the file instead") **and keep the Download button adjacent
and focusable**. Success is announced via the toast (`aria-live="polite"`); no silent no-op, no fake success.

Responsive:
- **≥1200**: 3-pane as drawn (nav 292 / preview 608–714 / handoff 292).
- **1024–1199**: 2-pane — nav 1–3 (204), preview 4–12; `AgentHandoff` moves under the preview as a
  full-width forest panel (still before the toolbar? no: below the markdown, full width, `--r-panel`).
- **768–1023**: **single column workspace.** `DocumentNav` becomes a **sticky horizontal tab strip**
  (`top: 0`, 48px tall, `--surface-bar`, 1px bottom rule, `overflow-x: auto`, scroll-snap, each item min 44px
  tall / padding 12px, numerals + filenames). Toolbar is **not sticky** (one sticky bar only) and renders as
  a wrapping action row directly under the strip: `Copy` / `MD` / `ZIP` / `Regenerate` with icon+label
  (`Button secondary sm`), primary ZIP on its own line if needed. Preview full width with `--pad-page`.
  `AgentHandoff` full-width forest panel after the preview content, before the end of the view.
- **390/360**: tab strip items show numeral + short name (PRD, BRAIN, ARCH, PLAN, DAY) with full names in
  `aria-label`; toolbar actions become a 2×2 grid of `Button secondary sm` (44px tall); reading body
  1rem/1.68; tables and code scroll horizontally inside their own wrapper (page never scrolls sideways);
  handoff panel full width, buttons full width.
- **Never** put the tab strip *under* the toolbar, never two sticky bars, never a sidebar drawer.

### 4.5 Guide — `#/guide`

Purpose: preserved explainer content, read for understanding. Mode: Read. Emphasis: **reading rhythm** —
one measure, generous leading, numbered sections, no cards.

```
┌ margin 1–3 (sticky Contents) │ essay 4–9 (66ch)                                    │ 10–12 empty ┐
│ 01 What SYNTH EOS does       │ h1 (--fs-view) + lead (--fs-lead)                    │             │
│ 02 What it can do            │ [01] rule + heading + prose                          │             │
│ 03 Who it is for             │ [02] rule + heading + 6-row capability ledger        │             │
│                              │ [03] rule + heading + prose                          │             │
└──────────────────────────────────────────────────────────────────────────────────┘
```

| Region | Spec |
|---|---|
| Contents (margin 1–3) | sticky `top: 24px`; metadata plate "Contents"; three links (numeral + short title) with `aria-current="true"` on the section in view (or leave static if scroll-spy is not implemented — static is honest and acceptable; if implemented, no animation). |
| Essay (4–9) | h1 + one lead line; three sections per §2.2 anatomy; body 66ch `--fs-body`/1.6; the capability list is a **ledger**: numbered rows, numeral in the row's left margin (fs-micro), 1px hairline between rows — not a card grid. |
| Content correction (required) | The preserved copy line advertising "your own Gemini key, or the built-in provider" is obsolete (brief §4: provider policy NVIDIA only, remove key UI). Replace with a truthful sentence naming the single managed provider — one line, same row. Do not add claims about pricing, models, or training data that the product cannot show; the current "anonymous training dataset" line is only permitted if the server actually does it — if unsure, omit the line rather than claim it. |

States: static content only; no loading/error. 10–12 stays empty (asymmetry): nothing may be placed there.

Responsive: **1280/1024** same (contents 1–3, essay 4–9). **768** contents hidden (no room); essay full
width, measure capped 72ch. **390/360** single column, body 1rem/1.65, no contents; capability ledger rows
full width with numerals inline.

### 4.6 Settings — `#/settings`

Purpose: show what the system *actually is* — one provider, an honest session model, live workspace
status. Mode: Operate. Emphasis: **the system ledger** (truth about the environment), not settings theatre.

```
┌ ViewHeader: "06 / SETTINGS" | h1 "Settings" (4–9) ┐
│ [01] Provider            margin 1–3 | rows 4–8      | system ledger 9–12 (sticky) │
│      Provider value · key requirement · policy note  | Status rows with pills     │
│ [02] Session             session id + copy + clear   | OpenAI: /api/health live    │
│ [03] Workspace status    LLM configured · storage    |  (loading/error honest)    │
│ [04] About               name, build, link to Guide  |                             │
└─────────────────────────────────────────────────────┴─────────────────────────────┘
```

| Region | Spec |
|---|---|
| §01 Provider | spec table rows: **Provider** `NVIDIA (managed)`; **API key** `Not required — no key is entered or stored in this app`; **Policy** `One managed provider`; then an info `Notice` explaining the workspace uses the managed provider and the interface exposes nothing else. Read-only: no controls. |
| §02 Session | Session id (real `getSessionId()`, `--font-code` for the value only — code token, not a mono costume), `Copy` IconButton with toast; `Clear session` = `Button danger secondary` opening `Dialog` ("Clears this browser session's id and any unsaved generation. Saved workspace ideas are not deleted.") — confirm clears `sessionStorage` + in-memory state and routes to Atelier. |
| §03 Workspace status | live `GET /api/health`: rows `Service` (name + version from payload), `LLM` (`llm_configured` → success/warning pill), `Workspace storage` (`db_configured` → success/warning pill), `Checked` (payload `time`, formatted as received). Loading = 3 skeleton rows; error = warning `Notice` "Status unavailable" + "Retry". **Never fabricate a green state**; when `db_configured:false` show warning tone + explanation "Saving needs workspace storage configured on the server." |
| §04 About | app name, `demo build · no auth, no tracking` (truthful, already shipped), link to Guide, and the design-system note "Atelier Herbarium" (optional, small). |
| system ledger (9–12) | 1px `--rule` box panel (paper-stack edge on this view), 4 rows label/value, `StatusPill`s; sticky `top: 24px`. It repeats §03 in compact form only if §03 keeps the detailed table — **no duplication**: the ledger shows `LLM`, `Storage`, `Session`; §03 owns the detailed rows. |

Responsive: **1280** same. **1024** ledger 9–12 narrows (labels wrap; pills shrink to dot+label). **768**
ledger becomes a horizontal 3-cell strip under the header; sections full width. **390/360** single column;
session id wraps with `overflow-wrap: anywhere`; Clear session full width (danger), confirm dialog full
bleed with 16px inset.

---

## 5. Navigation

### 5.1 `NavRail` (≥1024, fixed, 84px)

```
┌──────┐
│ mark │  28px brand mark, centered, padding-block 20px (brand mark SVG only — the one non-Lucide icon)
│ ──── │  1px rgba(245,243,237,.18) divider
│ ⌂   │  icon 20, label 11px/500 below, gap 4    ← Atelier    (active: warm-white + 2px inner-edge mark)
│ ≡   │                                        Ideas       (locked until first generation)
│ ◫   │                                        Project     (locked until sheet selected)
│ ▤   │                                        Documents   (locked until documents exist)
│ ▭   │                                        Guide
│ ⚙   │                                        Settings
└──────┘
```

- Item box: 84×68px, `border-radius: 0`, transparent bg; hover `--deep-forest`; active
  `background: var(--wash-on-emphasis)` + icon/label `--warm-white` + a 2px×28px `--warm-white` mark on the
  **rail's inner edge** (right), square ends; focus `outline: 2px solid var(--ring-on-emphasis);
  outline-offset: -2px`.
- `<nav aria-label="Views">` containing six items; active item `aria-current="page"`; locked item
  `aria-disabled="true"` + `aria-describedby` reason, still visible, 55% ink.
- The rail is the only chrome that may use `--surface-emphasis` besides the handoff panel.
- Divider: 1px `rgba(245,243,237,.18)` between brand and items; no other rails/lines.

### 5.2 `MobileNav` (<1024, fixed bottom)

- Height `64px + env(safe-area-inset-bottom)`; bg `--forest`; six equal columns; `z-index: var(--z-nav)`.
- Item: icon 20 + label `--fs-micro` (11px)/500, gap 2px, `min-height 56px`, tap target ≥44px.
- **Labels** (must fit 60px at 360px): Atelier · Ideas · Project · Docs · Guide · Settings.
  Accessible names (`aria-label`/hidden text) stay full: "Documents", "Project".
- Active: `--warm-white` icon/label + a 2px `--warm-white` mark across the **top edge** of the item
  (60% of item width, centered, square); `aria-current="page"`.
- Locked: 55% ink, no mark, tooltip on long-press/focus; `aria-disabled="true"` + reason.
- Main content bottom padding: `calc(64px + 24px + env(safe-area-inset-bottom))` — **nothing may be
  hidden behind the bar**. Toasts sit at `bottom: calc(64px + 16px + safe-area)`; the sticky GenerateBar sits
  at `bottom: calc(64px + 12px + safe-area)` above it.
- `BrandMark` is not repeated in the bottom nav (space).

### 5.3 Skip link

First focusable element: `Skip to content` — visually hidden until focused, then a warm-white plate at
`top: 12px; left: 12px`, `z-index: var(--z-skip)`, 2px forest ring.

---

## 6. Responsive matrix (what changes at each mandated width)

| | **1440** | **1280** | **1024** | **768** | **390** | **360** |
|---|---|---|---|---|---|---|
| Rail | 84 fixed | 84 fixed | 84 fixed | bottom nav | bottom nav | bottom nav |
| Grid | 12 cols/24 | 12/24 | 12/20 | 8/16 | 4/12 | 4/12 |
| Pad page | 48 | 48 | 32 | 32 | 20 | 16 |
| Content max | 1240 | 1100 | 876 | 704 | 350 | 328 |
| Atelier hero | h1 1–8 + ledger 9–12 | same | h1 1–7 + ledger 8–12 | stacked, ledger as strip | single col | single col |
| Atelier palette | margin chosen + label 4–5 + chips 6–12 | same | label 4 + chips 5–12 | chosen strip above; label row above chips | stacked | stacked |
| Ideas sheet | 3 zones 3/6/3 | 3 zones | 3 zones (ledger 220) | 2 zones + metadata strip | single col, rank inline | single col |
| Project §03 | 2 columns | 2 columns | 1 column | 1 column | 1 column | 1 column |
| Project evidence ledger | 9–12 beside prose | same | below prose | below prose | stacked | stacked |
| Documents | 3-pane | 3-pane | 2-pane (>1200 3-pane) | 1-pane + sticky tab strip | 1-pane + strip | 1-pane + strip |
| Guide contents | sticky 1–3 | sticky 1–3 | sticky 1–3 | hidden | hidden | hidden |
| Settings ledger | 9–12 sticky | 9–12 sticky | 9–12 narrow | horizontal strip | stacked | stacked |
| Type scale | full clamps | full | full | section clamp mid | hero 2.9rem, body 1rem | same |
| Touch targets | 32/40 | 32/40 | 32/40 | ≥44 | ≥44 | ≥44 |

**Hard rules for every width:** no horizontal page scroll (only inside code/table wrappers); no text
overlap; no clipped focus rings; no fixed element covering content; measure never exceeds 72ch; hero copy
fits ≤3 lines at 360px; long API strings (`title`, `summary`, `stack` items, filenames) wrap with
`overflow-wrap: anywhere` and never force a scrollbar.

---

## 7. Long / edge content rules (API payload reality)

| Case | Behaviour |
|---|---|
| Idea title > 80 chars | Ideas sheet: clamp to 3 lines (`-webkit-line-clamp: 3`) with full title in `aria-label`/`title`; Project: full title, no clamp. |
| `summary` long | Wrap; body measure capped; no clamp on Project/Research; Ideas clamps to 6 lines + "Open sheet to read the rest" (real affordance, not a fake link). |
| Empty `features` / `roadmap` / `stack` / `skills_used` | Render the section heading + honest one-liner ("No roadmap was returned for this sheet."); never hide a numbered section silently (breaks numbering). |
| 20+ technologies selected | SkillSummary scrolls within `max-height: 40vh` in the margin; chosen strip on mobile wraps and caps at 3 rows + "N more". Chips never overflow. |
| 3 ideas where one has `fit` undefined | `FitMeter` omitted; "Fit explanation unavailable for this sheet" line — no fake ticks. |
| Fallback source | `FallbackNotice` at the top of Ideas and above the Research dossier; the app never presents fallback text as LLM output (`source` drives a visible plate). |
| Mentor unavailable (Supabase off) | MentorStation locked + honest save error, never a fake chat. |
| Document content with very long lines / tables | `pre` and table wrappers scroll horizontally; the page does not. |
| Missing/unknown hash | Route to Atelier. |
| Reload / direct deep link | In-memory workspace resets: `#/ideas` `#/project` `#/documents` render their gated empty compositions; no error, no blank screen, no redirect loop. |
| Duplicate values in payload arrays | Rendering keys are `index + value` composites (`key={`${i}-${v}`}`) or index for display-only lists — duplicate API strings must never produce React key warnings (console stays clean). |
| Returned idea count ≠ 3 | Render the real count, honest `Notice`, real count in the header plate (§1). |
| Reduced motion | All layout identical; no entrance offsets; sticky behaviour unchanged. |

---

## 8. Sticky & z-index map (exact)

| Element | Position | Offset | z-index |
|---|---|---|---|
| Skip link | fixed | 12/12 | `--z-skip` (100) |
| `NavRail` | fixed | left 0, full height | `--z-rail` (30) |
| `MobileNav` | fixed | bottom 0 | `--z-nav` (40) |
| `GenerateBar` (Atelier) | sticky | `bottom: 24px` desktop; `calc(64px + 12px + safe)` mobile | `--z-sticky` (20) |
| `DocumentToolbar` | sticky | `top: 0` | `--z-sticky` (20) |
| Document tab strip (≤1023) | sticky | `top: 0` | `--z-sticky` (20) |
| `SkillSummary`, `DocumentNav`, Contents, system ledger | sticky | `top: 24px` | `--z-base` (in-flow, no stacking needed) |
| Dialog scrim / dialog | fixed | — | `--z-scrim` (60) / `--z-dialog` (70) |
| Toast | fixed | desktop right 24 / bottom 24; mobile `bottom: calc(64px + 16px + safe)` | `--z-toast` (80) |

Only one sticky element may occupy the top edge at a time per view (Documents: toolbar on desktop, tab strip
below 1024 — never both). `position: sticky` containers must not have `overflow: hidden` on an ancestor.

---

## 9. Focus & keyboard order per view

DOM order = **task order**, not visual column order. The margin column may appear visually left while its
interactive items (e.g. SkillSummary remove buttons, Documents nav) come **after** the content they derive
from in DOM — tab order is never left↔right ping-pong.

| View | Tab path |
|---|---|
| All | skip link → rail/nav (6 items) → `h1` (`tabIndex={-1}`, focused on route change) → content |
| Atelier | ModeSwitch → interests field → interest chips' remove buttons → palette categories/chips (roving within category) → chosen-summary removes/clear → difficulty segmented (roving) → weeks → Generate |
| Ideas | title link 01 → Open 01 → title 02 → Open 02 → … (no interleaved dead ends) |
| Project | Save → research Run → research sections (no focusables) → mentor input → Ask |
| Documents | tab strip / nav items → Copy → Download → ZIP → Regenerate → handoff Copy → handoff Download |
| Guide | contents links → prose links |
| Settings | Copy session → Clear session (dialog: Cancel ↔ Clear with trap) → status Retry (only on error) |

`aria-live` policy: generation status → `role="status"` on the GenerateBar line; research/mentor progress →
`role="status"` in their panels; errors → `role="alert"` once; copy/download confirmations → toast
`aria-live="polite"`.

---

## 10. Implementation order (for the Engineer)

1. Shell: `AppShell`, `NavRail`, `MobileNav`, `BrandMark`, hash routing hook, gating model, skip link.
2. `.if-grid`, `.if-section`, `.if-rule`, `.if-tab`, `.if-margin`, paper-stack utility, type roles, focus
   ring, selection/caret/scrollbar theming.
3. Shared: `Button`, `IconButton`, `Field` family, `Notice`, `StatusPill`, `Tooltip`, `Dialog`, `Toast`.
4. Atelier: hero, `ModeSwitch`, `InterestComposer`, `TechPalette`/`TechChip`, `SkillSummary`,
   `PreferenceControls`, `GenerateBar` + validation/loading/error.
5. Ideas: `IdeaBoard`, `IdeaSheet`, `FitMeter`, `SignalChips`, `FallbackNotice`, `EmptyState`,
   `SkeletonCard`.
6. Project: title block, narrative sections, `FeatureLedger`, `StackPanel`, `RoadmapSpine`,
   `ResearchStation`, `MentorStation` (+ save states).
7. Documents: `DocumentWorkspace`, `DocumentNav`, `DocumentToolbar`, `MarkdownView` (`src/lib/markdown.ts`),
   `AgentHandoff`, `DocSkeleton`, ZIP + copy.
8. Guide + Settings (incl. `/api/health` status).
9. Responsive passes at 1440 → 360 in that order, then reduced-motion and keyboard-only pass.

---

## 11. Layout acceptance checklist (QA + Design review use this)

- [ ] All six views match their region maps: margin = cols 1–3 (292/257/204px), content from col 4,
      ledger 10–12 used only where specified.
- [ ] Section numbering uses the filing tab on the rule; no kicker/eyebrow above any heading; numerals
      are tabular and aligned in the margin column across sections.
- [ ] At most one paper-stack edge per view (Ideas has none); at most one forest emphasis surface per view
      beyond the rail — Documents' `AgentHandoff` is the product's only non-rail forest surface.
- [ ] No card grids, no nested cards, no dashed empty states, no left-border strips, no pills except dots.
- [ ] Every control defines default/hover/active/focus-visible/disabled/loading (+selected/invalid) and the
      focus ring is visible and unclipped at all six widths.
- [ ] Rail at 1024+ (84px, offset, no overlap); bottom nav below 1024 with content padding, safe-area and
      six labels that fit at 360px.
- [ ] Documents: 3-pane ≥1200, 2-pane 1024–1199, single column + sticky tab strip <1024; one sticky bar max;
      handoff panel forest and labelled "assembled in-browser"; ZIP includes it as an extra file.
- [ ] No horizontal page scroll at 1440/1280/1024/768/390/360; long titles/filenames/tables/code scroll only
      inside their wrappers; hero copy ≤3 lines at 360.
- [ ] Sticky GenerateBar does not cover the last field or the last section; toasts sit above the bottom nav.
- [ ] Empty/loading/error states exist and are composed per §4 (not raw text dumps); fallback and gated
      states are visible and honest; nothing fabricated.
- [ ] `prefers-reduced-motion`: identical layout, no entrance offsets, no smooth scroll.

---

## 12. Reconciliation with `01-AUDIT.md` (landed after the first draft)

`01-AUDIT.md` confirms the direction and adds four constraints that are now folded into this spec; nothing in
the composition changed because of it.

| Audit item | Where this spec answers it |
|---|---|
| **R4** — `returned_count` may be < 3 even when `count:3` is requested | §1 "Honest counts", §4.2 loading/notice rules, §7 count row: render the real count, never fabricate a sheet, honest info notice + regenerate. |
| **R8** — state loss on reload; in-memory workspace | §1 "State policy": reload = fresh Atelier, every view hash-reachable with an honest empty/gated composition, no persistence promised. |
| **R6** — duplicate React keys from untrusted string arrays | §7 "Duplicate values in payload arrays": index+value composite keys; console must stay clean. |
| **R9** — clipboard unavailable outside secure contexts | §4.4 copy fallback chain + inline error + adjacent Download; no silent failure. |
| **R7** — hash/deep-link edge cases | §1 gating + routing (in-place gated state, no redirect loop), §9 focus on route change. |
| **R15** — text overflow with real model output | §7 long/edge content table; `minmax(0,1fr)` mandatory; `overflow-wrap: anywhere`. |
| **M1/M3** — identical cards, "top pick" emphasis | §4.2: ruled ledger sheets with equal hierarchy, no featured/top-pick styling at all. |
| **M4** — arbitrary spacing / inline styles | §2.1 exact scale; no inline layout styles; spacing tokens only (`02` §6). |
| **M5** — Unicode glyph icons + hand-inlined SVGs | `02` §7: lucide only, one stroke, no glyphs (names verified against the installed `lucide-react@1.84.0` bundle). |
| **M7** — cramped document/download UX | §4.4 three-pane workspace, 72ch reading measure, one sticky bar, ZIP as the single bulk action. |
| **M8** — accessibility as an afterthought | §9 keyboard/focus order, `02` §11 floor, §11 checklist items. |

Two audit findings were already anticipated and are unchanged: the provider UI is removed by the brief (no
view in this spec exposes a key or model), and the failure modes (fallback, DB-off, mentor errors) are first-
class compositions rather than afterthoughts.
