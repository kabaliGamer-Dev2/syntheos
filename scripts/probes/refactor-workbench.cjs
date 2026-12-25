const fs = require("node:fs");

const file = "src/pages/ConfigurePage.tsx";
let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const startMarker = '<div id="workbench"';
const endMarker = '{/* ACTIVE STEP */}\n            <div className="flex min-w-0 flex-col gap-6">';
const start = src.indexOf(startMarker);
const end = src.indexOf(endMarker);
if (start < 0 || end < 0) {
  console.error("workbench markers not found", start, end);
  process.exit(1);
}

const replacement = `<div id="workbench" className="mt-8 scroll-mt-24">
            {/* STEP WIZARD */}
            <nav aria-label="Configuration steps">
              <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {STEPS.map((step, index) => {
                  const currentIndex = STEPS.findIndex((entry) => entry.id === activeStep);
                  const isActive = activeStep === step.id;
                  const isDone = index < currentIndex;
                  const summary =
                    step.id === "stack"
                      ? \`\${selectedTech.length} technologies\`
                      : step.id === "scope"
                        ? \`\${configure.timeline} · \${configure.difficulty}\`
                        : step.id === "focus"
                          ? \`\${configure.interests.length + configure.learning.length} signals\`
                          : configure.mode === "automatic"
                            ? "Automatic"
                            : "Customised";
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => setActiveStep(step.id)}
                        aria-pressed={isActive}
                        className={
                          "group flex h-full w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " +
                          (isActive
                            ? "border-primary/40 bg-warm-white shadow-[0_18px_40px_-32px_rgba(20,41,27,0.5)]"
                            : "border-deep-forest/10 bg-warm-white/45 hover:border-deep-forest/25 hover:bg-warm-white/80")
                        }
                      >
                        <span
                          className={
                            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-label text-[11px] font-semibold tabular-nums transition-colors " +
                            (isActive
                              ? "border-primary bg-primary text-warm-white"
                              : isDone
                                ? "border-primary/25 bg-primary/10 text-primary"
                                : "border-deep-forest/15 bg-warm-white text-muted-forest")
                          }
                        >
                          {isDone && !isActive ? (
                            <Icon name="check" className="w-3.5 h-3.5" strokeWidth={2.5} />
                          ) : (
                            step.n
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-label text-[13px] font-semibold leading-tight text-deep-forest">
                            {step.title}
                          </span>
                          <span className="mt-0.5 block truncate font-body text-[11.5px] leading-4 text-muted-forest">
                            {summary}
                          </span>
                        </span>
                        {isActive && (
                          <span
                            className="ml-auto mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: LIME }}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-3 h-px w-full bg-deep-forest/10" aria-hidden="true">
                <div
                  className="h-px bg-deep-forest/50 transition-[width] duration-300 ease-out"
                  style={{ width: \`\${((STEPS.findIndex((step) => step.id === activeStep) + 1) / STEPS.length) * 100}%\` }}
                />
              </div>
            </nav>

            <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
              {/* ACTIVE STEP */}
              <div className="flex min-w-0 flex-col gap-5">`;

src = src.slice(0, start) + replacement + src.slice(end + endMarker.length);

// Close the new inner grid after the aside.
src = src.replace("            </aside>\n          </div>\n        </div>", "            </aside>\n            </div>\n          </div>\n        </div>");

// Compact the panel rhythm.
src = src.replace('px-6 sm:px-7 pt-6 pb-5 border-b', 'px-5 pt-5 pb-4 border-b');
src = src.replace('<div className="px-6 sm:px-7 py-6">{children}</div>', '<div className="px-5 py-5">{children}</div>');
src = src.replace('min-h-[82px] items-center gap-4 rounded-xl border', 'min-h-[72px] items-center gap-3.5 rounded-xl border');
src = src.replace('px-4 py-3 text-left transition-all duration-200 ease-out', 'px-3.5 py-2.5 text-left transition-all duration-200 ease-out');
src = src.replace('inline-flex h-11 w-11 items-center justify-center rounded-xl bg-warm-white shadow-[0_1px_2px_rgba(20,41,27,0.06)] shrink-0', 'inline-flex h-10 w-10 items-center justify-center rounded-lg bg-warm-white shadow-[0_1px_2px_rgba(20,41,27,0.06)] shrink-0');
src = src.replace('inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface-container-low shrink-0', 'inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-low shrink-0');
src = src.replace('grid grid-cols-1 sm:grid-cols-2 gap-3">\n                    {filteredTech', 'grid grid-cols-1 gap-2.5 sm:grid-cols-2">\n                    {filteredTech');
src = src.replace('rounded-xl border border-deep-forest/10 bg-[#EFEADF]/60 p-4', 'rounded-xl border border-deep-forest/10 bg-[#EFEADF]/60 p-3.5');
src = src.replace('rounded-2xl border border-deep-forest/10 bg-[#FCFAF4]/90 p-6 shadow-[0_20px_50px_-40px_rgba(20,41,27,0.45)]', 'rounded-2xl border border-deep-forest/10 bg-[#FCFAF4]/90 p-5 shadow-[0_20px_50px_-40px_rgba(20,41,27,0.45)]');

// Compact the hero spacing a touch.
src = src.replace('<header className="hero-enter pb-12 border-b border-deep-forest/10">', '<header className="hero-enter pb-10 border-b border-deep-forest/10">');
src = src.replace('<ol className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-2 max-w-[1000px] mx-auto">', '<ol className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-2 max-w-[1000px] mx-auto">');

fs.writeFileSync(file, src, "utf8");
console.log("workbench wizard refactor applied");
