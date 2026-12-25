# 02 — Design System: BOTANICAL INTELLIGENCE · THE DIGITAL PROJECT ATELIER

**Owner:** Agent 2 (Design Director) · **Status:** authoritative for tokens, type, motion hand-off, component
variants and forbidden patterns · **Consumers:** Engineer (03), Motion Engineer (04), QA (05).
**Inputs read:** `docs/redesign/00-BRIEF.md` (authoritative), `src/index.css`, `src/App.tsx`,
`src/components/**`, `src/lib/types.ts`, `src/lib/pools.ts`, `index.html`; impeccable
`reference/craft-floor.md` + `reference/new-work-world.md` (markdown only — **no launcher binary was run**,
per council security rule; the skill's `impeccable context` setup step was skipped and project context was
read directly). `docs/redesign/01-AUDIT.md` was absent at first draft and landed afterwards; it was
reconciled into `03-LAYOUT-SPEC.md` §12 — it corroborates this direction (identical-card repetition,
"top pick" emphasis, Unicode-glyph icons, arbitrary spacing and accessibility-afterthought are the measured
baseline defects) and it changed **no token** here. Audit risks that touch design are already covered:
honest counts (R4), in-memory/reload states (R8), duplicate keys (R6), clipboard fallback (R9), and overflow
with real model output (R15).

---

## 1. Aesthetic direction

**Name: ATELIER HERBARIUM — a botanical project atelier rendered as a specimen ledger.**

The product is an atelier: you bring raw material (interests, technology you already own), and the atelier
returns three mounted sheets and a document set. So the interface is not a dashboard of cards — it is the
atelier's **project ledger**: stone-coloured desk, warm-white sheets laid on it, each sheet ruled and filed
under a numbered tab, a narrow forest-green spine at the left as the atelier's fabric binding, and typography
doing the work that decoration usually does.

**Tone blend (max two, per skill rule):** *Editorial / magazine* (dominant — measure, rules, numbered
sections, asymmetric margins, display type) **+** *Industrial / utilitarian* (secondary — instrumentation,
tabular figures, measurement scales, title-block metadata, no ornament). Not luxury, not brutalist, not
playful. The calm of a well-run archive, not the excitement of a launch page.

**Skill mode per surface** (impeccable "Modes"): `Operate` for Atelier, Ideas, Project, Settings;
`Read` for Documents and Guide. Expression is therefore carried by *precision* — grid, rules, numerals,
sheets — not by effects. A bold gesture that costs scanability is out of scope here.

### Why this direction is not the category default

The category (AI project-idea generators, capstone advisors) ships one thing every time: a centred,
symmetric hero followed by three equal feature cards and a grid of idea cards, in purple/blue, with
rounded-xl everything and a pill-chip soup. SYNTH EOS must look like a working atelier and read like a
filed ledger: asymmetric margin column, hairline rules with filing tabs, layered paper sheets, square
specimen labels. These are *structural* decisions (they change how every view is composed), not a skin.

### Source material (what grounds the form)

| # | Source | What it contributes | What is **not** borrowed |
|---|---|---|---|
| 1 | Herbarium mounting sheet | sheet ground, label plate, specimen label typography | pressed-plant illustration / any botanical SVG art |
| 2 | Architectural drawing sheet | title block (ProjectHeader), dimension rules, numbered sections | blueprint grid, monospace costume, axis markers |
| 3 | Museum wall label | one dominant name, metadata plate underneath, generous white | small-caps label letterpress effects |
| 4 | Engineering project ledger / spec book | ledger rows separated by rules, tabular numerals, revision metadata | ruled notebook paper texture, red margin line |
| 5 | Swiss editorial double-page | 12-col asymmetry, hanging numerals in the margin, one measure | Helvetica, justified columns |
| 6 | Archive box label system | tab plates, status stamps, restrained semantic ink | stamp textures, grunge, paper grain |

At least three material families (print/botanical/drafting/typographic/archival) — the derivation did not stop
at the brief's own metaphor. The brief **pins the visual world whole** ("BOTANICAL INTELLIGENCE — THE DIGITAL
PROJECT ATELIER", exact palette, DM Sans only), so this document records a pinned direction rather than
running the skill's `concept-seed` roll (the launcher is prohibited in this council; the pinned-direction
exception applies because both the world and the first-surface experience are named in words that can be
quoted from `00-BRIEF.md` §1, §4, §5).

---

## 2. DFII score (frontend-design skill, dimensions 1–5)

```
DFII = (Impact + Fit + Feasibility + Performance) − Consistency Risk
```

| Dimension | Score | Justification |
|---|---|---|
| **Aesthetic impact** | **5** | The ledger/tab/sheet grammar is structural and repeats across all six views; remove the logo and the numbered filing tabs on hairlines + 6px paper-stack edge + forest spine + square labels still identify the product. Zero effects, all composition — the highest-contrast possible response to a purple-card category. |
| **Context fit** | **5** | Audience: final-year CS/IT students who need a *defensible* project and a guide/examiner who needs to *see the reasoning*. A filed ledger with numbered sections, honest fallback stamps and visible fit reasoning matches "defensible" better than any expressive aesthetic would. Operate-mode restraint is the correct ambition level. |
| **Implementation feasibility** | **4** | Pure CSS Grid + custom properties, no dependencies beyond `react`/`react-dom`/`lucide-react`; no images, no WebGL, no CSS framework. Cost lives in the two author-heavy pieces the brief already mandates: the safe Markdown renderer and the dependency-free ZIP — both are logic, not design risk. −1 because the 12→8→4 column system plus per-view regions must be written by hand and gets expensive if the engineer improvises instead of following `03-LAYOUT-SPEC.md`. |
| **Performance safety** | **4** | One variable font family, no images, no blur/backdrop filters, no scroll listeners, transforms+opacity only. −1 for long Markdown documents inside a scrollable preview pane (paint cost) — mitigated with `content-visibility: auto` in the preview and no per-line animation. |
| **Consistency risk** | **3** | Six views, four of them Operate-mode and three of them gated states, plus a rail→bottom-nav transform: drift is the real failure mode. Mitigated by a closed token set (no ad-hoc hex), one shared `LedgerSection`, one Button, and the explicit forbidden list in §9 that QA can grep. |
| **DFII** | **15 / 15** | Band 12–15 = **Excellent — execute fully**. |

