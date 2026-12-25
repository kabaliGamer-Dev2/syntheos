import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

// Clear the stack, then re-add Python via the Real-logo tile.
await page.getByRole("button", { name: "Clear", exact: true }).click();
await page.waitForTimeout(250);
const cleared = await page.evaluate(
  () => document.querySelector("aside")?.textContent?.includes("No technologies yet") ?? false,
);
await page.locator("#main-content button", { hasText: "Python" }).first().click();
await page.waitForTimeout(200);

// Slide the difficulty segmented control to Advanced.
await page.getByRole("button", { name: /Advanced/ }).click();
await page.waitForTimeout(400);
const difficulty = await page.evaluate(
  () => [...document.querySelectorAll("aside dd")].map((node) => node.textContent?.trim()),
);
const indicator = await page.evaluate(() => {
  const indicatorNode = document.querySelector("fieldset .absolute.inset-y-1");
  return indicatorNode ? getComputedStyle(indicatorNode).transform : null;
});

// Open the custom tech drawer.
await page.getByRole("button", { name: /Custom tech/ }).click();
await page.waitForTimeout(400);
const drawer = await page.evaluate(() => {
  const heading = [...document.querySelectorAll("#main-content div")].find((node) =>
    node.className?.toString().includes("grid transition-all"),
  );
  return heading ? getComputedStyle(heading).gridTemplateRows : null;
});
await page.getByLabel("Custom technology name").fill("Rust");
await page.getByRole("button", { name: "Add", exact: true }).click();
await page.waitForTimeout(250);

// Switch to a customised brief and back.
await page.getByRole("button", { name: /Customised brief/ }).click();
await page.waitForTimeout(400);
const customMode = await page.evaluate(
  () => document.querySelectorAll("#main-content input[placeholder^='e.g.']").length,
);
await page.getByRole("button", { name: /^Automatic/ }).click();
await page.waitForTimeout(300);

const summary = await page.evaluate(() => {
  const aside = document.querySelector("aside");
  return aside?.textContent?.replace(/\s+/g, " ").trim().slice(0, 260) ?? null;
});

await page.screenshot({ path: "docs/redesign/v5/shots/configure-interactions.png", fullPage: false });
await browser.close();
console.log(JSON.stringify({ cleared, difficulty, indicator, drawer, customMode, summary, errors }, null, 2));
