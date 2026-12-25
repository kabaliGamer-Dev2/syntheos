import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

await page.getByRole("link", { name: /Calibrate the build/ }).first().click();
await page.waitForTimeout(700);
const scopeHeading = await page.evaluate(() => document.querySelector("#main-content h2")?.textContent?.trim() ?? null);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-scope-step.png", fullPage: false });

for (let index = 0; index < 2; index += 1) {
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.waitForTimeout(500);
}
const briefHeading = await page.evaluate(() => document.querySelector("#main-content h2")?.textContent?.trim() ?? null);
await page.getByRole("button", { name: /Customised brief/ }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-brief-step.png", fullPage: false });

// Hero journey switches steps.
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.getByRole("link", { name: /Set focus areas/ }).first().click();
await page.waitForTimeout(900);
const focusHeading = await page.evaluate(() => document.querySelector("#main-content h2")?.textContent?.trim() ?? null);

// Back behaviour.
await page.getByRole("button", { name: /^Back/ }).click();
await page.waitForTimeout(500);
const backHeading = await page.evaluate(() => document.querySelector("#main-content h2")?.textContent?.trim() ?? null);

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await mobile.waitForTimeout(800);
const mobileOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
await mobile.screenshot({ path: "docs/redesign/v5/shots/configure-390.png", fullPage: false });

await browser.close();
console.log(JSON.stringify({ scopeHeading, briefHeading, focusHeading, backHeading, mobileOverflow, errors }, null, 2));
