# 10 — Atelier v2: user NVIDIA key, model deck, generation controls, visible logic

Supersedes the "no key field" decision of `00-BRIEF.md` §2.4 **for the Atelier only**: the user now
explicitly wants to enter and save their own NVIDIA API key. The NVIDIA-only provider policy stays.
Backend changes are authorised for this feature (the previous frontend-only constraint is lifted by
the user's request); API changes are additive and must stay backward compatible.

Committed baseline: `a083305`. Dev servers: Vite `:5173` → Express `:4000`.

## 1. Product requirement (user's words, formalised)

1. The Atelier lets a visitor add **their own NVIDIA API key**. It is never submitted implicitly:
   typing does nothing; a deliberate **Save** action persists it in this browser.
2. Default engine model: **`nvidia/nemotron-3-ultra-550b-a55b`** (Nemotron 3 Ultra 550B). A secondary
   model (`nvidia/nemotron-3-super-120b-a12b`) is offered; an advanced custom NVIDIA model id is
   allowed.
3. Requests use the NVIDIA OpenAI-compatible contract the user supplied:
   `base_url https://integrate.api.nvidia.com/v1`, `temperature 1`, `top_p 0.95`,
   `max_tokens 16384`, `extra_body={"chat_template_kwargs":{"enable_thinking":true}}`, and reading
   `reasoning_content` as a fallback when `content` is empty (streaming is not required for the JSON
   generation flow; the server remains non-streaming but must consume reasoning output).
4. The page must gain **functions, features, explanation and concept with logic** — not just the key
   field. The visitor must be able to see and understand what the engine does with their input.
5. Appearance must be materially better than the previous pass (user rated it ≈50/100). Target:
   ≥9/10 on the Atelier from the design director, without breaking the botanical/ledger identity of
   the other views.

## 2. Feature set — Atelier v2

### 2.1 Engine deck (new section "03 / ENGINE")
- **Key vault card** (`KeyVault`):
  - masked password input (`type=password`, show/hide eye button, paste supported, `autocomplete=off`,
    `spellcheck=false`), format hint (`nvapi-…`), character counter, trimmed value preview `nvapi-••••••abcd`.
  - **Save** is the only commit path: disabled until the field changes and passes format validation
    (≥20 chars, `^[A-Za-z0-9._-]+$`). Saving persists to `localStorage` (`ideaforge.nvidia.key`) with a
    saved-at timestamp; toast + inline "Saved" state; never auto-saves on input/blur.
  - **Forget** removes the stored key after a confirmation dialog (never silent).
  - **Test** calls `POST /api/nvidia/verify` with the *draft* key and model; states: idle → testing →
    valid (shows account model count) / invalid / unreachable. Result never infers success from saving.
  - Explanation block: what is stored, where (this browser only), what it is sent to (SYNTH EOS
    server → `integrate.api.nvidia.com`), that it is never written to the repo/logs, and how to remove it.
    A "no key saved" state must still allow generation via the server engine.
- **Model deck** (`ModelDeck`):
  - Cards (radio group, `aria-checked`) for `Nemotron 3 Ultra 550B` (default, badge `DEFAULT`) and
    `Nemotron 3 Super 120B`, each with parameters (550B total / 55B active; 120B / 12B active), a
    one-line rationale, and a "thinking" indicator.
  - Advanced disclosure: custom model id field (`vendor/model` pattern) with validation; when set,
    the selection shows "Custom".
  - Every card carries the real id in mono type.
- **Generation controls** (`EngineControls`): temperature slider 0–2 (default 1), top-p slider
  0–1 (default 0.95), max tokens stepper 256–16384 (default 16384, step 256), thinking toggle
  (default on), each with a two-line explanation of its effect on idea diversity / JSON adherence /
  reasoning. Values are summarised in the session ledger.
- Values are **request-scoped**: changing them never mutates an existing generation; a "stale"
  badge + regenerate action appears when they differ from the snapshot used for the current result.

### 2.2 Advisor brief
- New `notes` field (textarea, 0/1000 counter, hint that it is passed verbatim into the advisor
  prompt). The server already accepts `notes` (`parseGenerateInput`, `buildGeneratePrompt`) — wire it.
- **Scope presets**: three buttons (Solo capstone · 16 weeks/medium, Hackathon sprint · 4 weeks/high,
  Research prototype · 24 weeks/advanced) that set weeks + difficulty (+ suggested note text, which
  stays editable). Preset application is announced via `role=status`.

### 2.3 Visible logic ("How this works", new section "04 / LOGIC")
A five-step pipeline explained with real, live values — not marketing copy:
1. **Profile** — interests/skills/notes captured; count fixed at three.
2. **Prompt** — system contract asks for one JSON object with `ideas[]` and exact keys; user block
   lists interests, skills, difficulty, duration, count, notes. Show the real field list and the JSON
   shape (mono block).
3. **Engine** — your saved NVIDIA key + model first (thinking on, temp/top-p/max tokens summarised),
   then the server's managed pool; 45 s per attempt, 3 retries, provider cooldowns; if everything
   fails the deterministic fallback answers and the UI says so. Show the *current* chain order.
4. **Guard** — JSON extraction (direct → fenced → balanced-brace), field sanitisation (title required,
   difficulty normalised, lists coerced, title capped at 255), discard count reported honestly.
5. **Rank** — `score = 0.4 × model_score + 1.2 × matched_interests + 0.8 × matched_skills`, band
   thresholds weak/moderate/strong/excellent; ties broken by model score. Show the formula and the
   current run's `returned_count`/`discarded_count`/`source`/`provider`/`model`/elapsed ms receipt.
Each step shows an idle/active/done lamp driven by real generation state; the section is informative
when idle, not a spinner wall.

### 2.4 Generation receipt & honesty
- The server now returns `engine: { provider, model, thinking, elapsed_ms }` with
  `/api/generate`, `/api/research`, `/api/project-files`; show it in the Ideas header and the logic
  receipt. `source:"fallback"` keeps the existing plate.
- Nothing may claim a live model when the fallback answered.

### 2.5 Appearance upgrade (≥9/10 target)
- Keep the ledger/atelier grammar (84 px rail, 3/9 margin, hairlines, filing tabs) but make the
  Atelier feel like a *professional instrument*: a composed three-band layout
  (brief → engine deck → logic), a persistent right "run card" in the margin, clearer hierarchy,
  richer paper layering, purposeful micro-diagrams (pipeline spine, lamp row), and one memorable
  moment (e.g. the engine deck's live status band). No gradients/purple/pills; DM Sans; lucide icons.
- Mobile: single column, collapsible groups (`<details>`-like disclosure with `aria-expanded`),
  sticky generate bar unchanged (66 px) and the engine deck must not trap focus or overflow.

## 3. API additions (additive; existing fields unchanged)

`GET /api/models` → `{ ok, default_model, models: [{ id, label, params, active, thinking, blurb }] }`

`POST /api/nvidia/verify` body `{ api_key, model? }` → `{ ok:true, models_count, sample_models }` |
`{ ok:false, error:"invalid_key"|"forbidden"|"unreachable"|"invalid_request", message }`.
Never log the key; `Cache-Control: no-store`.

`POST /api/generate` (and research/project-files/mentor) accept optional:
`nvidia_api_key`, `nvidia_model`, `temperature` (0–2), `top_p` (0–1), `max_tokens` (256–16384),
`enable_thinking` (bool). Server clamps/validates; unknown model ids are rejected with 422 unless they
match `vendor/model` (then forwarded and provider errors surface honestly).
Response additions: `engine: { provider, model, thinking, elapsed_ms }`.

`GET /api/health` addition: `nvidia_default_model`, `nvidia_key_present` (server env only).

## 4. Security rules
- Key travels only in request bodies over the app's own origin; never in URLs, logs, or query strings.
- Server never persists or logs the key; verify endpoint responses are `no-store`.
- Client storage: `localStorage` (explicit save only), documented in the UI, removable via Forget.
- `.env*` untouched; no secrets in code or docs.

## 5. Verification plan
- Backend: curl `/api/models`; verify endpoint with a synthetic invalid key returns `invalid_key`
  (or unreachable) not 500; generate with fake key still returns 200 fallback with `engine` metadata;
  `npm run check` 29/29 unchanged.
- Frontend: key save is explicit (typing → no request, no storage), reload restores masked saved state,
  Forget clears, test states render honestly, controls clamp, notes reach the request payload
  (verified via network capture), logic panel shows live receipt values, tsc/build green.
- QA: extend `scripts/frontend-test.mjs` with Atelier v2 flow; full suite green; six-width sweep.
- Design: independent critique, Atelier ≥9/10, no regressions below 8 elsewhere.
