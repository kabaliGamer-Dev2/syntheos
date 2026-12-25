import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto("http://localhost:5173/#/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

await page.screenshot({ path: "docs/redesign/v5/shots/landing-top.png", fullPage: false });

const about = await page.evaluate(() => {
  const node = document.getElementById("about");
  if (!node) return null;
  const rect = node.getBoundingClientRect();
  return { top: Math.round(rect.top + window.scrollY), height: Math.round(rect.height) };
});

if (about) {
  await page.evaluate((top) => window.scrollTo(0, top - 12), about.top);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "docs/redesign/v5/shots/landing-about.png", fullPage: false });
}

const checkColor = await page.evaluate(() => {
  const svg = document.querySelector("#about ul svg");
  return svg ? getComputedStyle(svg).color : null;
});

console.log(JSON.stringify({ about, checkColor }, null, 2));
await browser.close();
