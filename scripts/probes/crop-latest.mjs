import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.APP_BASE ?? "http://localhost:5173";
const OUT = "docs/redesign/v5/shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const badges = await page.evaluate(() => {
  const hero = document.getElementById("hero");
  if (!hero) return null;
  const row = [...hero.querySelectorAll("div")].find((node) => {
    const text = node.textContent ?? "";
    return text.includes("Botanical Digital Atelier") && text.includes("Skip") === false && node.children.length === 2;
  });
  const deliverables = [...hero.querySelectorAll("ol")][0];
  return {
    badgesRect: row ? (() => { const r = row.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })() : null,
    deliverablesRect: deliverables ? (() => { const r = deliverables.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })() : null,
    deliverablesIcons: deliverables ? deliverables.querySelectorAll("svg").length : 0,
    badgeText: row?.textContent?.replace(/\s+/g, " ").trim() ?? null,
  };
});

if (badges?.badgesRect) {
  const pad = 14;
  await page.screenshot({
    path: `${OUT}/badges.png`,
    clip: {
      x: Math.max(0, badges.badgesRect.x - pad),
      y: Math.max(0, badges.badgesRect.y - pad),
      width: Math.min(1536, badges.badgesRect.width + pad * 2),
      height: badges.badgesRect.height + pad * 2,
    },
  });
}
if (badges?.deliverablesRect) {
  const pad = 18;
  await page.screenshot({
    path: `${OUT}/deliverables.png`,
    clip: {
      x: Math.max(0, badges.deliverablesRect.x - pad),
      y: Math.max(0, badges.deliverablesRect.y - pad - 40),
      width: Math.min(1536, badges.deliverablesRect.width + pad * 2),
      height: badges.deliverablesRect.height + pad * 2 + 40,
    },
  });
}

await browser.close();
console.log(JSON.stringify(badges, null, 2));