The one dimension that could fall: *consistency risk* → a 2 if the engineer invents section wrappers per view
or a second accent colour. The one that could fall silently: *performance* if the Markdown renderer animates
line-by-line or the Documents preview re-renders on every keystroke.

---

## 3. Differentiation anchor

> **"If this were screenshotted with the logo removed, how would someone recognise it?"**
>
> **THE LEDGER MARGIN.** Every view is a sheet in a project ledger: a forest-green spine at the left; each
> sheet begins with a 1px stone hairline carrying a small forest filing-tab plate with a tabular numeral
> (`01`, `02`…); headings and body start at column 4, so a structured one-third left margin runs down every
> page holding numbers, marginalia and actions; warm-white sheets sit on a stone desk with a 6px offset
> paper-stack edge and a warm, low shadow; all labels are square-cornered specimen plates, never pills.

**"This avoids generic UI by doing X instead of Y":**

| Instead of | This system does |
|---|---|
| eyebrow/kicker text above headings | a numeral **filing tab** physically attached to the hairline above the section, in the margin column |
| three identical idea cards | three ruled ledger **sheets** with asymmetric rank-rail / narrative / margin-ledger columns |
| 999px pill-chip soup | 2px-radius square specimen labels; pills reserved for status dots only |
| symmetric centred SaaS hero | hero text block at cols 1–8 with a live **Session Ledger** spec-sheet at cols 9–12 |
| purple/blue gradients, glass, neon | one green monochrome on cream paper, flat surfaces, warm offset shadows |
| gradient progress bar | a **ruled measurement meter** (12 ticks on a baseline) with the payload's band word beside it |
| Inter/system type everywhere | DM Sans at display scale with tight tracking, structural scale contrast |
| grids of cards on every page | each view has its own composition: form bench, ledger of sheets, title-block + spine, three-pane workspace, measured essay, system ledger |

---

## 4. Colour tokens (`src/index.css` `:root`, light only)

Base hues are **exactly** the brief's (§5). The only additions are documented derivations: alpha washes,
a control-boundary stroke, and text-safe `-ink` variants of the semantic hues. **No new hue may enter the
palette.** No dark theme exists (the app is a daylight atelier; the forest rail is the only dark context).

```css
:root {
  /* ═══ GROUND & SURFACE — layered paper: stone desk → warm-white sheet → pale-sage selection ═══ */
  --stone: #D7D2C8;            /* app background (desk) */
  --warm-white: #F5F3ED;       /* sheets, panels, fields, sticky bars */
  --pale-sage: #E5E9DF;        /* selected surfaces, tint blocks, table heads, code ground */
  --soft-sage: #A9B9A0;        /* decorative strokes on forest, disabled ink ON forest */
  --surface-app: var(--stone);
  --surface-sheet: var(--warm-white);
  --surface-selected: var(--pale-sage);
  --surface-emphasis: var(--forest);
  --surface-emphasis-hover: var(--deep-forest);
  --surface-bar: rgba(245, 243, 237, 0.97);   /* sticky toolbar / generate bar only */
  --wash-hover: rgba(31, 61, 40, 0.06);
  --wash-active: rgba(31, 61, 40, 0.10);
  --wash-on-emphasis: rgba(245, 243, 237, 0.10);
  --wash-on-emphasis-hover: rgba(245, 243, 237, 0.16);

  /* ═══ INK ═══ */
  --forest: #1F3D28;           /* rail, primary, emphasis, rules-strong, focus ring */
  --deep-forest: #14291B;      /* hover/pressed on forest, rail hover */
  --muted-forest: #35543C;     /* secondary ink on paper; ghost-button ink */
  --ink: #20251F;              /* body text on warm-white / pale-sage */
  --muted-ink: #687064;        /* supporting text — ONLY on warm-white / pale-sage */
  --ink-strong-on-stone: var(--forest);   /* body/support text placed directly on stone */
  --ink-on-emphasis: var(--warm-white);
  --ink-muted-on-emphasis: var(--soft-sage);

  /* ═══ RULES, BORDERS ═══ */
  --border-stone: #C5C0B5;     /* 1px dividers and sheet hairlines — decorative only */
  --rule: var(--border-stone);
  --rule-strong: rgba(31, 61, 40, 0.32);  /* 2px emphasis rule under a view header */
  --border-control: #6F7F71;   /* interactive control boundary (3.8:1 on warm-white) */
  --border-emphasis: var(--forest);

  /* ═══ SEMANTIC (restrained; base hue = brief, -ink = accessible text, -tint = background) ═══ */
  --success: #3F6B4A;  --success-ink: #2D4D35;  --success-tint: #DCE0D6;
  --warning: #A5762B;  --warning-ink: #77551F;  --warning-tint: #EAE2D2;
  --error:   #9E4A38;  --error-ink:   #723528;  --error-tint:   #E9DBD4;
  --info:    #46607A;  --info-ink:    #324558;  --info-tint:    var(--pale-sage);

  /* ═══ FOCUS ═══ */
  --ring-width: 2px;
  --ring-offset: 2px;
  --ring: var(--forest);
  --ring-on-emphasis: var(--warm-white);
}
```

### Measured contrast (computed, not estimated)

| Pair | Ratio | Verdict |
|---|---|---|
| `--ink` on `--warm-white` | **14.06** | body ✓ |
| `--muted-ink` on `--warm-white` | **4.63** | supporting body ✓ |
| `--forest` on `--warm-white` | **10.78** | headings/links ✓ |
| `--muted-forest` on `--warm-white` | **7.62** | ✓ |
| `--forest` on `--stone` | **7.94** | ✓ |
| `--muted-forest` on `--stone` | **5.61** | supporting text on the desk ✓ |
| `--muted-ink` on `--stone` | **3.41** | ✗ body — **never place `--muted-ink` on stone** |
| `--warm-white` on `--forest` | **10.78** | rail/nav/primary ✓ |
| `--soft-sage` on `--forest` / `--deep-forest` | **5.77 / 7.44** | inactive nav label, muted-on-emphasis ✓ |
| `--pale-sage` on `--forest` | **9.71** | ✓ |
| `--forest` on `--pale-sage` | **9.71** | selected surfaces ✓ |
| `--border-control` on `--warm-white` / `--pale-sage` | **3.82 / 3.44** | UI boundary ≥3:1 ✓ |
| `--border-control` on `--stone` | **2.82** | ✗ — **controls never sit directly on stone** |
| `--border-stone` on `--stone` / `--warm-white` | **1.20 / 1.63** | decorative divider only, never a control boundary |
| `--success-ink` / `--warning-ink` / `--error-ink` / `--info-ink` on their tints | **7.05 / 5.25 / 6.89 / 7.32** | ✓ notice text |
| `--warning` base on `--warning-tint` | **3.12** | ✗ for text — warning **text** must use `--warning-ink`; base hue is for icons/borders |

