/**
 * SYNTH EOS — acceptance suite for the current five-route app
 * (#/ → #/configure → #/ideas → #/deep-dive → #/documents).
 *
 * DETERMINISTIC: run against an isolated stack whose API has no NVIDIA key, so
 * every generation route uses the deterministic fallback and finishes in ms:
 *
 *   PORT=5099 NVIDIA_API_KEY= node server/index.mjs
 *   VITE_API_PROXY=http://localhost:5099 npx vite --port 5199
 *   npm run test:frontend            (IF_BASE_URL overrides http://localhost:5199)
 *
 * Preflight fails fast when the API reports llm_configured:true (live calls
 * would make this suite slow and non-deterministic).
 */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.IF_BASE_URL ?? "http://localhost:5199";
let pass = 0;
let fail = 0;
const failures = [];

function check(name, ok, extra = "") {
  if (ok) {
    pass += 1;
    console.log(`PASS  ${name}${extra ? " — " + extra : ""}`);
  } else {
    fail += 1;
    failures.push(name);
    console.log(`FAIL  ${name}${extra ? " — " + extra : ""}`);
  }
}

function isAgentationNoise(text) {
  return /:4747|agentation/i.test(text);
}

/** Strict ZIP structure check: EOCD bounds, central directory magic and entries. */
function inspectZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return { ok: false, error: "no EOCD signature" };
  const entries = view.getUint16(eocd + 10, true);
  const cdSize = view.getUint32(eocd + 12, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  if (cdOffset + cdSize !== eocd) return { ok: false, error: `central directory bounds ${cdOffset}+${cdSize} != EOCD ${eocd}` };
  if (view.getUint32(cdOffset, true) !== 0x02014b50) return { ok: false, error: "bad central directory magic" };
  const names = [];
  let position = cdOffset;
  const decoder = new TextDecoder();
  for (let i = 0; i < entries; i += 1) {
    if (view.getUint32(position, true) !== 0x02014b50) return { ok: false, error: `bad entry ${i} magic` };
    const nameLength = view.getUint16(position + 28, true);
    const extraLength = view.getUint16(position + 30, true);
    const commentLength = view.getUint16(position + 32, true);
    names.push(decoder.decode(bytes.subarray(position + 46, position + 46 + nameLength)));
    position += 46 + nameLength + extraLength + commentLength;
  }
  if (position !== eocd) return { ok: false, error: "central directory size does not match entries" };
  return { ok: true, names };
}

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

const browser = await chromium.launch();

/* ── Preflight ─────────────────────────────────────────────────────────────── */
let preflightOk = true;
try {
  const health = await api("GET", "/api/health");
  check("preflight: API reachable", health.status === 200 && health.json?.ok === true);
  check(
    "preflight: deterministic API (llm_configured:false)",
    health.json?.llm_configured === false,
    health.json?.llm_configured === true ? "point IF_BASE_URL at a no-key stack (:5199 → :5099)" : "",
  );
  if (health.json?.llm_configured !== false) preflightOk = false;
  const plan = await api("GET", "/api/project-files/plan");
  const keys = (plan.json?.documents ?? []).map((doc) => doc.key).join(",");
  check("preflight: document plan order", keys === "prd,architecture,brain,plan,plan-day", keys);
  const emptyGenerate = await api("POST", "/api/generate", {});
  check("api: empty brief is 422", emptyGenerate.status === 422 && emptyGenerate.json?.error === "validation_failed");
  const badKey = await api("POST", "/api/generate", { notes: "Build a small tool for students", nvidia_api_key: "bad key" });
  check("api: malformed NVIDIA key is 422", badKey.status === 422);
  const protoSlug = await api("POST", "/api/project-files/__proto__", { idea: { title: "x" } });
  check("api: prototype slug rejected (422)", protoSlug.status === 422);
  const unknownDoc = await api("POST", "/api/project-files/nope", { idea: { title: "x" } });
  check("api: unknown document slug is 422", unknownDoc.status === 422);
  const researchNoIdea = await api("POST", "/api/research", { notes: "Build a small tool for students" });
  check("api: research without idea is 422", researchNoIdea.status === 422);
} catch (error) {
  preflightOk = false;
  check("preflight: API reachable", false, error.message);
}

