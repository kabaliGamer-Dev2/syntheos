import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto("http://localhost:5173/#/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const shots = [
  { name: "btn-about", selector: "#about a[href*='configure']" },
  { name: "tiles", selector: "#about ul.grid.grid-cols-2.sm\\:grid-cols-4" },
];

for (const shot of shots) {
  const locator = page.locator(shot.selector).first();
  try {
    await locator.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const box = await locator.boundingBox();
    if (!box) continue;
    await page.screenshot({
      path: `docs/redesign/v5/shots/${shot.name}.png`,
      clip: { x: Math.max(0, box.x - 12), y: Math.max(0, box.y - 12), width: box.width + 24, height: box.height + 24 },
    });
    console.log(shot.name, "ok", Math.round(box.width), Math.round(box.height));
  } catch (error) {
    console.log(shot.name, "failed", String(error).slice(0, 120));
  }
}

const footerBtn = page.locator("footer a[href*='configure']").first();
await footerBtn.scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
const fbox = await footerBtn.boundingBox();
if (fbox) {
  await page.screenshot({
    path: "docs/redesign/v5/shots/btn-footer.png",
    clip: { x: Math.max(0, fbox.x - 12), y: Math.max(0, fbox.y - 12), width: fbox.width + 24, height: fbox.height + 24 },
  });
  console.log("btn-footer", Math.round(fbox.width), Math.round(fbox.height));
}

const overflow = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll("#about a[href*='configure'], footer a[href*='configure']")];
  return buttons.map((node) => ({
    text: node.textContent?.trim(),
    scrollWidth: node.scrollWidth,
    clientWidth: node.clientWidth,
    clipped: node.scrollWidth > node.clientWidth + 1,
  }));
});

console.log(JSON.stringify(overflow, null, 2));
await browser.close();
