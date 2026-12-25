import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1536, height: 831 } });
const captured = [];

await page.route("**/api/**", async (route) => {
  const request = route.request();
  if (request.method() === "POST") {
    const body = request.postData() ?? "";
    captured.push({ url: request.url(), method: request.method(), body: body.slice(0, 600) });
    await route.abort("failed");
    return;
  }
  await route.continue();
});

await page.goto("http://localhost:5173/#/configure", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

await page.getByRole("button", { name: /Synthesise three ideas/ }).click();
await page.waitForTimeout(1800);

const state = await page.evaluate(() => {
  const aside = document.querySelector("aside");
  return {
    asideText: aside?.textContent?.replace(/\s+/g, " ").trim().slice(0, 400) ?? null,
    hasError: Boolean(aside?.textContent?.includes("Could not") || aside?.textContent?.includes("failed")),
    buttonBack: Boolean(aside?.textContent?.includes("Synthesise three ideas")),
  };
});

await page.screenshot({ path: "docs/redesign/v5/shots/configure-error.png", fullPage: false });
await browser.close();
console.log(JSON.stringify({ captured, state }, null, 2));
