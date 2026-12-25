import { useEffect, useState } from "react";
import { useApp } from "@/app/store";
import { PAGE_HASH, onHashLink, useRoute } from "@/app/routes";
import type { DocKey } from "@/lib/docs";
import { bandLabel, difficultyLabel, weeksLabel } from "@/lib/format";
import { Icon } from "@/components/Icon";

const LIME = "#A3C962";

const PANEL =
  "rounded-2xl border border-deep-forest/12 bg-warm-white/85 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)] backdrop-blur-[1px]";

const PANEL_HEADER =
  "flex flex-wrap items-start justify-between gap-space-4 border-b border-deep-forest/8 px-5 pb-4 pt-5";

const STEP_BADGE =
  "inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg bg-[#A3C962] px-2 font-label text-[11px] font-semibold tracking-[0.08em] text-deep-forest tabular-nums";

const CHIP =
  "inline-flex items-center gap-1.5 rounded-full bg-pale-sage/60 px-2.5 py-1 font-label text-[11px] text-deep-forest";

const LIME_BUTTON =
  "group inline-flex min-h-11 shrink-0 items-center justify-between gap-3.5 rounded-xl bg-deep-forest pl-4 pr-2 font-label text-[12.5px] font-semibold text-warm-white shadow-[0_16px_32px_-20px_rgba(20,41,27,0.7)] transition-all duration-200 hover:bg-primary motion-safe:hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white disabled:pointer-events-none disabled:opacity-50";

const LIME_ORB =
  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#A3C962] text-deep-forest transition-transform duration-200 motion-safe:group-hover:scale-105";

/** Content is deliverable once it exists and is not mid-regeneration. */
function isAvailable(entry: { status?: string; content?: string | null } | undefined): boolean {
  return Boolean(entry && entry.status !== "running" && entry.content && entry.content.trim().length > 0);
}

function DossierList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="border-t border-deep-forest/10 pt-4">
      <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
        {title}
      </h3>
      <ul className="mt-2.5 space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2.5 font-body text-[13px] leading-6 text-deep-forest/90">
            <span
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: LIME }}
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type StageId = "plan" | "research" | "files";

const STAGES: { id: StageId; n: string; label: string; icon: string }[] = [
  { id: "plan", n: "01", label: "Plan", icon: "compass" },
  { id: "research", n: "02", label: "Research", icon: "search" },
  { id: "files", n: "03", label: "Blueprints", icon: "file-code-2" },
];

/**
 * DeepDivePage — the selected project's plan, research dossier and blueprint
 * files. Continues the Landing/Configure language: botanical canvas, centered
 * masthead, medallion stage navigation and warm-white panels.
 */
