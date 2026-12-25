import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error).slice(0, 160)));

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

const navTo = async (label) => {
  await page.getByRole("link", { name: label, exact: false }).first().click();
  await page.waitForTimeout(1200);
  return page.evaluate(() => Math.round(window.scrollY));
};

const stackTop = await navTo("02 Scope");
const focusTop = await navTo("03 Focus");

// Segmented choice updates the snapshot.
await page.getByRole("button", { name: /Advanced/ }).first().click();
await page.waitForTimeout(400);
const snapshot = await page.evaluate(() => {
  const card = document.querySelector("header + div, header");
  const text = document.body.textContent ?? "";
  return { hasAdvanced: text.includes("Advanced"), hasHard: text.includes("Hard") };
});

// Customised mode + template still functional.
await page.getByRole("button", { name: /Customised brief/ }).click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: /Offline field tool/ }).click();
await page.waitForTimeout(400);
const presetState = await page.evaluate(() => {
  const pressed = [...document.querySelectorAll('main button[aria-pressed="true"]')].filter((node) =>
    node.textContent?.includes("Offline field tool"),
  );
  const problemField = [...document.querySelectorAll("textarea")][0];
  return { active: pressed.length, problem: problemField?.value?.slice(0, 40) ?? null };
});

await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-final-top.png", fullPage: false });
await page.screenshot({ path: "docs/redesign/v5/shots/configure-final-full.png", fullPage: true });

await browser.close();
console.log(JSON.stringify({ stackTop, focusTop, snapshot, presetState, errors }, null, 2));
