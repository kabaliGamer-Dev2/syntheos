import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 900 } });
await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

await page.getByRole("button", { name: /Customised brief/ }).click();
await page.waitForTimeout(500);
await page.getByRole("button", { name: /Offline field tool/ }).click();
await page.waitForTimeout(500);

const facts = await page.evaluate(() => ({
  presetPressed: [...document.querySelectorAll('main button[aria-pressed="true"]')].filter((node) =>
    node.textContent?.includes("Offline field tool"),
  ).length,
  problemValue: document.querySelector("input[placeholder^='e.g. Field biology']")?.value ?? null,
}));

const panel = page.locator("#main-content section").last();
await panel.scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-brief-presets.png", fullPage: false });
await browser.close();
console.log(JSON.stringify(facts, null, 2));
