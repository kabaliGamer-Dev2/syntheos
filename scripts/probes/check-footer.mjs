import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1707, height: 924 } });
await page.goto("http://localhost:5173/#/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const footer = await page.evaluate(() => {
  const node = document.querySelector("footer");
  if (!node) return null;
  const rect = node.getBoundingClientRect();
  return { top: Math.round(rect.top + window.scrollY), height: Math.round(rect.height) };
});

if (footer) {
  await page.evaluate((top) => window.scrollTo(0, top - 16), footer.top);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "docs/redesign/v5/shots/landing-footer.png", fullPage: false });
}

console.log(JSON.stringify({ footer, docHeight: await page.evaluate(() => document.documentElement.scrollHeight) }, null, 2));
await browser.close();
