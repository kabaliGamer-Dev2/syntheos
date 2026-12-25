import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text().slice(0, 180));
});
page.on("pageerror", (error) => errors.push(String(error).slice(0, 180)));

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const facts = await page.evaluate(() => ({
  title: document.title,
  documentHeight: document.documentElement.scrollHeight,
  overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
  heading: document.querySelector("main h1")?.textContent?.trim() ?? null,
  panels: document.querySelectorAll("main section").length,
  selectedTech: document.querySelectorAll('main button[aria-pressed="true"]').length,
  clipped: [...document.querySelectorAll("main button, main h1, main h2")].filter(
    (node) => node.scrollWidth > node.clientWidth + 1,
  ).length,
}));

await page.screenshot({ path: "docs/redesign/v5/shots/configure-top.png", fullPage: false });
await page.screenshot({ path: "docs/redesign/v5/shots/configure-full.png", fullPage: true });

// Scroll to the sticky brief panel for a second look.
await page.evaluate(() => window.scrollTo(0, 520));
await page.waitForTimeout(400);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-scrolled.png", fullPage: false });

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await mobile.waitForTimeout(1000);
const mobileFacts = await mobile.evaluate(() => ({
  overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
  documentHeight: document.documentElement.scrollHeight,
}));
await mobile.screenshot({ path: "docs/redesign/v5/shots/configure-390.png", fullPage: false });

await browser.close();
console.log(JSON.stringify({ facts, mobileFacts, errors }, null, 2));
