/**
 * SYNTH EOS — responsive layout audit for the five current routes.
 *
 * Checks, for six viewport widths and both empty (gated) and populated states:
 *   - the page never scrolls horizontally (document scrollWidth <= clientWidth)
 *   - visible interactive controls stay inside the viewport (unless they live in
 *     an intentional horizontal scroll container such as the mobile stage nav)
 *   - controls are not clipped by their own overflow box (label cut off)
 *   - every route renders a visible, non-empty heading
 *   - no route throws a runtime error while laying out
 *
 * Run against a deterministic no-key stack (see scripts/frontend-test.mjs):
 *   PORT=5099 NVIDIA_API_KEY= node server/index.mjs
 *   VITE_API_PROXY=http://localhost:5099 npx vite --port 5199
 *   npm run test:layout        (IF_BASE_URL overrides http://localhost:5199)
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.IF_BASE_URL ?? "http://localhost:5199";
const WIDTHS = [1440, 1280, 1024, 768, 390, 360];
const APP_VIEWS = [
  { hash: "#/configure", name: "configure" },
  { hash: "#/ideas", name: "ideas" },
  { hash: "#/deep-dive", name: "deep-dive" },
  { hash: "#/documents", name: "documents" },
];
const OUT_DIR = path.join(".design-review");
const OUT_FILE = path.join(OUT_DIR, "layout-audit.json");

let pass = 0;
let fail = 0;
const failures = [];
function check(label, ok, detail = "") {
  if (ok) {
    pass += 1;
  } else {
    fail += 1;
    failures.push(`${label}${detail ? " — " + detail : ""}`);
  }
  if (!ok || process.env.VERBOSE) console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? " — " + detail : ""}`);
}

async function preflight() {
  const res = await fetch(`${BASE}/api/health`);
  const health = await res.json();
  if (health.llm_configured !== false) {
    console.log(`FAIL  preflight — ${BASE} has a live LLM key (llm_configured:true). Use the deterministic :5199 → :5099 stack.`);
    process.exit(1);
  }
}

async function auditPage(page, label) {
  const result = await page.evaluate(() => {
    const problems = [];
    const viewportWidth = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - viewportWidth;
    if (overflow > 1) problems.push(`page overflows horizontally by ${overflow}px`);

    const heading = document.querySelector("main h1, main h2");
    if (!heading || heading.getBoundingClientRect().width === 0) problems.push("no visible heading");

    const inHorizontalScroller = (element) => {
      let node = element.parentElement;
      while (node && node !== document.body) {
        const style = getComputedStyle(node);
        if (/(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1) return true;
        node = node.parentElement;
      }
      return false;
    };

    const controls = document.querySelectorAll(
      'a[href], button, input, textarea, select, [role="button"], [role="combobox"]',
    );
    let audited = 0;
    for (const element of controls) {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const visible =
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        Number(style.opacity) > 0;
      if (!visible) continue;
      // Visually hidden skip links etc. are intentionally 1px.
      if (element.classList.contains("sr-only") || element.closest(".sr-only")) continue;
      // The dev-only Agentation toolbar is fixed chrome, not product layout.
      if (element.closest('[class*="agentation" i], [id*="agentation" i]')) continue;
      audited += 1;
      if (!inHorizontalScroller(element)) {
        if (rect.left < -1 || rect.right > viewportWidth + 1) {
          const text = (element.textContent || element.getAttribute("aria-label") || element.tagName).trim().slice(0, 32);
          problems.push(`control out of viewport: "${text}" [${Math.round(rect.left)}..${Math.round(rect.right)}]`);
        }
      }
      // A control whose own *text* extends past its box hides its label
      // (scrollWidth alone is misleading when a decorative child is clipped).
      if (
        (element.tagName === "BUTTON" || element.tagName === "A") &&
        /(hidden|clip)/.test(style.overflowX) &&
        element.scrollWidth > element.clientWidth + 2 &&
        element.clientWidth > 0 &&
        (element.textContent || "").trim().length > 0
      ) {
        // Measure text nodes only — an empty decorative child (the clipped
        // circle on the Generate button) must not count as clipped text.
        const box = element.getBoundingClientRect();
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let textNode;
        while ((textNode = walker.nextNode())) {
          if ((textNode.nodeValue || "").trim().length > 0) textNodes.push(textNode);
        }
        const labelClipped = textNodes.some((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return Array.from(range.getClientRects()).some(
            (rect) => rect.width > 0 && (rect.right > box.right + 2 || rect.left < box.left - 2),
          );
        });
        if (labelClipped) {
          const text = (element.textContent || "").trim().slice(0, 32);
          problems.push(`clipped control label: "${text}" (${element.scrollWidth}>${element.clientWidth})`);
        }
      }
    }
    return { problems, audited };
  });
  check(`${label}: no layout problems (${result.audited} controls)`, result.problems.length === 0, result.problems.slice(0, 4).join("; "));
}

const browser = await chromium.launch();
await preflight();

/* ── Populate one session with deterministic fallback content ──────────────── */
const seedContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const seedPage = await seedContext.newPage();
await seedPage.goto(`${BASE}/#/configure`, { waitUntil: "networkidle" });
await seedPage.evaluate(() => sessionStorage.clear());
await seedPage.reload({ waitUntil: "networkidle" });
await seedPage.getByRole("button", { name: /^Python/ }).first().click();
await seedPage.getByRole("button", { name: /^React/ }).first().click();
await seedPage.locator('button[aria-label="Calibrate the build"]').first().click();
await seedPage.getByRole("button", { name: /Intermediate/ }).click();
await seedPage.getByRole("button", { name: /2–3 weeks/ }).click();
await seedPage.getByRole("button", { name: /^Individual/ }).click();
await seedPage.getByRole("button", { name: /^Basics/ }).click();
await seedPage.getByRole("combobox", { name: "Domain" }).click();
await seedPage.getByRole("option", { name: "Education & Study Tools" }).click();
await seedPage.getByRole("combobox", { name: "Project shape" }).click();
await seedPage.getByRole("option", { name: "Web Application" }).click();
await seedPage.locator('button[aria-label="Shape the brief"]').first().click();
await seedPage.getByRole("button", { name: /Automatic/ }).click();
await seedPage.getByRole("button", { name: /Synthesise three ideas/i }).click();
await seedPage.waitForURL("**/#/ideas", { timeout: 30000 });
await seedPage.waitForSelector("article", { timeout: 30000 });
await seedPage.getByRole("button", { name: /Placemark this project/i }).first().click();
await seedPage.evaluate(() => {
  window.location.hash = "#/deep-dive";
});
await seedPage.waitForTimeout(300);
await seedPage.getByRole("button", { name: /Run deep research/i }).click();
await seedPage.waitForSelector("text=/Template fallback research/i", { timeout: 30000 });
await seedPage.getByRole("button", { name: /Generate all five/i }).first().click();
await seedPage.waitForSelector("text=/All files generated/i", { timeout: 30000 });
await seedPage.waitForTimeout(400);
const snapshot = await seedPage.evaluate(() => sessionStorage.getItem("syntheos.atelier.v6"));
await seedContext.close();
check("seed: populated session snapshot captured", Boolean(snapshot) && snapshot.length > 1000);

