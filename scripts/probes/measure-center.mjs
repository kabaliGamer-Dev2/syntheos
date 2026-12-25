import { chromium } from "playwright";

const BASE = process.env.APP_BASE ?? "http://localhost:5173";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
const facts = await page.evaluate(() => {
  const center = (node) => {
    if (!node) return null;
    const r = node.getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), center: Math.round(r.left + r.width / 2) };
  };
  const stats = [...document.querySelectorAll("#hero div")].find(
    (node) => node.textContent?.trim().startsWith("16 stacks") && node.children.length <= 6 && node.textContent.trim().length < 60,
  );
  const buttons = document.querySelector("#hero a[href*='configure']")?.parentElement;
  const divider = document.querySelector("#hero .uppercase");
  return {
    pageCenter: Math.round(window.innerWidth / 2),
    buttons: center(buttons),
    stats: center(stats),
    dividerLabel: center(divider),
    process: center(document.getElementById("process")),
  };
});
await browser.close();
console.log(JSON.stringify(facts, null, 2));
