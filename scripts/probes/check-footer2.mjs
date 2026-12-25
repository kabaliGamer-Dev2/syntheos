import { chromium } from "playwright";

const browser = await chromium.launch();
const results = [];

for (const [name, width, height] of [
  ["1536", 1536, 831],
  ["390", 390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto("http://localhost:5173/#/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);

  const facts = await page.evaluate(() => {
    const footer = document.querySelector("footer");
    if (!footer) return null;
    const columns = [...footer.querySelectorAll(":scope > div > div.grid > div")];
    const clipped = columns
      .map((node) => ({
        text: (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32),
        scroll: node.scrollWidth,
        client: node.clientWidth,
      }))
      .filter((item) => item.scroll > item.client + 1);
    const buttons = [...footer.querySelectorAll("a")].map((node) => ({
      text: node.textContent?.replace(/\s+/g, " ").trim().slice(0, 24),
      scroll: node.scrollWidth,
      client: node.clientWidth,
    }));
    return {
      footerHeight: Math.round(footer.getBoundingClientRect().height),
      documentHeight: document.documentElement.scrollHeight,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      clippedColumns: clipped,
      clippedButtons: buttons.filter((item) => item.scroll > item.client + 1),
    };
  });

  if (width === 1536) {
    const footerTop = await page.evaluate(() => {
      const footer = document.querySelector("footer");
      return footer ? Math.round(footer.getBoundingClientRect().top + window.scrollY) : 0;
    });
    await page.evaluate((top) => window.scrollTo(0, top - 12), footerTop);
    await page.waitForTimeout(500);
    await page.screenshot({ path: "docs/redesign/v5/shots/footer-1536.png", fullPage: false });
  }

  results.push({ name, facts });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