/* ── Populated views × widths ──────────────────────────────────────────────── */
const report = { generatedAt: new Date().toISOString(), base: BASE, widths: WIDTHS, results: [] };
for (const width of WIDTHS) {
  const height = width < 1024 ? 844 : 900;
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript((value) => {
    try {
      window.sessionStorage.setItem("syntheos.atelier.v6", value);
    } catch {
      /* storage blocked — audit still runs on whatever renders */
    }
  }, snapshot);
  const page = await context.newPage();
  const runtimeErrors = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await auditPage(page, `${width}px landing`);

  for (const view of APP_VIEWS) {
    await page.goto(`${BASE}/${view.hash}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(350);
    await auditPage(page, `${width}px ${view.name}`);
  }
  check(`${width}px: no runtime errors`, runtimeErrors.length === 0, runtimeErrors.slice(0, 2).join("; "));
  report.results.push({ width, populated: true });
  await context.close();
}

/* ── Gated (empty) views on mobile + desktop ───────────────────────────────── */
for (const width of [1440, 390]) {
  const context = await browser.newContext({ viewport: { width, height: width < 1024 ? 844 : 900 } });
  const page = await context.newPage();
  for (const hash of ["#/ideas", "#/deep-dive", "#/documents"]) {
    await page.goto(`${BASE}/${hash}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
    await auditPage(page, `${width}px gated ${hash}`);
  }
  report.results.push({ width, populated: false });
  await context.close();
}

await browser.close();
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify({ ...report, failures }, null, 2));
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) console.log("Failed:\n  " + failures.join("\n  "));
console.log(`Report: ${OUT_FILE}`);
process.exit(fail > 0 ? 1 : 0);