if (!preflightOk) {
  console.log("\nPreflight failed — start the deterministic stack described in the header, then re-run.");
  await browser.close();
  process.exit(1);
}

/* ── Fresh browser context helpers ─────────────────────────────────────────── */
async function newSession() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await context.newPage();
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && !isAgentationNoise(msg.text())) errors.push(msg.text());
  });
  page.on("pageerror", (error) => errors.push("PAGEERROR: " + error.message));
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().includes("/api/")) errors.push(`HTTP ${response.status()} ${response.url()}`);
  });
  return { context, page, errors };
}

const step = async (page, label) => {
  await page.locator(`button[aria-label="${label}"]`).first().click();
  await page.waitForTimeout(150);
};
const pick = async (page, ariaLabel, optionText) => {
  await page.getByRole("combobox", { name: ariaLabel }).click();
  await page.getByRole("option", { name: optionText }).click();
};
const open = async (page, hash) => {
  await page.evaluate((target) => {
    window.location.hash = target;
  }, hash);
  await page.waitForTimeout(350);
};

/* ── Empty gates ───────────────────────────────────────────────────────────── */
{
  const { context, page, errors } = await newSession();
  await page.goto(`${BASE}/#/ideas`, { waitUntil: "networkidle" });
  check("gates: ideas empty state", /No ideas generated yet/i.test(await page.locator("main").innerText()));
  await page.goto(`${BASE}/#/deep-dive`, { waitUntil: "networkidle" });
  check("gates: deep dive empty state", /No project selected/i.test(await page.locator("main").innerText()));
  await page.goto(`${BASE}/#/documents`, { waitUntil: "networkidle" });
  check("gates: documents empty state", /No blueprint to document/i.test(await page.locator("main").innerText()));
  await page.goto(`${BASE}/#/bogus`, { waitUntil: "networkidle" });
  check("routing: unknown hash falls back to landing", (await page.locator("h1").count()) > 0);
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.locator("header a", { hasText: "Stack" }).first().click();
  await page.waitForTimeout(500);
  check("routing: landing anchor #stack stays on landing", /#stack$/.test(page.url()) || (await page.locator("h1").count()) > 0);
  check("gates: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

/* ── Configure: blank defaults, gating, controls ───────────────────────────── */
const main = await newSession();
const { page, errors } = main;
await page.goto(`${BASE}/#/configure`, { waitUntil: "networkidle" });
await page.evaluate(() => sessionStorage.clear());
await page.reload({ waitUntil: "networkidle" });

const generateButton = page.getByRole("button", { name: /Synthesise three ideas/i });
check("configure: starts blank and generates disabled", await generateButton.isDisabled());
const checklist = await page.locator("aside").innerText();
check(
  "configure: missing checklist lists required choices",
  /at least one technology/.test(checklist) && /difficulty/.test(checklist) && /how the brief is written/.test(checklist),
);

// Stack: preset + custom tech
await page.getByRole("button", { name: /^Python/ }).first().click();
await page.getByRole("button", { name: /^React/ }).first().click();
check("configure: 2 technologies selected", (await page.getByText("2 selected").count()) > 0);
check("configure: still disabled without scope/brief", await generateButton.isDisabled());

await page.getByRole("button", { name: /Custom tech/i }).click();
const customInput = page.getByRole("textbox", { name: /Custom technology name/i });
for (const name of ["Rust", "C++", "C#"]) {
  await customInput.fill(name);
  await page.getByRole("button", { name: /^Add$/ }).click();
}
check("configure: colliding custom tech ids stay distinct", (await page.getByText("5 selected").count()) > 0);
await page.getByRole("button", { name: "Remove C++" }).click();
check("configure: custom chip removal drops it from stack", (await page.getByText("4 selected").count()) > 0);

// Scope
await step(page, "Calibrate the build");
await page.getByRole("button", { name: /Intermediate/ }).click();
await page.getByRole("button", { name: /Custom length/i }).click();
const weeksInput = page.getByRole("textbox", { name: /Custom number of weeks/i });
check("configure: custom weeks defaults to 4", (await weeksInput.inputValue()) === "4");
await weeksInput.fill("0");
await weeksInput.blur();
check("configure: custom weeks 0 clamps to 1 on blur", (await weeksInput.inputValue()) === "1", await weeksInput.inputValue());
await weeksInput.fill("99");
await page.getByRole("button", { name: /Increase weeks/i }).click();
check("configure: nudge clamps an out-of-range value to 52", (await weeksInput.inputValue()) === "52", await weeksInput.inputValue());
await page.getByRole("button", { name: /Decrease weeks/i }).click();
check("configure: nudge decrements from the clamped value", (await weeksInput.inputValue()) === "51", await weeksInput.inputValue());
await weeksInput.fill("4");
await weeksInput.blur();
await page.getByRole("button", { name: /^Individual/ }).click();
await page.getByRole("button", { name: /^Basics/ }).click();
await pick(page, "Domain", "Education & Study Tools");
await pick(page, "Project shape", "Web Application");

// Brief: customised mode requires a field
await step(page, "Shape the brief");
await page.getByRole("button", { name: /Customised brief/i }).click();
check("configure: customised brief with no fields stays disabled", await generateButton.isDisabled());
check(
  "configure: missing checklist asks for a custom field",
  /at least one custom brief field/.test(await page.locator("aside").innerText()),
);
await page.getByRole("button", { name: /Automatic/ }).click();
check("configure: complete brief enables generate", await generateButton.isEnabled());

// Session persistence inside the tab
await page.waitForTimeout(300);
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(300);
check("configure: selections survive reload", (await page.getByText("4 selected").count()) > 0 && (await generateButton.isEnabled()));

/* ── J3: deterministic streamed generation → three ideas ───────────────────── */
await generateButton.click();
await page.waitForURL("**/#/ideas", { timeout: 30000 });
await page.waitForSelector("article", { timeout: 30000 });
check("ideas: three cards rendered", (await page.locator("article").count()) === 3);
const ideasText = await page.locator("main").innerText();
check("ideas: fallback source labelled", /Template fallback/i.test(ideasText));
check("ideas: fallback notice explains the fallback", /deterministic template engine/i.test(ideasText));
check(
  "ideas: card shows explainable fit and roadmap",
  /Why it fits/i.test(ideasText) && /Roadmap/i.test(ideasText) && /fit/i.test(ideasText),
);
check("ideas: no leftover invented skills (Next.js not claimed for Python+React)", !/skill · next\.js/i.test(ideasText));

await page.getByRole("button", { name: /Save project/i }).first().click();
const savedProjectVisible = /Saved projects/i.test(await page.locator("main").innerText());
await page.getByRole("button", { name: /Open deep dive/i }).first().click();
await page.waitForURL("**/#/deep-dive", { timeout: 10000 });
check(
  "ideas: save project + open deep dive selects the project",
  savedProjectVisible && (await page.locator("main h1").innerText()).trim().length > 3,
);

/* ── J5: deep dive research + blueprint files ──────────────────────────────── */
await open(page, "#/deep-dive");
check("deep-dive: selected idea title renders", (await page.locator("main h1").innerText()).trim().length > 3);
await page.getByRole("button", { name: /Run deep research/i }).click();
await page.waitForSelector("text=/Template fallback research/i", { timeout: 30000 });
check("deep-dive: research dossier renders", /Market context/i.test(await page.locator("main").innerText()));

await page.getByRole("button", { name: /Generate all five/i }).first().click();
await page.waitForSelector("text=/All files generated/i", { timeout: 30000 });
check("deep-dive: 5 / 5 files generated", (await page.getByText("5 / 5 files").count()) === 1);

/* ── J6: documents preview, copy, download, ZIP, AGENTS.md ─────────────────── */
await open(page, "#/documents");
await page.waitForTimeout(400);
const docsText = await page.locator("main").innerText();
check("documents: 5 / 5 counter", /5 \/ 5/.test(docsText));
check(
  "documents: AGENTS.md handoff composed at 5/5",
  /AGENTS\.md — implementation handoff/i.test(docsText) && /Repository rules for coding agents/i.test(docsText),
);
check("documents: markdown preview rendered", (await page.locator("article.if-md").count()) >= 1);

await page.getByRole("button", { name: /^Copy$/ }).first().click();
await page.waitForTimeout(250);
check("documents: copy shows status feedback", /Copied/i.test(await page.locator("[role=status]").innerText().catch(() => "")));

const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 10000 }),
  page.getByRole("button", { name: /Download all \(ZIP\)/i }).click(),
]);
const zipPath = await download.path();
const zipBytes = zipPath ? fs.readFileSync(zipPath) : new Uint8Array();
const zipInfo = inspectZip(zipBytes);
check("documents: ZIP download is structurally valid", zipInfo.ok === true, zipInfo.error ?? `${zipBytes.length}B`);
check(
  "documents: ZIP holds 5 documents + AGENTS.md",
  zipInfo.ok === true && zipInfo.names.length === 6 && zipInfo.names.includes("AGENTS.md") && zipInfo.names.includes("PRD.md"),
  zipInfo.ok ? zipInfo.names.join(", ") : "",
);

