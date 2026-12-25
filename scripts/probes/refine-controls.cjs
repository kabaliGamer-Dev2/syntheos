const fs = require("node:fs");

const file = "src/pages/ConfigurePage.tsx";
let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

/* Step helpers */
src = src.replace(
  "  const streamBusy = stream.status === \"streaming\" || busy;",
  `  const streamBusy = stream.status === "streaming" || busy;
  const stepIndex = STEPS.findIndex((step) => step.id === activeStep);
  const prevStep = stepIndex > 0 ? STEPS[stepIndex - 1] : null;
  const nextStep = stepIndex < STEPS.length - 1 ? STEPS[stepIndex + 1] : null;`,
);

/* A+B. Editorial composer line + stack shelf (no boxed containers) */
const aStart = src.indexOf("                  {/* custom tech form */}");
const bEnd = src.indexOf("                  {/* tech grid */}");
if (aStart < 0 || bEnd < 0) {
  console.error("composer/tray markers missing");
  process.exit(1);
}
const composer = `                  {/* custom tech composer — an editorial form line, not a boxed card */}
                  <div
                    className="grid transition-all duration-300 ease-out"
                    style={{ gridTemplateRows: customOpen ? "1fr" : "0fr", opacity: customOpen ? 1 : 0 }}
                  >
                    <div className="overflow-hidden">
                      <div className="flex flex-col gap-3 border-y border-deep-forest/15 py-3 sm:flex-row sm:items-center sm:gap-4">
                        <div className="flex flex-1 items-center gap-2.5">
                          <Icon name="plus" className="w-4 h-4 shrink-0 text-primary" strokeWidth={2.25} />
                          <input
                            type="text"
                            value={customName}
                            onChange={(event) => setCustomName(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                addCustomTech();
                              }
                            }}
                            placeholder="Type a technology — Rust, Supabase, Three.js…"
                            aria-label="Custom technology name"
                            className="h-8 w-full bg-transparent font-body text-[13.5px] text-deep-forest placeholder:text-muted-forest/55 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-3 sm:justify-end">
                          <label className="flex items-center gap-1.5 border-l border-deep-forest/12 pl-3">
                            <span className="font-body text-[12px] text-muted-forest">as</span>
                            <span className="relative inline-flex items-center">
                              <select
                                value={customCategory}
                                onChange={(event) => setCustomCategory(event.target.value)}
                                aria-label="Custom technology category"
                                className="h-8 appearance-none bg-transparent pr-5 font-body text-[12.5px] text-deep-forest focus:outline-none"
                              >
                                {TECH_CATEGORIES.filter((entry) => entry.id !== "all").map((entry) => (
                                  <option key={entry.id} value={entry.id}>
                                    {entry.label}
                                  </option>
                                ))}
                              </select>
                              <Icon
                                name="chevron-down"
                                className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-forest"
                                strokeWidth={2}
                              />
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={addCustomTech}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-deep-forest px-3.5 font-label text-[11.5px] font-semibold text-warm-white transition-colors duration-200 hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            Add
                            <Icon name="arrow-right" className="w-3 h-3" strokeWidth={2.25} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* selected stack — a shelf of loaded technologies */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-body text-[12.5px] text-muted-forest">
                        {selectedTech.length > 0
                          ? \`\${selectedTech.length} in your stack\`
                          : "Your stack"}
                      </span>
                      {selectedTech.length > 0 && (
                        <button
                          type="button"
                          onClick={() => updateConfigure({ tech: [], customTech: [] })}
                          className="font-label text-[11px] text-muted-forest underline-offset-4 transition-colors hover:text-deep-forest hover:underline"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedTech.length > 0 ? (
                        selectedTech.map((tech) => (
                          <span
                            key={tech.id}
                            className="group/chip inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-deep-forest/10 bg-pale-sage/45 pl-1.5 pr-1.5 font-label text-[12px] text-deep-forest transition-colors duration-200 hover:border-deep-forest/25 hover:bg-pale-sage/70"
                          >
                            <span className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-warm-white shrink-0">
                              <TechLogo id={tech.id} className="w-4 h-4" />
                            </span>
                            {tech.name}
                            <button
                              type="button"
                              aria-label={\`Remove \${tech.name}\`}
                              onClick={() => toggleTech(tech.id)}
                              className="inline-flex items-center justify-center w-5 h-5 rounded-full text-muted-forest transition-colors hover:bg-error/10 hover:text-error"
                            >
                              <Icon name="x" className="w-3.5 h-3.5" strokeWidth={2} />
                            </button>
                          </span>
                        ))
                      ) : (
                        <p className="font-body text-[13px] leading-6 text-muted-forest">
                          Nothing loaded yet — pick technologies below and they will appear here.
                        </p>
                      )}
                    </div>
                  </div>

`;
src = src.slice(0, aStart) + composer + src.slice(bEnd);