### Colour usage rules (non-negotiable)

1. **One accent: forest.** There is no secondary brand colour. Semantic hues appear only inside notices,
   meter/fit encodings, invalid fields and destructive actions — never as page decoration.
2. **Surfaces are three, never four:** stone desk → warm-white sheet → forest emphasis. Pale-sage is a
   *selection/tint* state, not a construction layer.
3. Text on stone uses `--ink` or `--forest`/`--muted-forest`; `--muted-ink` only on warm-white/pale-sage.
4. Control boundaries use `--border-control`; `--border-stone` never outlines an input, chip or button.
5. Tints (`-tint`) are backgrounds only; on a tint, the text is `-ink`, the icon is the base hue.
6. Any colour pair shipped **not listed above** must be measured; assumed contrast is a defect.
7. Forbidden: purple, blue links, neon, gradients (except the single `--surface-bar` alpha), coloured glows,
   two-colour icons, colour as the sole carrier of state.

---

## 5. Typography — DM Sans only

`index.html` loads **DM Sans 400/500/600/700** (Google Fonts) and removes Inter. No second family, no serif
display, no system-sans display voice, no monospace in UI chrome. Monospace exists **only** inside rendered
Markdown code (`--font-code`) — never for labels, metadata, kickers or "technical" costume.

```css
:root {
  --font-sans: "DM Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-code: ui-monospace, SFMono-Regular, "Cascadia Mono", Menlo, Consolas, monospace;

  --w-reg: 400;  --w-med: 500;  --w-semi: 600;  --w-bold: 700;

  /* display */
  --fs-hero:    clamp(2.9rem, 6vw, 4.5rem);        /* exactly the brief's hero clamp */
  --fs-view:    clamp(2.15rem, 3.6vw, 3.25rem);    /* sub-view h1 */
  --fs-section: clamp(1.7rem, 3vw, 2.5rem);        /* h2, brief's section clamp */
  --fs-panel:   clamp(1.35rem, 1.9vw, 1.75rem);    /* panel/idea-sheet title */
  --fs-sheet:   clamp(1.25rem, 1.6vw, 1.5rem);     /* idea title, 1.25–1.6rem */
  --fs-numeral: clamp(1.5rem, 2.2vw, 2rem);        /* rank filing numeral, tabular */
  --fs-lead:    clamp(1.0625rem, 0.95rem + 0.35vw, 1.1875rem);

  /* text */
  --fs-body:     1rem;        /* 16px — forms, prose, markdown body (also prevents iOS zoom) */
  --fs-body-sm:  .9375rem;    /* 15px — dense sheets, markdown tables */
  --fs-support:  .875rem;     /* 14px — hints, notice text, secondary rows */
  --fs-chip:     .8125rem;    /* 13px — specimen labels / chips */
  --fs-meta:     .75rem;      /* 12px — metadata plates, uppercase-tracked */
  --fs-micro:    .6875rem;    /* 11px — filing tab numerals, tabular counts. Nothing smaller. */

  /* line-heights */
  --lh-hero: 1.02;  --lh-view: 1.06;  --lh-section: 1.1;  --lh-panel: 1.18;
  --lh-title: 1.28; --lh-ui: 1.45;    --lh-body: 1.6;     --lh-read: 1.68;

  /* tracking */
  --tr-hero: -0.035em;  --tr-heading: -0.024em;  --tr-tight: -0.012em;
  --tr-body: 0;         --tr-meta: 0.12em;       --tr-micro: 0.14em; /* hard ceiling 0.16em */

  /* measures */
  --measure-lead: 56ch;   --measure-prose: 66ch;   --measure-read: 72ch;
  --measure-label: 26ch;  --measure-ui: 46ch;
}
```

### Type roles — the only permitted styles

| Role | Size / weight / tracking / line-height | Colour | Notes |
|---|---|---|---|
| Hero (only `#/atelier`) | `--fs-hero` · 500 · `-0.035em` · 1.02 · `text-wrap: balance` | `--forest` | 2–4 lines max, max 16 words. **No kicker above it.** |
| View h1 (Ideas/Project/Documents/Guide/Settings) | `--fs-view` · 500 · `-0.024em` · 1.06 | `--forest` | One `<h1>` per view. |
| Section h2 | `--fs-section` · 500 · `-0.024em` · 1.1 | `--ink` | Never uppercase. Paired with the filing tab, not with an eyebrow. |
| Panel/sheet title h3 | `--fs-panel` · 600 · `-0.024em` · 1.18 | `--ink` | Idea sheets, document panels. |
| Idea title | `--fs-sheet` · 600 · `-0.012em` · 1.28 | `--ink` | `overflow-wrap: anywhere`. |
| Lead paragraph | `--fs-lead` · 400 · 0 · 1.55 · `--measure-lead` | `--muted-forest` | One per view, under h1. |
| Body / prose | `--fs-body` · 400 · 0 · `--lh-body` · `--measure-prose` (66ch) | `--ink` | UI labels use `--lh-ui`. |
| Document reading body | `--fs-body` · 400 · 0 · `--lh-read` · `--measure-read` (72ch) | `--ink` | Documents/Guide reading measure. |
| Supporting | `--fs-support` · 400 · 0 · 1.5 | `--muted-ink` | Hints, descriptions, notice text. |
| Label (field/control) | `--fs-support` · 500 · 0 · 1.3 · `--measure-label` | `--forest` | **Sentence case.** Never uppercase, never mono. |
| Metadata plate | `--fs-meta` · 600 · `0.12em` · 1.3 · uppercase | `--muted-forest` or `--ink-on-emphasis` | Max 4 words. Sparing use only. |
| Filing numeral | `--fs-micro`/`--fs-meta` · 600 · `0.14em` (tab) / `--fs-numeral` (rank) · `font-variant-numeric: tabular-nums` | plate ink | Ranks and tabs. |
| Inline code | `--fs-support` · 400 · `--font-code` | `--ink` on `--wash-hover` | Radius 2px, padding `0 .375em`. |
| Display display limit | — | — | Display never exceeds `4.5rem`; tracking never below `-0.04em`; body never below `0.8125rem`; no text below `--fs-micro`. |