// Failed regeneration must keep the previous version in the pack/handoff/ZIP.
const errorsBeforeSimulatedFailure = errors.length;
let failRegen = true;
await page.route("**/api/project-files/prd", async (route) => {
  if (failRegen && route.request().method() === "POST") {
    failRegen = false;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ ok: false, error: "internal_error", message: "Simulated failure." }),
    });
    return;
  }
  await route.continue();
});
const prdRow = page.locator("li", { hasText: "PRD.md" }).first();
await prdRow.getByRole("button", { name: /Regenerate/i }).click();
await page.waitForSelector("text=/Failed — showing previous version/i", { timeout: 15000 });
const afterFailure = await page.locator("main").innerText();
check("documents: failed regeneration still counts the previous version", /5 \/ 5/.test(afterFailure));
check("documents: failed regeneration keeps AGENTS.md handoff", /Repository rules for coding agents/i.test(afterFailure));
check("documents: failed regeneration keeps ZIP available", (await page.getByRole("button", { name: /Download all \(ZIP\)/i }).isEnabled()));
check("documents: preview still shows previous PRD", /Product requirements|PRD/i.test(await page.locator("article.if-md").first().innerText().catch(() => "")));
await page.unroute("**/api/project-files/prd");
// The browser console legitimately logs the simulated 500 — drop that expected entry.
errors.splice(
  errorsBeforeSimulatedFailure,
  errors.length - errorsBeforeSimulatedFailure,
  ...errors.slice(errorsBeforeSimulatedFailure).filter((message) => !/project-files\/prd|status of 500/i.test(message)),
);