export default function DeepDivePage() {
  const { navigate } = useRoute();
  const { generated, selectedIdea, research, runResearch, docs, docPlan, runDocs, docsRunning } =
    useApp();

  const [elapsed, setElapsed] = useState(0);
  const [activeStage, setActiveStage] = useState<StageId>("plan");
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

  const researchStatus =
    research?.status === "running"
      ? "Researching…"
      : research?.status === "error"
        ? dossier
          ? "Re-run failed"
          : "Failed — retry"
        : dossier
          ? "Dossier ready"
          : "Not run yet";

  const goToStage = (id: StageId) => {
    setActiveStage(id);
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <main id="main-content" tabIndex={-1} className="configure-canvas flex-1 w-full focus:outline-none">
      <div className="mx-auto w-full max-w-[1280px] px-space-4 pb-20 pt-10 sm:px-space-6 sm:pt-14 lg:px-space-10">
        {/* ── Masthead — same centered language as Configure and Ideas ──── */}
        <header className="hero-enter pb-10 border-b border-deep-forest/10">
          {/* Running-head folio navigation — plain editorial links, no button chrome */}
          <nav aria-label="Project navigation" className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <a
              href={PAGE_HASH.ideas}
              onClick={(event) => onHashLink(event, navigate, "ideas")}
              className="group inline-flex items-center gap-2 rounded-[2px] font-label text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest underline-offset-4 transition-colors duration-150 hover:text-deep-forest hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
            >
              <Icon
                name="arrow-left"
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
                strokeWidth={1.9}
              />
              Three ideas
            </a>
            <a
              href={PAGE_HASH.documents}
              onClick={(event) => onHashLink(event, navigate, "documents")}
              className="group inline-flex items-center gap-2 rounded-[2px] font-label text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest underline-offset-4 transition-colors duration-150 hover:text-deep-forest hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
            >
              Documents &amp; handoff
              <Icon
                name="arrow-right"
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.9}
              />
            </a>
          </nav>

          <div className="flex flex-col items-center text-center">
            <p className="inline-flex items-center gap-3 font-body text-[13px] text-muted-forest">
              <span className="inline-flex h-6 items-center rounded-full border border-deep-forest/12 bg-warm-white/70 px-2.5 font-label text-[11px] font-semibold text-deep-forest">
                03 / 04
              </span>
              Deep dive
            </p>

            <h1 className="mt-6 mx-auto max-w-[1000px] text-balance break-words font-display font-semibold text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.02] tracking-[-0.035em] text-deep-forest">
              {selectedIdea.title}
            </h1>

            <p className="mt-5 mx-auto max-w-[680px] text-pretty font-body text-[17px] leading-[1.75] text-muted-ink sm:text-[18px]">
              {selectedIdea.summary}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex rounded-full border border-deep-forest/12 bg-warm-white px-2.5 py-1 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-forest">
                {selectedIdea.domain}
              </span>
              <span className={CHIP}>
                <Icon name="gauge" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                {difficultyLabel(selectedIdea.difficulty)}
              </span>
              <span className={CHIP}>
                <Icon name="calendar-days" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                {weeksLabel(selectedIdea.duration_weeks)}
              </span>
              {selectedIdea.fit ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-warm-white px-2.5 py-1 font-label text-[11px] font-semibold text-primary">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: LIME }}
                    aria-hidden="true"
                  />
                  {bandLabel(selectedIdea.fit.band)} fit
                </span>
              ) : null}
            </div>
          </div>
        </header>

        {/* ── Stage journey — the Landing/Configure medallion motif ─────── */}
        <nav aria-label="Project stages" className="mt-8">
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-6 lg:gap-8">
            {STAGES.map((stage, index) => {
              const isActive = activeStage === stage.id;
              const status =
                stage.id === "plan"
                  ? `${selectedIdea.features.length} features · ${selectedIdea.roadmap.length} milestones`
                  : stage.id === "research"
                    ? researchStatus
                    : `${doneCount} / ${plan.length} generated`;
              return (
                <li key={stage.id} className="relative flex">
                  <button
                    type="button"
                    onClick={() => goToStage(stage.id)}
                    aria-current={isActive ? "step" : undefined}
                    className={
                      "group relative flex w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-col sm:gap-0 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-2 sm:py-2 sm:text-center " +
                      (isActive
                        ? "border-primary/40 bg-warm-white/85 shadow-[0_18px_40px_-32px_rgba(20,41,27,0.45)] sm:border-transparent sm:bg-transparent sm:shadow-none"
                        : "border-deep-forest/10 bg-warm-white/45 hover:border-deep-forest/25 hover:bg-warm-white/70 sm:border-transparent sm:bg-transparent sm:hover:bg-transparent")
                    }
                  >
                    <span
                      className={
                        "font-display font-semibold leading-none tabular-nums select-none text-[2.25rem] tracking-[-0.03em] transition-colors duration-200 sm:text-[clamp(3.25rem,4.8vw,4.5rem)] " +
                        (isActive ? "text-primary/45" : "text-deep-forest/20 group-hover:text-deep-forest/35")
                      }
                    >
                      {stage.n}
                    </span>
                    <span
                      className={
                        "relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all duration-200 sm:-mt-7 sm:h-14 sm:w-14 " +
                        (isActive
                          ? "border-[#A3C962] bg-[#A3C962] text-deep-forest"
                          : "border-deep-forest/20 bg-warm-white/85 text-primary group-hover:border-primary/45 group-hover:bg-warm-white motion-safe:group-hover:-translate-y-0.5")
                      }
                    >
                      <Icon name={stage.icon} className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1 sm:flex sm:flex-none sm:flex-col sm:items-center">
                      <span
                        className={
                          "block font-label text-[10.5px] font-semibold uppercase tracking-[0.16em] sm:mt-space-3 sm:text-[11px] sm:tracking-[0.2em] " +
                          (isActive ? "text-primary" : "text-muted-forest")
                        }
                      >
                        {stage.label}
                      </span>
                      <span className="mt-0.5 block font-body text-[12.5px] leading-5 text-muted-ink sm:mt-space-1">
                        {status}
                      </span>
                    </span>
                  </button>
                  {index < STAGES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden sm:flex absolute top-9 -right-3 lg:-right-5 items-center gap-1 text-deep-forest/20 lg:text-deep-forest/25"
                    >
                      <span className="h-px w-3 bg-current" />
                      <Icon name="arrow-right" className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* ── 01 The project plan ──────────────────────────────────── */}
            <section id="plan" className={"hero-enter scroll-mt-24 " + PANEL} style={{ animationDelay: "60ms" }}>
              <div className={PANEL_HEADER}>
                <div className="flex min-w-0 items-start gap-4">
                  <span className={STEP_BADGE}>01</span>
                  <div className="min-w-0">
                    <h2 className="font-display font-semibold text-[20px] leading-7 tracking-[-0.015em] text-deep-forest">
                      The project plan
                    </h2>
                    <p className="mt-1 max-w-[52ch] font-body text-[13px] leading-6 text-muted-ink">
                      What you will build, with what, and in what order.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-deep-forest/12 bg-warm-white px-3 py-1.5 font-label text-[12px] tabular-nums text-deep-forest shadow-[0_6px_16px_-14px_rgba(20,41,27,0.4)]">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: LIME }}
                    aria-hidden="true"
                  />
                  {selectedIdea.features.length} features · {selectedIdea.roadmap.length} milestones
                </span>
              </div>

              <div className="flex flex-col gap-6 px-5 py-5">
                {selectedIdea.why_fits ? (
                  <div className="rounded-xl border border-deep-forest/8 bg-[#FCFAF4] px-4 py-4 sm:px-5">
                    <p className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                      Why it fits
                    </p>
                    <p className="mt-2 max-w-prose font-body text-[14px] leading-7 text-deep-forest/90 text-pretty">
                      {selectedIdea.why_fits}
                    </p>
                  </div>
                ) : null}

                {selectedIdea.features.length > 0 && (
                  <section>
                    <h3 className="font-display text-[18px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                      Features
                    </h3>
                    <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {selectedIdea.features.map((feature, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-3 rounded-xl border border-deep-forest/8 bg-[#FCFAF4] px-3.5 py-3 font-body text-[13px] leading-6 text-deep-forest/90"
                        >
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pale-sage/80 text-primary">
                            <Icon name="check" className="h-3 w-3" strokeWidth={2.75} />
                          </span>
                          <span className="min-w-0 break-words">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {selectedIdea.roadmap.length > 0 && (
                  <section>
                    <h3 className="font-display text-[18px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                      Roadmap
                    </h3>
                    <ol className="mt-3">
                      {selectedIdea.roadmap.map((step, index) => (
                        <li key={index} className="relative flex gap-3.5 pb-4 last:pb-0">
                          {index < selectedIdea.roadmap.length - 1 && (
                            <span
                              className="absolute bottom-0 left-[13px] top-7 w-px bg-deep-forest/10"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-pale-sage/70 font-label text-[11px] font-semibold tabular-nums text-primary">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 break-words pt-1 font-body text-[13.5px] leading-6 text-deep-forest/90">
                            {step}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {(selectedIdea.stack.length > 0 || selectedIdea.skills_used.length > 0) && (
                  <div className="grid grid-cols-1 gap-5 border-t border-deep-forest/10 pt-5 sm:grid-cols-2">
                    {selectedIdea.stack.length > 0 && (
                      <div>
                        <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                          Stack
                        </h3>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {selectedIdea.stack.map((tool, index) => (
                            <span
                              key={index}
                              className="max-w-full break-words rounded-md border border-deep-forest/10 bg-warm-white px-2 py-1 font-label text-[11px] text-deep-forest"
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
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {selectedIdea.skills_used.map((skill, index) => (
                            <span
                              key={index}
                              className="rounded-md bg-pale-sage/55 px-2 py-1 font-body text-[11.5px] text-muted-forest"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* ── 02 Deep research ─────────────────────────────────────── */}
            <section
              id="research"
              className={"hero-enter scroll-mt-24 " + PANEL}
              style={{ animationDelay: "120ms" }}
            >
              <div className={PANEL_HEADER}>
                <div className="flex min-w-0 items-start gap-4">
                  <span className={STEP_BADGE}>02</span>
                  <div className="min-w-0">
                    <h2 className="font-display font-semibold text-[20px] leading-7 tracking-[-0.015em] text-deep-forest">
                      Deep research
                    </h2>
                    <p className="mt-1 max-w-[56ch] font-body text-[13px] leading-6 text-muted-ink">
                      Market context, existing solutions, the gap, advanced features, validation plan
                      and risks — grounded in this project and sent to every document request.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void runResearch()}
                  disabled={researching}
                  className={LIME_BUTTON}
                >
                  <span>
                    {researching ? "Researching…" : dossier ? "Run research again" : "Run deep research"}
                  </span>
                  <span className={LIME_ORB}>
                    <Icon
                      name={researching ? "loader-2" : "search"}
                      className={"h-3.5 w-3.5 " + (researching ? "animate-spin" : "")}
                      strokeWidth={2.25}
                    />
                  </span>
                </button>
              </div>

              <div className="flex flex-col gap-5 px-5 py-5">
                {research?.status === "error" && (
                  <p className="flex items-start gap-2 rounded-xl border border-error/20 bg-error-container/60 px-3.5 py-2.5 font-body text-[13px] leading-5 text-on-error-container">
                    <Icon name="alert-circle" className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                    {research.error ?? "Research failed. Try again."}
                  </p>
                )}

                {researching && !dossier && (
                  <div className="flex items-start gap-3 rounded-xl border border-deep-forest/10 bg-pale-sage/35 px-4 py-4">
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
                  <div className="flex flex-col gap-5">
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
                      {researching && (
                        <span className="inline-flex items-center gap-1.5 font-body text-[12px] text-muted-forest">
                          <Icon name="loader-2" className="h-3.5 w-3.5 animate-spin text-primary" strokeWidth={2} />
                          Refreshing dossier…
                        </span>
                      )}
                    </div>

                    {dossier.summary && (
                      <p className="max-w-prose font-body text-[14.5px] leading-7 text-deep-forest/90 text-pretty">
                        {dossier.summary}
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                      <DossierList title="Market context" items={dossier.market_context} />
                      <DossierList title="Existing solutions" items={dossier.existing_solutions} />
                      {dossier.gap && (
                        <div className="border-t border-deep-forest/10 pt-4">
                          <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                            The gap
                          </h3>
                          <p className="mt-2.5 font-body text-[13px] leading-6 text-deep-forest/90 text-pretty">
                            {dossier.gap}
                          </p>
                        </div>
                      )}
                      <DossierList title="Advanced features" items={dossier.advanced_features} />
                      <DossierList title="Validation plan" items={dossier.validation_plan} />
                      <DossierList title="Risks" items={dossier.risks} />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ── 03 Blueprint files ───────────────────────────────────── */}
            <section
              id="files"
              className={"hero-enter scroll-mt-24 " + PANEL}
              style={{ animationDelay: "180ms" }}
            >
              <div className={PANEL_HEADER}>
                <div className="flex min-w-0 items-start gap-4">
                  <span className={STEP_BADGE}>03</span>
                  <div className="min-w-0">
                    <h2 className="font-display font-semibold text-[20px] leading-7 tracking-[-0.015em] text-deep-forest">
                      Blueprint files
                    </h2>
                    <p className="mt-1 max-w-[56ch] font-body text-[13px] leading-6 text-muted-ink">
                      Five separate documents. Each file is its own AI request that receives the full
                      project context plus the already-generated sibling files.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-deep-forest/12 bg-warm-white px-3 py-1.5 font-label text-[11.5px] font-semibold tabular-nums text-deep-forest">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: LIME }}
                      aria-hidden="true"
                    />
                    {doneCount} / {plan.length} files
                  </span>
                  <button
                    type="button"
                    onClick={() => void runDocs(missingKeys)}
                    disabled={docsRunning || missingKeys.length === 0}
                    className={LIME_BUTTON}
                  >
                    <span>
                      {docsRunning
                        ? "Generating…"
                        : missingKeys.length === 0
                          ? "All files generated"
                          : missingKeys.length === plan.length
                            ? "Generate all five"
                            : `Generate missing (${missingKeys.length})`}
                    </span>
                    <span className={LIME_ORB}>
                      <Icon
                        name={docsRunning ? "loader-2" : "sparkles"}
                        className={"h-3.5 w-3.5 " + (docsRunning ? "animate-spin" : "")}
                        strokeWidth={2.25}
                      />
                    </span>
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-deep-forest/8 px-5">
                {plan.map((spec) => {
                  const entry = docs[spec.key];
                  const status = entry?.status ?? "idle";
                  const running = status === "running";
                  const done = status === "done" && Boolean(entry?.content);
                  return (
                    <li key={spec.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-primary">
                        <Icon name="file-text" className="h-4 w-4" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-label text-[13px] font-semibold text-deep-forest">
                          {spec.file}
                        </span>
                        <span className="mt-0.5 block break-words font-body text-[12px] leading-5 text-muted-ink">
                          {spec.title} — {spec.purpose}
                        </span>
                      </span>
                      <span className="flex w-full items-center justify-between gap-3 pl-12 sm:w-auto sm:justify-start sm:pl-0">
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
                          className="inline-flex h-8 shrink-0 items-center rounded-lg border border-deep-forest/15 bg-warm-white px-3 font-label text-[11.5px] font-semibold text-deep-forest transition-colors duration-150 hover:border-deep-forest/30 hover:bg-pale-sage/40 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {done ? "Regenerate" : "Generate"}
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>

              {doneCount > 0 && (
                <div className="border-t border-deep-forest/8 px-5 py-4">
                  <a
                    href={PAGE_HASH.documents}
                    onClick={(event) => onHashLink(event, navigate, "documents")}
                    className="inline-flex items-center gap-2 font-label text-[12.5px] font-semibold text-deep-forest underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Read and download your files
                    <Icon name="arrow-right" className="h-4 w-4" strokeWidth={2.25} />
                  </a>
                </div>
              )}
            </section>
          </div>

          {/* ── Aside — Configure "Your blueprint" panel geometry ──────── */}
          <aside className="self-start lg:sticky lg:top-[88px]">
            <div className="flex flex-col rounded-xl border border-deep-forest/12 bg-warm-white/90 p-5 shadow-[0_24px_60px_-52px_rgba(20,41,27,0.5)] backdrop-blur-[1px]">
              <div className="flex items-start justify-between gap-4 border-b border-deep-forest/10 pb-4">
                <div>
                  <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.01em] text-deep-forest">
                    At a glance
                  </h2>
                  <p className="mt-1 font-body text-[12.5px] text-muted-ink">This project</p>
                </div>
                <span className="font-label text-[12px] tabular-nums text-muted-forest">03 / 04</span>
              </div>

              <dl className="mt-1 divide-y divide-deep-forest/8">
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
                    <dd className="max-w-[62%] break-words text-right font-body text-[13px] leading-5 text-deep-forest">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {selectedIdea.fit &&
              (selectedIdea.fit.matched_interests.length > 0 || selectedIdea.fit.matched_skills.length > 0) ? (
                <div className="mt-2 border-t border-deep-forest/10 pt-3">
                  <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                    Matched signals
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedIdea.fit.matched_interests.map((item) => (
                      <span
                        key={`i-${item}`}
                        className="max-w-full break-words rounded-md bg-pale-sage/70 px-2 py-1 font-body text-[11px] text-deep-forest"
                      >
                        {item}
                      </span>
                    ))}
                    {selectedIdea.fit.matched_skills.map((item) => (
                      <span
                        key={`s-${item}`}
                        className="max-w-full break-words rounded-md bg-pale-sage/70 px-2 py-1 font-body text-[11px] text-deep-forest"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <p className="mt-4 flex items-center gap-2 border-t border-deep-forest/10 pt-3 font-label text-[11px] text-muted-forest">
                <Icon name="cpu" className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
                NVIDIA Nemotron{selectedIdea.duration_weeks ? ` · ${weeksLabel(selectedIdea.duration_weeks)}` : ""}
              </p>
              <p className="mt-2 font-body text-[11px] leading-5 text-muted-forest">
                Stored in this tab only. Research and documents are generated by NVIDIA Nemotron.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
