import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.APP_BASE ?? "http://localhost:5173";
const OUT = "docs/redesign/v5/shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];

for (const [name, width, height] of [
  ["v2-1536x831", 1536, 831],
  ["v2-1440x1000", 1440, 1000],
  ["v2-390", 390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  results.push({
    name,
    ...(await page.evaluate(() => ({
      documentHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      stackBottom: Math.round(document.getElementById("stack")?.getBoundingClientRect().bottom ?? 0),
      stackVisible: (() => {
        const node = document.getElementById("stack");
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      })(),
      header: (() => {
        const h = document.querySelector("header");
        return h ? getComputedStyle(h).backgroundColor : null;
      })(),
      cardLike: document.querySelectorAll("#hero .rounded-xl").length,
    }))),
    errors,
  });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
