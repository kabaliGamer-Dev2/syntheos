import { useEffect, useState } from "react";
import { useApp } from "@/app/store";
import { PAGE_HASH, onHashLink, useRoute } from "@/app/routes";
import type { DocKey } from "@/lib/docs";
import { bandLabel, difficultyLabel, weeksLabel } from "@/lib/format";
import { Icon } from "@/components/Icon";

const LIME = "#A3C962";

/** Content is deliverable once it exists and is not mid-regeneration. */
function isAvailable(entry: { status?: string; content?: string | null } | undefined): boolean {
  return Boolean(entry && entry.status !== "running" && entry.content && entry.content.trim().length > 0);
}

function DossierList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
        {title}
      </h3>
      <ul className="mt-2 space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2 font-body text-[13px] leading-6 text-deep-forest/90">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * DeepDivePage — the selected project's plan, deep research dossier and the
 * five blueprint files. Research feeds the document prompts; files are generated
 * one request per document and read/downloaded on the Documents page.
 */
export default function DeepDivePage() {
  const { navigate } = useRoute();
  const {
    generated,
    selectedIdea,
    research,
    runResearch,
    docs,
    docPlan,
    runDocs,
    docsRunning,
  } = useApp();

  const [elapsed, setElapsed] = useState(0);
  const researchingNow = research?.status === "running";
  useEffect(() => {
    if (!researchingNow) {
      setElapsed(0);
      return;
    }
    const startedAt = Date.now();
    setElapsed(0);
    const timer = window.setInterval(() => {
      setElapsed(Math.round((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [researchingNow]);

  if (!generated || !selectedIdea) return null;

  const plan = docPlan.length > 0 ? docPlan : [];
  const doneCount = plan.filter((spec) => isAvailable(docs[spec.key])).length;
  const missingKeys = plan
    .filter((spec) => !isAvailable(docs[spec.key]))
    .map((spec) => spec.key as DocKey);
  // Keep showing the last completed dossier while a re-run is in flight or after it fails.
  const dossier = research?.dossier ?? null;
  const researching = research?.status === "running";

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 w-full focus:outline-none">
      <div className="w-full max-w-[1280px] mx-auto px-space-4 sm:px-space-6 lg:px-space-10 pt-10 sm:pt-12 pb-20">
        <header className="hero-enter pb-8 border-b border-deep-forest/10">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-3 font-body text-[13px] text-muted-forest">
                <span className="inline-flex h-6 items-center rounded-full border border-deep-forest/12 bg-warm-white/70 px-2.5 font-label text-[11px] font-semibold text-deep-forest">
                  03 / 04
                </span>
                Deep dive
              </p>
              <h1 className="mt-4 max-w-[820px] font-display text-[clamp(1.9rem,3.3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-deep-forest text-balance">
                {selectedIdea.title}
              </h1>
              <p className="mt-3 max-w-[700px] font-body text-[15px] leading-7 text-muted-ink text-pretty">
                {selectedIdea.summary}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-deep-forest/12 bg-warm-white px-2.5 py-1 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-forest">
                  {selectedIdea.domain}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pale-sage/60 px-2.5 py-1 font-label text-[11px] text-deep-forest">
                  <Icon name="gauge" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                  {difficultyLabel(selectedIdea.difficulty)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pale-sage/60 px-2.5 py-1 font-label text-[11px] text-deep-forest">
                  <Icon name="calendar-days" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                  {weeksLabel(selectedIdea.duration_weeks)}
                </span>
                {selectedIdea.fit ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-warm-white px-2.5 py-1 font-label text-[11px] font-semibold text-primary">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
                    {bandLabel(selectedIdea.fit.band)} fit
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={PAGE_HASH.ideas}
                onClick={(event) => onHashLink(event, navigate, "ideas")}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-deep-forest/15 bg-warm-white/70 px-4 font-label text-[12.5px] font-semibold text-deep-forest transition-colors hover:border-deep-forest/30 hover:bg-warm-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Icon name="arrow-left" className="h-4 w-4" strokeWidth={2} />
                All three ideas
              </a>
              <a
                href={PAGE_HASH.documents}
                onClick={(event) => onHashLink(event, navigate, "documents")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-deep-forest px-4 font-label text-[12.5px] font-semibold text-warm-white transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3ED]"
              >
                Documents
                <Icon name="arrow-right" className="h-4 w-4" strokeWidth={2.25} />
              </a>
            </div>
          </div>
        </header>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* ── The project plan ─────────────────────────────────────── */}
            <section className="hero-enter rounded-2xl border border-deep-forest/12 bg-warm-white/80 p-5 sm:p-6 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                  The project plan
                </h2>
                <span className="font-label text-[11px] text-muted-forest">
                  {selectedIdea.features.length} features · {selectedIdea.roadmap.length} milestones
                </span>
              </div>

              {selectedIdea.why_fits ? (
                <p className="mt-4 border-l-2 border-[#A3C962] pl-3 font-body text-[13px] leading-6 text-muted-forest">
                  <span className="font-semibold text-deep-forest">Why it fits: </span>
                  {selectedIdea.why_fits}
                </p>
              ) : null}

              {selectedIdea.features.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                    Features
                  </h3>
                  <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selectedIdea.features.map((feature, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2 rounded-lg border border-deep-forest/8 bg-[#FCFAF4] px-3 py-2 font-body text-[12.5px] leading-5 text-deep-forest/90"
                      >
                        <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.4} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {selectedIdea.stack.length > 0 && (
                  <div>
                    <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                      Stack
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedIdea.stack.map((tool, index) => (
                        <span
                          key={index}
                          className="rounded-md border border-deep-forest/10 bg-warm-white px-2 py-1 font-label text-[11px] text-deep-forest"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {selectedIdea.skills_used.length > 0 && (
                  <div>
                    <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                      Skills exercised
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedIdea.skills_used.map((skill, index) => (
                        <span
                          key={index}
                          className="rounded-md bg-[#F3EFE4] px-2 py-1 font-body text-[11px] text-muted-forest"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selectedIdea.roadmap.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                    Roadmap
                  </h3>
                  <ol className="mt-2 space-y-2">
                    {selectedIdea.roadmap.map((step, index) => (
                      <li key={index} className="flex items-start gap-3 font-body text-[13px] leading-6 text-deep-forest/90">
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pale-sage/70 font-label text-[10px] font-semibold tabular-nums text-primary">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>

            {/* ── Deep research ────────────────────────────────────────── */}
            <section className="hero-enter rounded-2xl border border-deep-forest/12 bg-warm-white/80 p-5 sm:p-6 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                    Deep research
                  </h2>
                  <p className="mt-1 font-body text-[13px] leading-6 text-muted-ink">
                    Market context, existing solutions, the gap, advanced features, validation plan and risks — grounded in this project and sent to every document request.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void runResearch()}
                  disabled={researching}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#A3C962] px-4 font-label text-[12.5px] font-semibold text-deep-forest transition-colors hover:bg-[#B2D377] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
                >
                  <Icon
                    name={researching ? "loader-2" : "search"}
                    className={"h-4 w-4 " + (researching ? "animate-spin" : "")}
                    strokeWidth={2}
                  />
                  {researching ? "Researching…" : dossier ? "Run research again" : "Run deep research"}
                </button>
              </div>

              {research?.status === "error" && (
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-error/20 bg-error-container/60 px-3.5 py-2.5 font-body text-[13px] leading-5 text-on-error-container">
                  <Icon name="alert-circle" className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  {research.error ?? "Research failed. Try again."}
                </p>
              )}

              {researching && !dossier && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-deep-forest/10 bg-pale-sage/30 px-4 py-4">
                  <Icon name="loader-2" className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" strokeWidth={2} />
                  <div className="min-w-0">
                    <p className="font-body text-[13px] leading-6 text-muted-ink">
                      {docsRunning
                        ? "A document is being generated right now — AI requests run one at a time. Research will start as soon as it finishes."
                        : "Reading the idea and drafting the research dossier — this usually takes about a minute."}{" "}
                      <span className="font-label font-semibold tabular-nums text-deep-forest">
                        {elapsed}s elapsed
                      </span>
                    </p>
                    <p className="mt-1 font-body text-[12px] leading-5 text-muted-forest">
                      If the connection is interrupted, reloading this page lets you retry immediately.
                    </p>
                  </div>
                </div>
              )}

              {dossier && (
                <div className="mt-5 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1 font-label text-[11px] font-semibold " +
                        (research?.source === "fallback"
                          ? "border-warning/25 bg-warning-container/60 text-on-warning-container"
                          : "border-primary/20 bg-pale-sage/60 text-deep-forest")
                      }
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: research?.source === "fallback" ? "#8A5A19" : LIME }}
                        aria-hidden="true"
                      />
                      {research?.source === "fallback"
                        ? "Template fallback research"
                        : `AI research · ${research?.provider ?? "nvidia"}`}
                    </span>
                  </div>
                  {dossier.summary && (
                    <p className="font-body text-[13.5px] leading-6 text-deep-forest/90 text-pretty">{dossier.summary}</p>
                  )}
                  <DossierList title="Market context" items={dossier.market_context} />
                  <DossierList title="Existing solutions" items={dossier.existing_solutions} />
                  {dossier.gap && (
                    <div>
                      <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                        The gap
                      </h3>
                      <p className="mt-2 font-body text-[13.5px] leading-6 text-deep-forest/90">{dossier.gap}</p>
                    </div>
                  )}
                  <DossierList title="Advanced features" items={dossier.advanced_features} />
                  <DossierList title="Validation plan" items={dossier.validation_plan} />
                  <DossierList title="Risks" items={dossier.risks} />
                </div>
              )}
            </section>

            {/* ── Blueprint files ──────────────────────────────────────── */}
            <section className="hero-enter rounded-2xl border border-deep-forest/12 bg-warm-white/80 p-5 sm:p-6 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                    Blueprint files
                  </h2>
                  <p className="mt-1 font-body text-[13px] leading-6 text-muted-ink">
                    Five separate documents. Each file is its own AI request that receives the full project context plus the already-generated sibling files.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-deep-forest/12 bg-warm-white px-3 py-1.5 font-label text-[11.5px] font-semibold text-deep-forest tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
                    {doneCount} / {plan.length} files
                  </span>
                  <button
                    type="button"
                    onClick={() => void runDocs(missingKeys)}
                    disabled={docsRunning || missingKeys.length === 0}
                    className="inline-flex h-9 items-center gap-2 rounded-xl bg-deep-forest px-3.5 font-label text-[12px] font-semibold text-warm-white transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
                  >
                    <Icon
                      name={docsRunning ? "loader-2" : "sparkles"}
                      className={"h-3.5 w-3.5 " + (docsRunning ? "animate-spin" : "")}
                      strokeWidth={2}
                    />
                    {docsRunning ? "Generating…" : missingKeys.length === 0 ? "All files generated" : missingKeys.length === plan.length ? "Generate all five" : `Generate missing (${missingKeys.length})`}
                  </button>
                </div>
              </div>

              <ul className="mt-4 divide-y divide-deep-forest/8">
                {plan.map((spec) => {
                  const entry = docs[spec.key];
                  const status = entry?.status ?? "idle";
                  const running = status === "running";
                  const done = status === "done" && Boolean(entry?.content);
                  return (
                    <li key={spec.key} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-primary">
                        <Icon name="file-text" className="h-4 w-4" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-label text-[13px] font-semibold text-deep-forest">{spec.file}</span>
                        <span className="mt-0.5 block font-body text-[12px] leading-5 text-muted-ink">
                          {spec.title} — {spec.purpose}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-label text-[11px] font-semibold">
                        {running ? (
                          <span className="inline-flex items-center gap-1.5 text-primary">
                            <Icon name="loader-2" className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                            Generating…
                          </span>
                        ) : done ? (
                          <span className="inline-flex items-center gap-1.5 text-primary">
                            <Icon name="check-circle-2" className="h-3.5 w-3.5" strokeWidth={2} />
                            Done{entry?.source === "fallback" ? " · fallback" : ""}
                          </span>
                        ) : status === "error" ? (
                          <span className="inline-flex items-center gap-1.5 text-error">
                            <Icon name="alert-circle" className="h-3.5 w-3.5" strokeWidth={2} />
                            Failed
                          </span>
                        ) : (
                          <span className="text-muted-forest">Not generated</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => void runDocs([spec.key])}
                        disabled={docsRunning || running}
                        className="inline-flex h-8 shrink-0 items-center rounded-lg border border-deep-forest/15 bg-warm-white px-3 font-label text-[11.5px] font-semibold text-deep-forest transition-colors hover:border-deep-forest/30 hover:bg-pale-sage/40 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {done ? "Regenerate" : "Generate"}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {doneCount > 0 && (
                <a
                  href={PAGE_HASH.documents}
                  onClick={(event) => onHashLink(event, navigate, "documents")}
                  className="mt-4 inline-flex items-center gap-2 font-label text-[12.5px] font-semibold text-deep-forest underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  Read and download your files
                  <Icon name="arrow-right" className="h-4 w-4" strokeWidth={2.25} />
                </a>
              )}
            </section>
          </div>

          {/* ── Aside: quick facts ───────────────────────────────────── */}
          <aside className="self-start lg:sticky lg:top-[88px]">
            <div className="flex flex-col rounded-xl border border-deep-forest/12 bg-warm-white p-5 shadow-[0_24px_60px_-52px_rgba(20,41,27,0.5)]">
              <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.01em] text-deep-forest">
                At a glance
              </h2>
              <dl className="mt-4 divide-y divide-deep-forest/8">
                {[
                  { label: "Domain", value: selectedIdea.domain },
                  { label: "Difficulty", value: difficultyLabel(selectedIdea.difficulty) },
                  { label: "Timeline", value: weeksLabel(selectedIdea.duration_weeks) },
                  { label: "Fit", value: selectedIdea.fit ? bandLabel(selectedIdea.fit.band) : "—" },
                  {
                    label: "Research",
                    value: dossier
                      ? research?.status === "error"
                        ? "Done · re-run failed"
                        : "Done"
                      : research?.status === "error"
                        ? "Failed · retry"
                        : researching
                          ? "Running…"
                          : "Not run yet",
                  },
                  { label: "Files", value: `${doneCount} / ${plan.length} generated` },
                ].map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="font-body text-[12.5px] text-muted-forest">{row.label}</dt>
                    <dd className="max-w-[62%] text-right font-body text-[13px] leading-5 text-deep-forest">{row.value}</dd>
                  </div>
                ))}
              </dl>
              {selectedIdea.fit && (selectedIdea.fit.matched_interests.length > 0 || selectedIdea.fit.matched_skills.length > 0) ? (
                <div className="mt-3 border-t border-deep-forest/10 pt-3">
                  <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                    Matched signals
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedIdea.fit.matched_interests.map((item) => (
                      <span key={`i-${item}`} className="rounded-md bg-[#F3EFE4] px-2 py-1 font-body text-[11px] text-muted-forest">
                        {item}
                      </span>
                    ))}
                    {selectedIdea.fit.matched_skills.map((item) => (
                      <span key={`s-${item}`} className="rounded-md bg-[#F3EFE4] px-2 py-1 font-body text-[11px] text-muted-forest">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              <p className="mt-4 border-t border-deep-forest/10 pt-3 font-body text-[11px] leading-5 text-muted-forest">
                Stored in this tab only. Research and documents are generated by NVIDIA Nemotron.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
