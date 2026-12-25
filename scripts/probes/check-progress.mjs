import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });

await page.route("**/api/generate/stream", async (route) => {
  // Hold the request so the streaming UI is visible, then fail it.
  await new Promise((resolve) => setTimeout(resolve, 9000));
  await route.abort("failed").catch(() => {});
});

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
await page.screenshot({ path: "docs/redesign/v5/shots/configure-panel.png", fullPage: false });

await page.getByRole("button", { name: /Synthesise three ideas/ }).click();
await page.waitForTimeout(1400);

const bars = await page.evaluate(() =>
  [...document.querySelectorAll('[role="progressbar"]')].map((node) => ({
    label: node.getAttribute("aria-label"),
    value: node.getAttribute("aria-valuenow"),
    width: node.firstElementChild ? getComputedStyle(node.firstElementChild).width : null,
    track: node.getBoundingClientRect().width,
  })),
);

await page.screenshot({ path: "docs/redesign/v5/shots/configure-progress.png", fullPage: false });
await browser.close();
console.log(JSON.stringify({ bars }, null, 2));
