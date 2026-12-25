import { chromium } from "playwright";

const BASE = process.env.SHOT_BASE ?? "http://localhost:5173";
const SERVER = process.env.AGENTATION_SERVER ?? "http://127.0.0.1:4747";
const COMMENT = "Setup check: tighten the hero heading leading to 1.02 and confirm the annotation reached the agent.";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + String(e)));
await page.goto(`${BASE}/#/atelier`, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);

const toolbar = page.locator("agentation-toolbar");
await toolbar.getByRole("button", { name: "Start feedback mode" }).click();
await page.waitForTimeout(500);

const heading = page.locator("h1").first();
const box = await heading.boundingBox();
await page.mouse.move(box.x + 40, box.y + 20);
await page.waitForTimeout(300);
await page.mouse.click(box.x + 40, box.y + 20);
await page.waitForTimeout(700);

const textarea = toolbar.locator("textarea").first();
await textarea.fill(COMMENT);
await page.waitForTimeout(300);
await toolbar.getByRole("button", { name: "Add", exact: true }).click();
await page.waitForTimeout(1500);
await page.screenshot({ path: "docs/redesign/v4/stitch/shots/agentation-marker.png" });

// Read back from the local agentation server exactly as an agent would.
const sessions = await (await fetch(`${SERVER}/sessions`)).json();
const list = Array.isArray(sessions) ? sessions : sessions.sessions ?? [];
const withAnnotations = [];
for (const s of list) {
  const full = await (await fetch(`${SERVER}/sessions/${s.id}/annotations`)).json();
  withAnnotations.push({
    sessionId: s.id,
    pageUrl: s.pageUrl ?? s.url ?? null,
    annotations: (full.annotations ?? full ?? []).map((a) => ({
      id: a.id,
      comment: a.comment ?? a.text ?? null,
      element: a.element,
      elementPath: a.elementPath,
      kind: a.kind,
      intent: a.intent,
      severity: a.severity,
      status: a.status,
    })),
  });
}
console.log(JSON.stringify({ server: SERVER, sessions: withAnnotations, errors }, null, 2));
await browser.close();
