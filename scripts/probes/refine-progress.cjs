const fs = require("node:fs");

const file = "src/pages/ConfigurePage.tsx";
let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

/* A. Solid creamy panel instead of the transparent column */
src = src.replace(
  '<aside className="self-start lg:sticky lg:top-[88px] lg:border-l lg:border-deep-forest/10 lg:pl-6">\n              <div className="flex flex-col">',
  '<aside className="self-start lg:sticky lg:top-[88px]">\n              <div className="flex flex-col rounded-xl border border-deep-forest/12 bg-warm-white p-5 shadow-[0_24px_60px_-52px_rgba(20,41,27,0.5)]">',
);

/* B. Creamy chips on the solid panel */
src = src.replace(
  'className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-deep-forest/10 bg-warm-white/70 px-2.5 font-label text-[11px] text-deep-forest"',
  'className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-deep-forest/12 bg-pale-sage/60 px-2.5 font-label text-[11px] text-deep-forest"',
);

/* C. Generation progress: percentage bars per idea */
const startMarker = '                {stream.status === "streaming" ? (\n                  <div className="mt-4 rounded-lg border border-deep-forest/10 bg-warm-white/60 p-3.5">';
const endMarker = '                ) : (\n                  <button\n                    type="button"\n                    onClick={runGenerate}';
const start = src.indexOf(startMarker);
const end = src.indexOf(endMarker);
if (start < 0 || end < 0) {
  console.error("stream block markers missing", start, end);
  process.exit(1);
}

const block = `                {stream.status === "streaming" ? (
                  <div className="mt-4 rounded-xl border border-deep-forest/12 bg-pale-sage/35 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-label text-[12.5px] font-semibold text-deep-forest">
                        <Icon name="loader-2" className="w-4 h-4 animate-spin text-primary" strokeWidth={2} />
                        {stream.phaseLabel || "Composing the brief"}
                      </span>
                      <button
                        type="button"
                        onClick={cancelGenerate}
                        className="font-label text-[11px] text-muted-forest underline-offset-4 transition-colors hover:text-deep-forest hover:underline"
                      >
                        Cancel
                      </button>
                    </div>

                    <ul className="mt-4 space-y-3">
                      {[0, 1, 2].map((index) => {
                        const state = stream.slots[index];
                        const pct =
                          state === "ready"
                            ? 100
                            : state === "composing"
                              ? Math.min(94, 18 + Math.round(stream.contentChars * 0.05))
                              : 0;
                        return (
                          <li key={index}>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="inline-flex items-baseline gap-2 font-body text-[12.5px] text-deep-forest">
                                <span className="font-label text-[10px] tabular-nums text-muted-forest">
                                  0{index + 1}
                                </span>
                                Idea {index + 1}
                              </span>
                              <span className="font-label text-[11px] font-semibold tabular-nums text-deep-forest">
                                {pct}%
                              </span>
                            </div>
                            <div
                              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-deep-forest/10"
                              role="progressbar"
                              aria-label={\`Idea \${index + 1} progress\`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={pct}
                            >
                              <div
                                className="h-full rounded-full transition-[width] duration-500 ease-out"
                                style={{ width: \`\${pct}%\`, backgroundColor: LIME }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
`;

src = src.slice(0, start) + block + src.slice(end);
fs.writeFileSync(file, src, "utf8");
console.log("solid brief panel + percentage progress applied");