**Typography rules:** exactly one `<h1>` per view; heading levels never skip; no justified text; no
`letter-spacing` on body; no uppercase sentences/paragraphs (uppercase only for metadata plates ≤4 words);
numerals in ranks, counts, weeks and fit scales always `tabular-nums`; hyphenation off, `overflow-wrap:
anywhere` on user/API-sourced strings; em dash counts as a normal character (no `&nbsp;` chains).

---

## 6. Spacing, radii, borders, shadows, z-index

```css
:root {
  /* ═══ SPACING (brief's 4/8/12/16/24/32/48/64/96) ═══ */
  --sp-1: 0.25rem;  /* 4  */   --sp-2: 0.5rem;   /* 8  */
  --sp-3: 0.75rem;  /* 12 */   --sp-4: 1rem;     /* 16 */
  --sp-5: 1.5rem;   /* 24 */   --sp-6: 2rem;     /* 32 */
  --sp-7: 3rem;     /* 48 */   --sp-8: 4rem;     /* 64 */
  --sp-9: 6rem;     /* 96 */

  /* semantic spacing — use these in layouts, not raw --sp-* */
  --gap-grid: 1.5rem;        /* 24 — desktop column gutter (overridden per breakpoint) */
  --gap-row: var(--sp-5);    /* between sheet rows / ledger entries */
  --gap-stack: var(--sp-3);  /* label → field, title → support */
  --gap-group: var(--sp-6);  /* between control groups inside a section */
  --pad-sheet: var(--sp-7);  /* sheet inner padding, 48px desktop */
  --pad-panel: var(--sp-5);  /* panel inner padding */
  --pad-control-x: 0.875rem; /* field inner x padding */
  --pad-page: 3rem;          /* page gutter, overridden per breakpoint */

  /* ═══ RADII ═══ */
  --r-xs: 2px;      /* buttons, fields, chips, notices, code — the specimen-label corner */
  --r-sm: 4px;      /* sheets, small surfaces */
  --r-panel: 10px;  /* panels, dialogs, document workspace surfaces */
  --r-dot: 999px;   /* status dots ONLY */

  /* ═══ BORDERS ═══ */
  --bw-hair: 1px;  --bw-emphasis: 2px;

  /* ═══ SHADOWS / ELEVATION (warm, low; brief's formula) ═══ */
  --shadow-sheet:   0 1px 0 rgba(32,37,31,.05), 0 18px 40px -30px rgba(20,41,27,.45);
  --shadow-raised:  0 1px 0 rgba(32,37,31,.06), 0 26px 56px -34px rgba(20,41,27,.52);
  --shadow-bar:     0 -1px 0 var(--border-stone), 0 -18px 32px -28px rgba(20,41,27,.35);
  --shadow-rail:    12px 0 32px -30px rgba(20,41,27,.60);
  --shadow-dialog:  0 2px 0 rgba(32,37,31,.05), 0 40px 80px -40px rgba(20,41,27,.50);
  --edge-paper:     6px;  /* paper-stack offset — a signature, not decoration: see §8 */
  --edge-paper-inset: 1px;

  /* ═══ Z-INDEX ═══ */
  --z-base: 0; --z-raised: 10; --z-sticky: 20; --z-rail: 30; --z-nav: 40;
  --z-scrim: 60; --z-dialog: 70; --z-toast: 80; --z-skip: 100;
}
```

**Spacing rules:** vertical rhythm inside a sheet is `--sp-3`/`--sp-4`; section separation is
`--pad-sheet` (48px) with a hairline; space *above* a heading ≥ space *below* it (floor rule: 24px above,
12px below); sheets never sit closer than `--sp-5` (24px); page edges use `--pad-page` only; no arbitrary
`margin-top: 26px` values (the current `App.tsx` pattern) — every gap is one of the semantic tokens.

**Radius rules:** 2px is the *default* corner (buttons, fields, chips, notices, code, tabs); 4px for sheets;
10px only for panels/dialogs/document workspace; **999px only for status dots**. A pill-shaped button, chip,
tab or nav item is a defect.

**Elevation rules:** exactly two resting elevations (flat sheet with `--shadow-sheet`, raised panel with
`--shadow-raised` on hover/focus-within or overlay) plus sticky bars, rail, dialog. Shadows are warm
(`rgba(20,41,27,…)`), always offset + blur, never 0-offset glows, never coloured, never hard-offset blocks.
A surface may not use two shadows from different elevations.

---

## 7. Iconography — lucide-react, one family

