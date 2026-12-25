import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

const info = await page.evaluate(() => {
  const aside = document.querySelector("aside");
  if (!aside) return null;
  const panel = aside.firstElementChild;
  const rect = panel.getBoundingClientRect();
  const cs = getComputedStyle(panel);
  return {
    rect: { x: Math.round(rect.x), right: Math.round(rect.right), width: Math.round(rect.width) },
    background: cs.backgroundColor,
    border: cs.borderColor,
    borderRadius: cs.borderRadius,
    shadow: cs.boxShadow.slice(0, 80),
    overflow: getComputedStyle(aside).overflow,
  };
});

console.log(JSON.stringify(info, null, 2));
await page.screenshot({
  path: "docs/redesign/v5/shots/configure-aside.png",
  clip: { x: 930, y: 240, width: 470, height: 520 },
});
await browser.close();