/* C. CTA — lime "generate" bar */
const ctaStart = src.indexOf("                  <button\n                    type=\"button\"\n                    onClick={runGenerate}");
const ctaEnd = src.indexOf("</button>", ctaStart);
if (ctaStart < 0 || ctaEnd < 0) {
  console.error("cta markers missing");
  process.exit(1);
}
const cta = `                  <button
                    type="button"
                    onClick={runGenerate}
                    disabled={streamBusy}
                    className="group relative mt-4 flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl bg-[#A3C962] px-4 py-3 text-left text-deep-forest transition-all duration-200 hover:bg-[#B2D377] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
                  >
                    <span className="relative z-10 min-w-0">
                      <span className="block font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-deep-forest/60">
                        Generate
                      </span>
                      <span className="mt-0.5 block font-display text-[16px] font-semibold leading-tight">
                        Synthesise three ideas
                      </span>
                    </span>
                    <span className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-deep-forest text-warm-white transition-transform duration-200 group-hover:translate-x-0.5">
                      <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full border border-deep-forest/10"
                    />
                  </button>`;
src = src.slice(0, ctaStart) + cta + src.slice(ctaEnd + "</button>".length);

/* D. Step navigation — previous/next cards with dot progress */
const navStart = src.indexOf("              {/* STEP NAVIGATION */}");
const navEnd = src.indexOf("            {/* RIGHT — brief spec */}");
if (navStart < 0 || navEnd < 0) {
  console.error("step nav markers missing");
  process.exit(1);
}
const nav = `              {/* STEP NAVIGATION */}
              <div className="flex items-center justify-between gap-3 border-t border-deep-forest/12 pt-4">
                <button
                  type="button"
                  onClick={() => prevStep && setActiveStep(prevStep.id)}
                  disabled={!prevStep}
                  className="group inline-flex items-center gap-2.5 rounded-lg py-1 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-deep-forest/15 text-deep-forest transition-colors duration-200 group-hover:border-deep-forest/35 group-hover:bg-warm-white">
                    <Icon name="arrow-left" className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                  <span className="hidden sm:block">
                    <span className="block font-body text-[10.5px] text-muted-forest">Back</span>
                    <span className="block font-label text-[12px] font-semibold text-deep-forest">
                      {prevStep?.title ?? "Start"}
                    </span>
                  </span>
                </button>

                <div className="flex items-center gap-1.5">
                  {STEPS.map((step) => {
                    const isCurrent = step.id === activeStep;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => setActiveStep(step.id)}
                        aria-label={step.title}
                        aria-current={isCurrent ? "step" : undefined}
                        className={
                          "h-1.5 rounded-full transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " +
                          (isCurrent
                            ? "w-6 bg-deep-forest"
                            : "w-1.5 bg-deep-forest/20 hover:bg-deep-forest/45")
                        }
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => nextStep && setActiveStep(nextStep.id)}
                  disabled={!nextStep}
                  className="group inline-flex items-center gap-2.5 rounded-lg py-1 text-right transition-opacity disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="hidden sm:block">
                    <span className="block font-body text-[10.5px] text-muted-forest">Next</span>
                    <span className="block font-label text-[12px] font-semibold text-deep-forest">
                      {nextStep?.title ?? "Done"}
                    </span>
                  </span>
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-deep-forest text-warm-white transition-transform duration-200 group-hover:translate-x-0.5">
                    <Icon name="arrow-right" className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                </button>
              </div>
            </div>

`;
src = src.slice(0, navStart) + nav + src.slice(navEnd);

fs.writeFileSync(file, src, "utf8");
console.log("composer, shelf, CTA and step navigator redesigned");