| Property | Rule |
|---|---|
| Family | `lucide-react` only. The brand mark SVG is the **only** non-Lucide icon. No emoji, no Unicode glyphs (`◎ ◆ ✓ ▲ ·` are defects), no hand-drawn SVG except `BrandMark`. Every name in the meaning map below was verified present in the installed `lucide-react@1.84.0` bundle (`dist/esm/lucide-react.mjs`); import named exports only (no dynamic string lookups); if a name is ever missing at build time, substitute another verified Lucide icon — never add a dependency, never inline a replacement SVG. |
| Sizes | **14 / 16 / 18 / 20** only. 14 = inline with `--fs-chip`/`--fs-support`; 16 = default control icon; 18 = notice/field/panel leading icon; 20 = nav rail, mobile nav, primary action. Never 24 in UI (hero-level illustration is not needed). |
| Stroke | `strokeWidth={1.75}` everywhere, `strokeLinecap="round"`, `strokeLinejoin="round"`. No filled icons. |
| Colour | `currentColor` only; one colour per icon; inherits the text colour of its context. On a tint background the icon uses the base hue, its text `-ink`. |
| Alignment | Optical: `translateY(-1px)` when inline in text under 16px; `flex: none`; never let an icon change row height. |
| Decorative vs meaningful | Decorative (beside a visible label): `aria-hidden="true"`. Meaningful icon-only: `aria-label` on the button + tooltip. `IconButton` requires a visible or SR-only label — no unlabeled icon control exists. |
| Hit area | Icon-only control: ≥32px visual box, ≥40px hit area desktop, ≥44px on coarse pointers (`@media (pointer: coarse)`). |
| Motion | Icon may rotate/translate ≤120ms on state change (`--dur-instant`); no bouncing icons, no infinite spin except the loading indicator. |
| Meaning map | `Leaf` interest · `Code` skill · `Layers` sheets · `Sprout`/`PenLine` atelier · `BookOpen` guide · `FileText` document · `FileCode` handoff · `FolderArchive` ZIP · `Copy` copy · `Download` download · `RotateCw` regenerate · `Lock` gated · `AlertCircle`/`TriangleAlert` error · `Info` info · `Check` selected/done · `ChevronDown` select · `ArrowRight` forward · `Save` save · `MessageSquare` mentor. One icon = one meaning across the app. |

---

## 8. Composition grammar (structural signatures — the engineer implements these once)

1. **Sheet** — `background: var(--surface-sheet); border: 1px solid var(--rule); border-radius: var(--r-sm);
   box-shadow: var(--shadow-sheet);` Sections are sheets; a sheet is never nested inside a sheet.
2. **Ledger rule + filing tab** — the section opener. A full-content-width 1px `--rule` hairline; the filing
   tab (numeral plate) is `position: absolute; top: -10px; left: 0; height: 20px; padding-inline: 6px;
   background: var(--forest); color: var(--ink-on-emphasis); font: 600 var(--fs-micro)/1 var(--font-sans);
   letter-spacing: var(--tr-micro); border-radius: var(--r-xs) var(--r-xs) 0 0;` with
   `font-variant-numeric: tabular-nums`. The tab is **attached to the rule**, never floated above a heading
   as a kicker. The heading starts below the rule at the body column (§03 for column math).
3. **Paper stack** — the 6px signature, implemented once, as a single offset edge behind the primary sheet:
   the sheet gets `position: relative;` and one `::before` layer
   `{ content:""; position:absolute; inset:0; transform: translate(6px, 6px); background: var(--pale-sage);
   border: 1px solid var(--border-stone); border-radius: var(--r-sm); z-index:-1; }` on a
   `isolation: isolate` parent. It reads as a second sheet beneath the first. Used **at most once per view**
   (Atelier sheet, Project title block, Documents preview, Guide essay, Settings ledger). **Ideas uses none**:
   its three sheets must stay exactly equal, so that view is a bare ledger spread (rules only) — a mounted
   sheet there would imply a hierarchy the brief forbids. Applying the edge to every panel is a defect. No
   shadow may duplicate this edge.
4. **Margin column** — the asymmetric 3/9 split. Left margin (cols 1–3) holds numerals, marginalia, row
   labels and destructive/secondary actions; content starts at col 4. It is whitespace with structure, not a
   sidebar: no panel, no border, no fill.
5. **Specimen label** — square-cornered (2px) label chip: `--pale-sage` fill, `--forest` text, 1px
   transparent border; selected = `--forest` fill, `--warm-white` text, 1px `--forest` border, `Check` icon
   14. Never a pill.
6. **Measurement meter** — 12 square ticks on a 1px baseline, filled = `--forest`, unfilled = `--pale-sage`,
   plus the payload's band word in a metadata plate. Never a smooth/gradient bar, never a ring.
7. **Title block** — the ProjectHeader device: metadata rules stacked in the right margin, each row
   `label / value` with a hairline between, boxed by a single 1px `--rule` square. Architectural, not a card.
8. **Emphasis panel** — `background: var(--forest); color: var(--ink-on-emphasis)`. Used exactly twice in the
   product: the rail, and the AgentHandoff panel in Documents. A forest panel anywhere else is a defect.

**Surface-depth ceiling:** stone desk → sheet → pale-sage tint → (forest emphasis, max 1 per view). Never
four visual depths in one viewport.

---

## 9. Motion tokens (Motion Engineer must reuse these exactly)

```css
:root {
  --dur-instant: 80ms;    /* icon tick, chip select, press feedback */
  --dur-fast: 140ms;      /* hover, colour/border state changes */
  --dur-base: 200ms;      /* control state, tooltip, notice appear */
  --dur-slow: 280ms;      /* panel/toolbar expansion, dialog */
  --dur-reveal: 360ms;    /* the single authored view/section entrance */
  --ease-out: cubic-bezier(0.2, 0.7, 0.2, 1);      /* default for every state change */
  --ease-emphasis: cubic-bezier(0.3, 1, 0.35, 1);  /* entrance + dialog only */
  --ease-in: cubic-bezier(0.4, 0, 1, 1);           /* exits only */
  --stagger-step: 48ms;   /* ≤60ms per brief */
  --stagger-max-ms: 192ms;/* never stagger more than 4 items */
}
```

Philosophy (hand-off contract):

- **One authored moment per view**, not per component: the *sheet reveal* — `opacity: 0 → 1`,
  `translateY(8px) → 0`, `--dur-reveal`, `--ease-emphasis`, applied to the primary sheet only; siblings get
  `--stagger-step` up to `--stagger-max-ms` and **no other movement**.
- **State changes are 140–200ms, colour/border/opacity only.** Position never animates on hover except
  `translateY(1px)` press feedback.
- **Never animate:** layout properties, `width/height`, `top/left`, `box-shadow` on scroll, filter/blur,
  background gradients, text (no letter-spacing or font-size transitions), nav transforms on route change
  beyond a 160ms opacity cross-fade of the view.
- **No infinite decorative animation.** The only loops allowed are functional: loading indicator (a 2px
  `--forest` rule with a 30% sliding segment, 1100ms, `--ease-out`) and the `.pending` status dot pulse
  (opacity 1 → .45, 1200ms). Both stop under reduced motion, replaced by static label text.
