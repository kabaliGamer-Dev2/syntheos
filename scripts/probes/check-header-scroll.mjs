import { chromium } from "playwright";

const browser = await chromium.launch();
const results = {};

for (const pageName of ["configure", "landing"]) {
  const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
  await page.goto(`http://localhost:5173/#/${pageName === "landing" ? "" : pageName}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);

  const read = () =>
    page.evaluate(() => {
      const header = document.querySelector("header");
      const rect = header?.getBoundingClientRect();
      return {
        top: rect ? Math.round(rect.top) : null,
        height: rect ? Math.round(rect.height) : null,
        position: header ? getComputedStyle(header).position : null,
        transform: header ? getComputedStyle(header).transform : null,
        scrollY: Math.round(window.scrollY),
      };
    });

  const atTop = await read();

  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(600);
  const afterDown = await read();

  await page.evaluate(() => window.scrollTo(0, 520));
  await page.waitForTimeout(600);
  const afterUp = await read();

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `docs/redesign/v5/shots/${pageName}-header-top.png`, fullPage: false });

  results[pageName] = { atTop, afterDown, afterUp };
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
