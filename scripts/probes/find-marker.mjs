import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);

const matches = await page.evaluate(() => {
  const hasMt = (node) => (node.className?.toString?.() ?? "").includes("mt-space-4");
  const results = [];
  for (const node of document.querySelectorAll("#main-content *")) {
    if (!hasMt(node)) continue;
    const parent = node.parentElement;
    if (parent && hasMt(parent)) {
      results.push({
        tag: node.tagName,
        cls: node.className.toString().slice(0, 140),
        parentCls: parent.className.toString().slice(0, 120),
        text: (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120),
      });
    }
  }
  return results;
});

console.log(JSON.stringify(matches, null, 2));
await browser.close();