- **`prefers-reduced-motion: reduce`**: all transitions/animations `0ms`, all transforms removed, smooth
  scrolling off, entrance sequences render at final state immediately. Content never depends on motion to
  become visible (`@starting-style`/`animation-fill-mode` must never leave content at `opacity: 0`).
- **Motion never blocks input**: no animation may set `pointer-events: none` on an interactive element, no
  route transition delay, no scroll-lock.
- Tab/route change: cross-fade `--dur-base`; focus moves to the view's `<h1>` (`tabIndex={-1}`) without
  animation. Scroll position resets instantly (no smooth scroll on navigation).

---

## 10. Component variant + state matrix

Every interactive component implements **default / hover / active / focus-visible / disabled / loading**
and, where applicable, **selected / invalid / error / empty**. `--dur-fast` for colour/border states,
`--dur-instant` for press transforms.

### 10.1 `Button` — variants × sizes

Geometry: `display: inline-flex; align-items: center; justify-content: center; gap: var(--sp-2);
border-radius: var(--r-xs); border: 1px solid transparent; font-family: var(--font-sans);
font-weight: var(--w-med); white-space: nowrap; cursor: pointer; transition: background-color, border-color,
color, box-shadow var(--dur-fast) var(--ease-out);`
Press: `transform: translateY(1px)` on `:active` (no other transforms).

| Size | Height | Padding-x | Font | Icon | Use |
|---|---|---|---|---|---|
| `sm` | 32px | 12px | `--fs-chip` / 500 | 14 | dense rows, chips-row utilities |
| `md` | 40px | 16px | `--fs-support` / 500 | 16 | default |
| `lg` | 48px | 24px | `--fs-body` / 500 | 18 | Generate, primary CTA, save |

| Variant | Default | Hover | Active | Focus-visible | Disabled | Loading |
|---|---|---|---|---|---|---|
| **primary** | bg `--forest`, text `--ink-on-emphasis`, border transparent | bg `--deep-forest` | bg `--deep-forest`, `translateY(1px)` | `outline: 2px solid var(--ring); offset 2px` | bg `--pale-sage`, text `--muted-forest`, cursor not-allowed, no shadow | keeps default bg/text, `aria-busy="true"`, `aria-disabled="true"`, label unchanged + inline "Generating…" status text, spinner mark 14 at 40% opacity slot |
| **secondary** | bg transparent, text `--forest`, border 1px `--border-control` | bg `--wash-hover`, border `--forest` | bg `--wash-active` | ring | text `--muted-ink`, border `--border-stone`, bg transparent | border stays, label + status text |
| **ghost** | bg transparent, text `--muted-forest`, border transparent | bg `--wash-hover`, text `--forest` | bg `--wash-active` | ring | text `--soft-sage` (on paper: `--border-stone`) | label + status text |
| **danger** | bg transparent, text `--error-ink`, border 1px `--error` | bg `--error-tint`, border `--error-ink` | bg `--error-tint` + `translateY(1px)` | ring (`--forest` — one ring colour everywhere) | text `--border-stone`, border `--border-stone` | label + status |
| **on-emphasis** (rail/dialog inside forest) | bg transparent, text `--ink-on-emphasis`, border 1px `rgba(245,243,237,.45)` | bg `--wash-on-emphasis` | `--wash-on-emphasis-hover` | `outline: 2px solid var(--ring-on-emphasis); offset 2px` | `--soft-sage` text at 60% | label + status |

Rules: **one primary button per view** (Atelier: Generate; Documents: Download ZIP as secondary, Regenerate
primary only in its own toolbar context; Project: Save as primary until saved). Buttons never carry only an
icon (use `IconButton`). Loading must keep the button's width stable (reserve the status glyph slot).

### 10.2 `IconButton`

Visual box 32/40px square, `--r-xs`, transparent bg, `--muted-forest` icon; hover `--wash-hover` +
`--forest`; active `--wash-active`; focus ring; disabled `--border-stone`; tooltip on hover/focus after
300ms (`Tooltip`: warm-white, 1px `--rule`, `--r-xs`, `--shadow-raised`, `--fs-support`). Coarse pointer:
44px hit area. `aria-label` mandatory.

### 10.3 `Field` family

| Element | Height / geometry | States |
|---|---|---|
| `input` / `textarea` / `select` | 44px (textarea min 96px, `resize: vertical`), `--r-xs`, bg `--warm-white`, border 1px `--border-control`, padding `0 var(--pad-control-x)`, font `--fs-body`/400, text `--ink`, placeholder `--muted-ink` | hover: border `--forest` · focus-visible: border `--forest` + ring 2px offset 2 · invalid: border `--error`, message below with `AlertCircle` 14 `--error-ink` · disabled: bg `--wash-hover`, text `--muted-ink`, border `--border-stone` · loading: right-slot spinner, `aria-busy` |
| `label` | `--fs-support`/500, `--forest`, sentence case, `margin-bottom: var(--sp-2)`, `display: block` | required marker: text "Required" in `--fs-micro` `--muted-forest` (not an asterisk alone) |
| hint | `--fs-chip`, `--muted-ink`, `margin-top: var(--sp-2)` | never replaces a label |
| error | `--fs-support`/500 `--error-ink`, `role="alert"`, icon `AlertCircle` 14 | field gets `aria-invalid` + `aria-describedby` |
| `select` | as input, `appearance: none`, trailing `ChevronDown` 16 absolutely positioned, `padding-right: 2.25rem` | same states |
| checkbox / radio | 18px square (radio 18px circle), 1px `--border-control`, checked = `--forest` fill + `Check` 14 `--warm-white` | focus ring on the control; label click target = whole row |
| `SegmentedControl` (difficulty) | container 1px `--border-stone`, `--r-xs`, bg `--warm-white`; 5 segments, each 40px tall, `--fs-chip`/500, `--muted-forest`; selected = `--forest` fill + `--warm-white` text; separators = 1px `--border-stone` | roving tabindex, arrow keys, `role="radiogroup"`, hover segment = `--wash-hover` (unselected only) |
| `TechChip` | 30px tall, `--r-xs`, padding 0 10px, `--fs-chip`/500; unselected bg `--warm-white`, 1px `--border-control`, text `--muted-forest`; hover bg `--pale-sage`, text `--forest`; selected bg `--forest`, text `--warm-white`, border `--forest`, leading `Check` 14; focus ring 2px offset 1 | `aria-pressed`; coarse pointer min 40px height; grid gap ≥8px so the ring never clips |
| `TechPalette` | 9 category rows: category label in margin column + chip wrap; category text `--fs-meta`/600 uppercase `--muted-forest` | "+N more" never truncates silently; counts real (`aria-live` on the chosen summary) |

