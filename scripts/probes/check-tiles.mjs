import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

const info = await page.evaluate(() => {
  const tiles = [...document.querySelectorAll("#main-content button")].filter((node) =>
    node.textContent?.includes("APIs, data & automation"),
  );
  const tile = tiles[0];
  if (!tile) return { error: "tile not found" };
  const rect = tile.getBoundingClientRect();
  const name = tile.querySelector("span span");
  const cs = name ? getComputedStyle(name) : null;
  const aside = document.querySelector("aside > div");
  const asideCs = aside ? getComputedStyle(aside) : null;
  return {
    tile: { width: Math.round(rect.width), height: Math.round(rect.height) },
    nameColor: cs?.color ?? null,
    nameFontSize: cs?.fontSize ?? null,
    tileOverflow: tile.scrollHeight > tile.clientHeight + 1,
    asidePadding: asideCs ? { top: asideCs.paddingTop, right: asideCs.paddingRight } : null,
  };
});

console.log(JSON.stringify(info, null, 2));
await page.screenshot({
  path: "docs/redesign/v5/shots/configure-tiles.png",
  clip: { x: 220, y: 470, width: 740, height: 380 },
});
await browser.close();
