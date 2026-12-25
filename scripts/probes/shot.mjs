import { chromium } from "playwright";
import fs from "node:fs";

const OUT = "docs/redesign/v4/stitch/shots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.SHOT_BASE ?? "http://localhost:5173";

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

const targets = [
  ["atelier-1440", "#/atelier", 1440, false],
  ["guide-1440", "#/guide", 1440, false],
  ["settings-1440", "#/settings", 1440, false],
  ["atelier-390", "#/atelier", 390, true],
];

for (const [name, hash, width, full] of targets) {
  await page.setViewportSize({ width, height: width < 1024 ? 844 : 1000 });
  await page.goto(`${BASE}/${hash}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const facts = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    titleFont: getComputedStyle(document.querySelector("h1")).fontFamily,
    bodyFont: getComputedStyle(document.body).fontFamily,
    railWidth: document.querySelector(".if-rail")
      ? Math.round(document.querySelector(".if-rail").getBoundingClientRect().width)
      : null,
    activeEdge: (() => {
      const el = document.querySelector(".if-navitem--active");
      if (!el) return null;
      const s = getComputedStyle(el, "::after");
      return { left: s.left, width: s.width, bg: s.backgroundColor };
    })(),
    primaryBg: (() => {
      const el = document.querySelector(".if-btn--primary");
      return el ? getComputedStyle(el).backgroundColor : null;
    })(),
  }));
  console.log(name, JSON.stringify(facts));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
}

console.log("ERRORS:", errors.length ? errors.slice(0, 5).join(" | ") : "none");
await browser.close();