### 10.4 Navigation

| Component | Default | Hover | Active (`aria-current="page"`) | Focus-visible | Disabled (gated) |
|---|---|---|---|---|---|
| `NavRail` item (desktop ≥1024) | transparent, icon 20 `--soft-sage`, label `--fs-micro`/500 `--soft-sage` | bg `--deep-forest`, icon/label `--warm-white` | bg `--wash-on-emphasis`, icon/label `--warm-white`, 2px `--warm-white` inline-edge mark (28px tall, square) | `outline: 2px solid var(--ring-on-emphasis); offset: -2px` (inset so it is not clipped) | icon/label `--soft-sage` at 55%, `aria-disabled="true"`, tooltip reason ("Generate ideas first"), not focusable link — visible as locked |
| `NavRail` brand | `BrandMark` 28px + wordmark hidden at 84px width (mark only) | — | — | ring inset | — |
| `MobileNav` (fixed bottom, <1024) | 6 equal items, 64px + `env(safe-area-inset-bottom)`, bg `--forest` | bg `--deep-forest` | `--warm-white` icon/label + 2px `--warm-white` top mark | ring inset | 55% |
| `DocumentNav` item | 40px row, `--r-xs`, text `--muted-forest`, numeral `--fs-micro` `--border-stone` | bg `--wash-hover` | bg `--pale-sage`, text `--forest`, numeral `--forest`, weight 600 | ring inset | text `--border-stone`, `Lock` 14, tooltip reason |
| `ViewHeader` | 1px `--rule` bottom after the block, hero/view title + one lead line | — | — | — | — |

Rail width **84px**; six destinations in brief order: Atelier, Ideas, Project, Documents, Guide, Settings.
Locked destinations remain visible (never hidden) with the reason on focus/hover and `aria-disabled`.

### 10.5 Chips, meters, notices, tabs, dialog, toast

| Component | Spec |
|---|---|
| `SignalChips` | Two labelled groups ("Interests matched" / "Skills matched") of specimen labels (28px, `--pale-sage` fill, `--forest` text, 1px transparent, `--r-xs`). Group label `--fs-meta`/600 uppercase `--muted-forest`. Matched-ness is carried by the **label**, never colour alone. Empty group renders nothing (no placeholder chips). |
| `FitMeter` | 12 ticks 14×8px, 2px gap, square (no radius), filled `--forest` / empty `--pale-sage`, 1px `--rule` baseline beneath, band word in `--fs-meta`/600 uppercase to the right; `role="meter"` with `aria-valuemin=0 aria-valuemax=12 aria-valuenow` (3/6/9/12 from band) and `aria-valuetext="Fit band: strong"`. Band colour is never the only signal. |
| `StatusPill` | `--r-dot`, 6px dot + `--fs-meta`/600 uppercase label; dot `--forest` (live), `--warning` (fallback/template), `--error` (unavailable), `--soft-sage` (idle). Text always `--ink`/`--muted-forest`. Pills appear only here and beside `FallbackNotice`. |
| `Notice` (info/success/warning/error) | Full 1px border of the tone's `-ink` at 40% alpha **or** 1px `--border-stone`; bg = tone `-tint` (info: `--pale-sage`); leading icon 18 in the base tone; text `--fs-support` `--ink`; optional bold title; `--r-xs`; padding 12/14. **No left-border strip, no icon-only notice, no dismiss button unless the state is recoverable.** `FallbackNotice` = warning tone, title "Template mode", body states what happened and that ideas are still valid and complete. |
| `EmptyState` | Composition, not a dashed box: pale-sage `--r-sm` ground block, `--fs-panel` title, `--fs-support` explanation, one action. Numeral plate `00` optional in the margin. |
| `SkeletonCard` / `DocSkeleton` | Static `--pale-sage` blocks with 1px `--border-stone` border, no shimmer gradient; two-step opacity pulse (`.9 → 1`, 1600ms) disabled under reduced motion. Shapes must match the real sheet layout (title line, 3 prose lines, meter). |
| `Tabs` | Only Documents uses tab-like nav (as `DocumentNav`). No pill tabs anywhere. |
| `Dialog` (only destructive confirm: regenerate documents, clear session) | scrim `rgba(20,41,27,.55)`, panel `--warm-white`, `--r-panel`, `--shadow-dialog`, max-width 480px, padding 24, title `--fs-panel`, body `--fs-support`, actions right-aligned (secondary + danger). `role="dialog" aria-modal="true"`, labelled by title, initial focus on the cancel button, `Escape` closes, focus trapped and restored, `--dur-slow`/`--ease-emphasis` scale .98→1 + fade, no motion under reduced motion. |
| `Toast` / inline status | **Prefer inline status** (`StatusPill`, `role="status"`). Toast only for copy/download confirmation: fixed bottom-right 320px, `--warm-white`, 1px `--rule`, `--r-xs`, `--shadow-raised`, auto-dismiss 4s, pause on hover/focus, `aria-live="polite"`, above `MobileNav` on mobile. |
| `Tooltip` | Text only, max 2 lines, `--fs-support`; appears 300ms after hover/focus; never the sole label; dismiss on Escape. |

### 10.6 Interaction state rules (global)

- Hover exists only where a pointer exists (`@media (hover: hover)`), so touch never leaves sticky hover.
- `:focus-visible` only — no `:focus` rings on mouse clicks.
- Every state change is announced where it matters: `aria-busy` on the container during generation,
  `role="status"` for results counts, `role="alert"` for errors, `aria-pressed` for toggles,
  `aria-current="page"` for nav.