/* ── J7: reload persistence ────────────────────────────────────────────────── */
await page.waitForTimeout(300);
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(400);
const reloadedDocs = await page.locator("main").innerText();
check("reload: documents survive reload", /5 \/ 5/.test(reloadedDocs));
check("reload: AGENTS.md visible without an empty placeholder", /Repository rules for coding agents/i.test(reloadedDocs));

await open(page, "#/deep-dive");
check("reload: selected idea survives reload", (await page.locator("main h1").innerText()).trim().length > 3);
check("reload: research dossier survives reload", /Market context/i.test(await page.locator("main").innerText()));

await open(page, "#/ideas");
check("reload: ideas survive reload", (await page.locator("article").count()) === 3);

/* ── Mobile sanity (390px) ─────────────────────────────────────────────────── */
await page.setViewportSize({ width: 390, height: 844 });
for (const hash of ["#/configure", "#/ideas", "#/deep-dive", "#/documents"]) {
  await open(page, hash);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`mobile 390: no horizontal scroll on ${hash}`, overflow <= 0, `overflow=${overflow}`);
}

check("console: no application errors during the full journey", errors.length === 0, errors.slice(0, 4).join(" | "));

await main.context.close();
await browser.close();

console.log(`\n${pass} passed, ${fail} failed`);
if (failures.length > 0) console.log("Failed: " + failures.join("; "));
process.exit(fail > 0 ? 1 : 0);
