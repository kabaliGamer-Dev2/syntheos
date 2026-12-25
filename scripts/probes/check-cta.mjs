import { chromium } from "playwright";
import os from "node:os";
import path from "node:path";

const out = (name) => path.join(os.tmpdir(), name);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

await page.goto("http://localhost:5173/#/", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

const link = page.getByRole("link", { name: /Open Studio/ }).first();
const read = () =>
  page.evaluate(() => {
    const a = [...document.querySelectorAll("header a")].find((node) => node.textContent?.includes("Open Studio"));
    if (!a) return null;
    const flood = a.querySelector("span.origin-right");
    const text = [...a.querySelectorAll("span")].find((node) => node.textContent?.trim() === "Open Studio");
    const arrow = a.querySelector("svg");
    return {
      floodTransform: flood ? getComputedStyle(flood).transform : null,
      floodBg: flood ? getComputedStyle(flood).backgroundColor : null,
      textColor: text ? getComputedStyle(text).color : null,
      arrowTransform: arrow ? getComputedStyle(arrow).transform : null,
      arrowColor: arrow ? getComputedStyle(arrow).color : null,
      sheenAnimation: a.querySelector(".cta-sheen") ? getComputedStyle(a.querySelector(".cta-sheen")).animationName : null,
      rect: (() => { const r = a.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })(),
    };
  });

const rest = await read();
await page.screenshot({ path: out("cta-rest.png"), clip: { x: 1150, y: 0, width: 386, height: 80 } });

const box = link ? await link.boundingBox() : null;
if (box) {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(420);
  await page.screenshot({ path: out("cta-hover.png"), clip: { x: 1150, y: 0, width: 386, height: 80 } });
}
const hovered = await read();
await page.mouse.move(10, 400);

const facts = await page.evaluate(() => ({
  stackBottom: (() => { const s = document.querySelector('[aria-label="Supported technologies"]'); return s ? Math.round(s.getBoundingClientRect().bottom + window.scrollY) : null; })(),
  documentHeight: document.documentElement.scrollHeight,
  overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
}));

await browser.close();
console.log(JSON.stringify({ rest, hovered, facts, errors, shots: [out("cta-rest.png"), out("cta-hover.png")] }, null, 2));
