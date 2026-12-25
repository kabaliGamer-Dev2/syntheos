const fs = require("node:fs");

const file = "src/pages/ConfigurePage.tsx";
let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

/* A. Centred hero, snapshot card removed */
const heroStart = src.indexOf('          <header className="hero-enter pb-10 border-b border-deep-forest/10">');
const journeyMarker = "            {/* Journey — same node language as the landing page */}";
const journeyIndex = src.indexOf(journeyMarker);
if (heroStart < 0 || journeyIndex < 0) {
  console.error("hero markers missing");
  process.exit(1);
}
const heroReplacement = `          <header className="hero-enter pb-10 border-b border-deep-forest/10">
            <div className="flex flex-col items-center text-center">
              <p className="inline-flex items-center gap-3 font-body text-[13px] text-muted-forest">
                <span className="inline-flex h-6 items-center rounded-full border border-deep-forest/12 bg-warm-white/70 px-2.5 font-label text-[11px] font-semibold text-deep-forest">
                  01 / 04
                </span>
                Configuration
              </p>

              <h1 className="mt-6 mx-auto max-w-[900px] text-balance font-display font-semibold text-[clamp(2.6rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.04em] text-deep-forest">
                Shape the brief. <span className="text-primary/85">Build the blueprint.</span>
              </h1>

              <p className="mt-6 mx-auto max-w-[620px] text-pretty font-body text-[17px] leading-[1.8] text-muted-ink sm:text-[18px]">
                Choose your stack, set the scope, and turn a rough direction into three ranked project ideas with a blueprint you can defend.
              </p>
            </div>

`;
src = src.slice(0, heroStart) + heroReplacement + src.slice(journeyIndex);

/* B. Remove the wizard bar, keep the two-column workbench */
const wizardStart = src.indexOf("            {/* STEP WIZARD */}");
const gridMarker = '            <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">';
const gridIndex = src.indexOf(gridMarker);
if (wizardStart < 0 || gridIndex < 0) {
  console.error("wizard markers missing");
  process.exit(1);
}
src = src.slice(0, wizardStart) + '            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">' + src.slice(gridIndex + gridMarker.length);

/* C. Editorial spec column instead of the boxed card */
const asideStart = src.indexOf("            {/* RIGHT — brief manifest */}");
const asideEndMarker = "            </aside>";
const asideEnd = src.indexOf(asideEndMarker, asideStart);
if (asideStart < 0 || asideEnd < 0) {
  console.error("aside markers missing");
  process.exit(1);
}

const asideReplacement = `            {/* RIGHT — brief spec */}
            <aside className="self-start lg:sticky lg:top-[88px] lg:border-l lg:border-deep-forest/10 lg:pl-6">
              <div className="flex flex-col">
                <div className="flex items-start justify-between gap-4 border-b border-deep-forest/10 pb-4">
                  <div>
                    <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.01em] text-deep-forest">
                      Your blueprint
                    </h2>
                    <p className="mt-1 font-body text-[12.5px] text-muted-ink">
                      {selectedTech.length} technologies · {profile.duration_weeks}-week plan
                    </p>
                  </div>
                  <span className="font-label text-[12px] tabular-nums text-muted-forest">
                    {STEPS.findIndex((step) => step.id === activeStep) + 1} / {STEPS.length}
                  </span>
                </div>

                <div className="border-b border-deep-forest/10 py-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedTech.length > 0 ? (
                      selectedTech.map((tech) => (
                        <span
                          key={tech.id}
                          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-deep-forest/10 bg-warm-white/70 px-2.5 font-label text-[11px] text-deep-forest"
                          title={tech.name}
                        >
                          <TechLogo id={tech.id} className="w-3.5 h-3.5" />
                          {tech.name}
                        </span>
                      ))
                    ) : (
                      <span className="font-body text-[13px] text-muted-forest">No technologies selected yet</span>
                    )}
                  </div>
                </div>

                <dl className="divide-y divide-deep-forest/8">
                  {[
                    { label: "Time", value: configure.timeline },
                    { label: "Difficulty", value: configure.difficulty },
                    { label: "Format", value: configure.format.replace("Team (2–4)", "Team 2–4") },
                    { label: "Domain", value: configure.domain },
                    { label: "Shape", value: configure.appType },
                  ].map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
                      <dt className="font-body text-[12.5px] text-muted-forest">{row.label}</dt>
                      <dd className="max-w-[62%] text-right font-body text-[13px] leading-5 text-deep-forest">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="flex items-center gap-2 border-t border-deep-forest/10 pt-3 font-label text-[11px] text-muted-forest">
                  <Icon name="cpu" className="w-3.5 h-3.5 text-primary" strokeWidth={2} />
                  NVIDIA Nemotron · {profile.duration_weeks}-week plan
                </p>

                {stream.status === "error" && (
                  <p className="mt-4 flex items-start gap-space-2 rounded-lg border border-error/20 bg-error-container/60 px-3.5 py-2.5 font-body text-[13px] leading-5 text-on-error-container">
                    <Icon name="alert-circle" className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
                    {stream.error}
                  </p>
                )}

                {stream.status === "streaming" ? (
                  <div className="mt-4 rounded-lg border border-deep-forest/10 bg-warm-white/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-label text-[13px] text-deep-forest">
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
                    <ul className="mt-3 space-y-1.5">
                      {[0, 1, 2].map((index) => {
                        const state = stream.slots[index];
                        return (
                          <li key={index} className="flex items-center justify-between gap-2 font-body text-[13px] text-muted-ink">
                            <span className="inline-flex items-center gap-3">
                              <span className="font-label text-[10px] tabular-nums text-muted-forest">0{index + 1}</span>
                              Idea {index + 1}
                            </span>
                            <span
                              className={
                                state === "ready"
                                  ? "font-label text-[11px] font-semibold text-primary"
                                  : state === "composing"
                                    ? "font-label text-[11px] text-on-surface-variant"
                                    : "font-label text-[11px] text-muted-forest/60"
                              }
                            >
                              {state}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={runGenerate}
                    disabled={streamBusy}
                    className="group mt-4 inline-flex h-12 w-full items-center justify-between rounded-lg bg-deep-forest pl-5 pr-2 font-label text-[14px] font-semibold text-warm-white shadow-[0_14px_30px_-16px_rgba(20,41,27,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary active:translate-y-0 active:scale-[0.99] disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:bg-deep-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon name="sparkles" className="w-4 h-4" strokeWidth={2} />
                      Synthesise three ideas
                    </span>
                    <span
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-deep-forest transition-transform duration-200 group-hover:translate-x-0.5"
                      style={{ backgroundColor: LIME }}
                    >
                      <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
                    </span>
                  </button>
                )}

                {generated && stream.status !== "streaming" && (
                  <a
                    href={PAGE_HASH.ideas}
                    onClick={(event) => onHashLink(event, navigate, "ideas")}
                    className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-deep-forest/20 font-label text-[13px] font-semibold text-deep-forest transition-all duration-200 hover:border-deep-forest/35 hover:bg-warm-white/70"
                  >
                    Open your three ideas
                    <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
                  </a>
                )}

                <p className="mt-3 font-body text-[11px] leading-5 text-muted-forest">
                  Stored in this tab only. Generation sends the brief to the local API and NVIDIA Nemotron.
                </p>
              </div>
            </aside>`;

src = src.slice(0, asideStart) + asideReplacement + src.slice(asideEnd + asideEndMarker.length);

fs.writeFileSync(file, src, "utf8");
console.log("centred hero, wizard removed, aside restyled");
