const fs = require("node:fs");

const file = "src/pages/ConfigurePage.tsx";
let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const rail = `            {/* STEP RAIL */}
            <nav aria-label="Configuration steps" className="lg:sticky lg:top-24">
              <ol className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
                {STEPS.map((step) => {
                  const isActive = activeStep === step.id;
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
                    <li key={step.id} className="shrink-0 lg:w-full">
                      <button
                        type="button"
                        onClick={() => setActiveStep(step.id)}
                        aria-pressed={isActive}
                        className={
                          "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " +
                          (isActive
                            ? "bg-warm-white/80 text-deep-forest"
                            : "text-muted-forest hover:bg-warm-white/50 hover:text-deep-forest")
                        }
                      >
                        <span
                          className={
                            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-label text-[11px] font-semibold tabular-nums " +
                            (isActive
                              ? "bg-deep-forest text-warm-white"
                              : "bg-warm-white/70 text-muted-forest group-hover:text-deep-forest")
                          }
                        >
                          {step.n}
                        </span>
                        <span className="hidden min-w-0 lg:block">
                          <span className="block font-label text-[13px] font-semibold leading-tight">{step.title}</span>
                          <span className="mt-0.5 block truncate font-body text-[11.5px] leading-4 text-muted-forest">
                            {summary}
                          </span>
                        </span>
                        <span className="whitespace-nowrap font-label text-[12px] font-semibold lg:hidden">{step.label}</span>
                        {isActive && (
                          <span className="absolute left-0 top-2 bottom-2 hidden w-0.5 rounded-full bg-primary lg:block" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* ACTIVE STEP */}
            <div className="flex min-w-0 flex-col gap-6">
`;

const openPattern = /<div className="mt-10 grid grid-cols-1 lg:grid-cols-\[minmax\(0,1fr\)_360px\] gap-8 items-start">\n\s*\{\/\* LEFT — brief builder \*\/\}\n\s*<div className="flex flex-col gap-6">\n\s*<Panel\n\s*id="stack"/;
if (!openPattern.test(src)) {
  console.error("open block not found");
  process.exit(1);
}
src = src.replace(
  openPattern,
  `<div id="workbench" className="mt-10 grid grid-cols-1 lg:grid-cols-[216px_minmax(0,1fr)_330px] gap-6 items-start scroll-mt-24">\n${rail}              {activeStep === "stack" && (\n              <Panel\n                id="stack"`,
);

for (const id of ["scope", "focus", "brief"]) {
  const pattern = new RegExp(`(\\n\\s*)<Panel\\n(\\s*)id="${id}"`);
  if (!pattern.test(src)) {
    console.error(`panel ${id} not found`);
    process.exit(1);
  }
  src = src.replace(pattern, `$1)}\n\n$1{activeStep === "${id}" && (\n$1<Panel\n$2id="${id}"`);
}

const tailPattern = /<\/Panel>\n\s*<\/div>\n\n\s*\{\/\* RIGHT — brief manifest \*\/\}/;
if (!tailPattern.test(src)) {
  console.error("tail not found");
  process.exit(1);
}
const index = src.indexOf("brief");
const tail = `</Panel>
              )}

              {/* STEP NAVIGATION */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const current = STEPS.findIndex((step) => step.id === activeStep);
                    if (current > 0) setActiveStep(STEPS[current - 1].id);
                  }}
                  disabled={activeStep === "stack"}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-deep-forest/15 px-4 font-label text-[12px] font-semibold text-deep-forest transition-colors duration-200 hover:bg-warm-white/70 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="arrow-left" className="w-3.5 h-3.5" strokeWidth={2} />
                  Back
                </button>
                <span className="font-body text-[12.5px] text-muted-forest">
                  Step {STEPS.findIndex((step) => step.id === activeStep) + 1} of {STEPS.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const current = STEPS.findIndex((step) => step.id === activeStep);
                    if (current < STEPS.length - 1) setActiveStep(STEPS[current + 1].id);
                  }}
                  disabled={activeStep === "brief"}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-deep-forest px-4 font-label text-[12px] font-semibold text-warm-white transition-colors duration-200 hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Continue
                  <Icon name="arrow-right" className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* RIGHT — brief manifest */}`;
src = src.replace(tailPattern, tail);

fs.writeFileSync(file, src, "utf8");
console.log("configure workbench refactor applied");
