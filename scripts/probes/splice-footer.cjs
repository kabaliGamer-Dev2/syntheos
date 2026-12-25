const fs = require("node:fs");

const file = "src/pages/LandingPage.tsx";
const source = fs.readFileSync(file, "utf8");
const replacement = fs.readFileSync("scripts/probes/footer-new.txt", "utf8");

const startMarker = "      {/* ── Footer — closing chapter";
const start = source.indexOf(startMarker);
const endMarker = "      </footer>";
const end = source.indexOf(endMarker, start);
if (start < 0 || end < 0) {
  console.error("markers not found", start, end);
  process.exit(1);
}

const updated = source.slice(0, start) + replacement + source.slice(end + endMarker.length);
fs.writeFileSync(file, updated, "utf8");

// Drop the now-unused Magic UI footer imports.
let cleaned = fs.readFileSync(file, "utf8");
cleaned = cleaned.replace('import { BorderBeam } from "@/components/BorderBeam";\n', "");
cleaned = cleaned.replace('import { GridPattern } from "@/components/GridPattern";\n', "");
fs.writeFileSync(file, cleaned, "utf8");
console.log("footer replaced; imports cleaned");
