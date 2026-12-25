import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

const before = await page.evaluate(() => ({
  summaryStack: [...document.querySelectorAll("aside dd")][0]?.textContent?.trim() ?? null,
  tiles: document.querySelectorAll('main button[aria-pressed]').length,
}));

// Toggle a technology off and on.
await page.getByRole("button", { name: "Clear all" }).click();
await page.waitForTimeout(250);
const cleared = await page.evaluate(() => ({
  summaryStack: [...document.querySelectorAll("aside dd")][0]?.textContent?.trim() ?? null,
  selectedCount: document.querySelectorAll('main button[aria-pressed="true"]').length,
}));

const python = page.getByRole("button", { name: /Python APIs, data/ }).first();
await python.click();
await page.waitForTimeout(200);

// Filter categories.
await page.getByRole("button", { name: "Frontend" }).click();
await page.waitForTimeout(200);
const frontendCount = await page.evaluate(
  () => [...document.querySelectorAll("main button[aria-pressed]")].filter((node) => node.textContent?.includes("React") || node.textContent?.includes("Next.js") || node.textContent?.includes("Tailwind")).length,
);

// Custom tech.
await page.getByLabel("Custom technology name").fill("Rust");
await page.getByRole("button", { name: "Add", exact: true }).click();
await page.waitForTimeout(250);
const afterCustom = await page.evaluate(() => ({
  summaryStack: [...document.querySelectorAll("aside dd")][0]?.textContent?.trim() ?? null,
}));

// Customised mode reveals the brief fields.
await page.getByRole("button", { name: /Customised brief/ }).click();
await page.waitForTimeout(250);
const customFields = await page.evaluate(
  () => [...document.querySelectorAll("main input[type=text]")].filter((node) => node.getAttribute("placeholder")?.startsWith("e.g.")).length,
);

await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-interactions.png", fullPage: false });

// Exercise the live generation error path (API may be offline).
await page.evaluate(() => window.scrollTo(0, 0));
await page.getByRole("button", { name: /Synthesise three ideas/ }).click();
await page.waitForTimeout(2500);
const streamState = await page.evaluate(() => {
  const aside = document.querySelector("aside");
  return {
    hasCancel: Boolean(aside?.querySelector("button")?.textContent?.includes("Cancel")),
    asideText: aside?.textContent?.replace(/\s+/g, " ").trim().slice(-220) ?? null,
  };
});
await page.screenshot({ path: "docs/redesign/v5/shots/configure-generating.png", fullPage: false });

await browser.close();
console.log(JSON.stringify({ before, cleared, frontendCount, afterCustom, customFields, streamState, errors }, null, 2));
