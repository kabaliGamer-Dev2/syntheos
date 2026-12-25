import { chromium } from "playwright";

const BASE = process.env.SHOT_BASE ?? "http://localhost:5173";
const browser = await chromium.launch();
const page = await browser.newPage();

// ── 1440: where does the height go? ────────────────────────────────────────
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(`${BASE}/#/atelier`, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
const tall = await page.evaluate(() => {
  const h = (sel) => {
    const el = document.querySelector(sel);
    return el ? Math.round(el.getBoundingClientRect().height) : null;
  };
  return {
    page: document.documentElement.scrollHeight,
    hero: h(".if-atelierhero"),
    index: h(".if-atelierindex"),
    sections: Array.from(document.querySelectorAll(".if-section")).map((s) => ({
      title: s.querySelector(".if-section__title")?.textContent?.trim().slice(0, 14),
      h: Math.round(s.getBoundingClientRect().height),
      pad: getComputedStyle(s).paddingBlock,
    })),
    frame: h(".if-atelier__frame"),
    runcard: h(".if-runcard"),
    genbar: h(".if-generatebar"),
    heroTitleFs: (() => {
      const el = document.querySelector(".if-atelierhero__title") || document.querySelector("h1");
      return el ? getComputedStyle(el).fontSize : null;
    })(),
  };
});
console.log("1440:", JSON.stringify(tall, null, 1));

// ── 390: what overflows horizontally? ──────────────────────────────────────
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/#/atelier`, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
const wide = await page.evaluate(() => {
  const inner = window.innerWidth;
  const out = [];
  document.querySelectorAll("body *").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0) return;
    if (r.right > inner + 1 || r.left < -1) {
      const cs = getComputedStyle(el);
      if (cs.position === "fixed") return;
      out.push({
        sel: `${el.tagName.toLowerCase()}.${String(el.className).split(" ").filter(Boolean).slice(0, 2).join(".")}`,
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width),
        ws: cs.whiteSpace,
        txt: (el.textContent ?? "").trim().slice(0, 30),
      });
    }
  });
  return { inner, scrollW: document.documentElement.scrollWidth, offenders: out.slice(0, 18) };
});
console.log("390:", JSON.stringify(wide, null, 1));

await browser.close();
