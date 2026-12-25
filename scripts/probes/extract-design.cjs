const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, v) => {
  fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
  fs.writeFileSync(path.join(root, p), v, "utf8");
  console.log("wrote", p, v.length);
};

const configure = read("design/source/01-configure.html");
const landing = read("design/source/00-landing.html");

const styleBlocks = (html) => [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1].trim());
const configureStyles = styleBlocks(configure);
const landingStyles = styleBlocks(landing);
console.log("configure style blocks", configureStyles.length, "landing", landingStyles.length);

// The first <style> block on the app pages is the shared design system CSS.
write("src/styles/design-base.css", configureStyles[0] + "\n");
// Landing has its own extended style block (design tokens + marketing effects).
write("src/styles/landing.css", landingStyles.join("\n\n") + "\n");

// Pull the Tailwind theme out of the shared <script id="tailwind-config"> block.
const configMatch = /globalThis\.tailwind\.config\s*=\s*(\{[\s\S]*?\n\})/.exec(configure);
if (!configMatch) throw new Error("tailwind config not found");
const configSource = configMatch[1];
write(
  "tailwind.config.cjs",
  `/** @type {import('tailwindcss').Config} */\nconst design = ${configSource};\n\nmodule.exports = {\n  ...design,\n  content: ["./index.html", "./src/**/*.{ts,tsx}"],\n};\n`,
);

// Sanity: the nav/stage markup used by every app page.
const headerMatch = /<header[\s\S]*?<\/header>/.exec(configure);
console.log("configure header length", headerMatch ? headerMatch[0].length : 0);
