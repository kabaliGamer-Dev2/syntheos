import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.APP_BASE ?? "http://localhost:5180";
const OUT = "docs/redesign/v5/shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];

for (const [name, width, height] of [
  ["landing-1440", 1440, 1000],
  ["landing-1024", 1024, 900],
  ["landing-390", 390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  results.push({
    name,
    ...(await page.evaluate(() => ({
      height: document.documentElement.scrollHeight,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      header: (() => {
        const header = document.querySelector("header");
        if (!header) return null;
        const style = getComputedStyle(header);
        return { position: style.position, background: style.backgroundColor, borderBottom: style.borderBottomWidth };
      })(),
      stackScrollable: (() => {
        const node = document.getElementById("stack")?.querySelector("[aria-label]");
        return node ? node.scrollWidth > node.clientWidth : null;
      })(),
      headline: document.querySelector("h1")?.textContent?.trim().replace(/\s+/g, " ").slice(0, 120),
    }))),
    errors,
  });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
