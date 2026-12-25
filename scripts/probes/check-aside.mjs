import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

const rects = await page.evaluate(() => {
  const pick = (selector) => {
    const node = document.querySelector(selector);
    if (!node) return null;
    const rect = node.getBoundingClientRect();
    return { x: Math.round(rect.x), width: Math.round(rect.width), right: Math.round(rect.right) };
  };
  const aside = document.querySelector("aside");
  const panel = aside?.firstElementChild;
  const panelRect = panel?.getBoundingClientRect();
  const dd = [...document.querySelectorAll("aside dd")].map((node) => {
    const rect = node.getBoundingClientRect();
    return { text: node.textContent?.slice(0, 24), right: Math.round(rect.right) };
  });
  return {
    container: pick("main .max-w-\\[1180px\\]"),
    grid: pick("main .grid"),
    aside: pick("aside"),
    panel: panelRect ? { x: Math.round(panelRect.x), right: Math.round(panelRect.right) } : null,
    values: dd,
    docWidth: document.documentElement.scrollWidth,
  };
});

console.log(JSON.stringify(rects, null, 2));
await browser.close();