- Disabled ≠ hidden: gated features stay visible with a reason (brief §4). `aria-disabled` + no-op, not
  `display: none`.
- Loading keeps layout stable: no layout shift when a button label becomes "Generating…", no spinner that
  changes height.

---

## 11. Accessibility floor (mechanically checkable)

1. Contrast: body & placeholder ≥ 4.5:1, large text ≥ 3:1, control boundaries ≥ 3:1 — only the measured
   pairs in §4 may ship.
2. One `<h1>` per view; landmarks: `<nav aria-label="Views">`, `<main>`, `<header>` per view; skip link
   first in DOM.
3. Keyboard: every control reachable and operable; roving tabindex only inside `SegmentedControl` and
   `DocumentNav`; visible `:focus-visible` ring (2px `--forest`, offset 2; inset warm-white on forest).
4. Touch: ≥44px targets on coarse pointers (chips, icon buttons, nav items, document rows).
5. Forms: every input has a visible `<label for>`; hints/errors wired by `aria-describedby`; `aria-invalid`.
6. Dynamic content: generation results announce via `role="status"`; errors `role="alert"`; no silent
   state change.
7. Motion: `prefers-reduced-motion` disables all transitions/animations/transforms and smooth scrolling;
   content is never opacity-gated by an animation.
8. Zoom: layout holds at 200% zoom and 320px-equivalent; no horizontal scroll at 360px.
9. Browser surfaces themed (craft floor): `::selection { background: var(--pale-sage); color: var(--forest); }`,
   caret `--forest`, scrollbar (webkit + `scrollbar-color`) `--soft-sage` thumb on transparent track,
   `text-underline-offset: 0.16em`, `text-decoration-color: var(--soft-sage)`; links `--forest` underline.
10. No emoji/Unicode as UI; no icon-only control without an accessible name.

---

## 12. Forbidden patterns (QA may grep; each is a defect)

**Structure & layout**

1. Symmetric/centred hero or a centred single-column page on ≥1024px. 2. Identical card grids as page
   structure; nested cards. 3. Kicker/eyebrow text above a heading (`.kicker`, `.eyebrow`, "STEP 1 ·" above
   an h1/h2 — step labels below a heading are metadata, not eyebrows). 4. Dashed borders for empty states.
   5. A bar down one side of a rounded box (left-border notice/message/error — the current `.fallback-notice`,
   `.msg`, `.roadmap .week` pattern). 6. Hero-metric template (giant number + label + stat row).
   7. Icon-only unlabeled controls. 8. Fixed elements overlapping content (rail/bottom-nav must be offset by
   padding, never overlay text). 9. Cards inside cards inside cards.

**Surface & colour**

10. Purple, neon, bright blue, gradients (except `--surface-bar` alpha), gradient text, glass/backdrop blur.
11. Coloured or 0-offset shadows; hard-offset block shadows (`4px 4px 0`). 12. 999px radius on anything but
    status dots (pill buttons/chips/tabs/nav are defects). 13. More than one forest emphasis panel per view.
    14. Colour as the only state signal. 15. Any hex value outside §4 in `src/**` (tokens only).
    16. `--muted-ink` on `--stone`; `--border-stone` as a control boundary.

**Type**

17. Any font other than DM Sans in UI (monospace only inside rendered Markdown code).
18. Monospace/UPPERCASE as a costume for labels, metadata or "technical" UI (metadata plates ≤4 words
    uppercase are the only exception).
19. Display > 4.5rem, tracking < -0.04em, body < 0.8125rem, text < 0.6875rem, measure > 72ch in prose.
20. Justified text, letter-spaced body copy, gradient text for emphasis (use weight/size).

**Motion & effects**

21. Infinite decorative animation (pulse/floating/spinning icons), parallax, scroll-jacking, cursor followers.
22. Animating layout/size/top/left/filter; transitions on text metrics; route transitions that gate content.
23. Decorative micro-motion spam (every card animating on hover/scroll).

**Content**

24. Fabricated data (invented users, numbers, ideas, documents, saved state) or fake success/empty.
25. Provider UI other than the single managed NVIDIA path (no model picker, no API-key field).
26. Emoji/Unicode glyphs as icons or status marks. 27. Generic AI copy ("Unlock the power of AI",
    "seamlessly") — copy names the real mechanism (fit reason, weeks, fallback, provider).

---

## 13. Engineer contract — the ten rules that may not be deviated from

1. **Palette is closed.** The greens/neutrals + semantic set from §4 only; every colour is a token in
   `:root`; no hex in components; no purple/blue/neon/gradients.
2. **DM Sans 400/500/600/700 only**, type roles per §5; display ≤4.5rem; `--measure-prose` 66ch;
   monospace only inside Markdown code; no kickers/eyebrows.
3. **Radii 2/4/10/999-dots; 2px is the default corner.** No pill buttons, chips, tabs or nav items.
4. **Sheets, not cards:** 1px `--rule` hairlines + filing-tab numerals; sections are sheets; never nest
   sheets; no left-border accent strips; no dashed boxes.
5. **The 3/9 asymmetric split** (margin cols 1–3, content from col 4) on every view at ≥1024 — per
   `03-LAYOUT-SPEC.md`, not improvised.
6. **One primary button per view**; all controls define default/hover/active/focus-visible/disabled/loading
   (+selected/invalid where applicable) exactly per §10.
7. **Focus ring is always 2px `--forest`, offset 2** (inset warm-white on forest); `:focus-visible` only;
   nothing may clip or remove it.
8. **Motion uses only §9 tokens** — 140–220ms micro, 260–360ms section, `--ease-out`/`--ease-emphasis`,
   stagger ≤48ms, no infinite decorative loops, reduced-motion fully honoured.
9. **Icons: lucide-react, 14/16/18/20, stroke 1.75, `currentColor`**, `aria-hidden` when decorative; icon-only
   controls must have an accessible name; no emoji/Unicode.
10. **Semantics & honesty are part of the design:** one `<h1>`, labelled inputs, `aria-current`/`aria-pressed`,
    `aria-busy`/`role="status"`/`role="alert"`, ≥44px touch targets, and every displayed idea/document/
    mentor/fit value comes from a real API response — gated and fallback states are shown, never faked.
