import { useEffect, useRef, useState } from "react";
import { useApp } from "@/app/store";
import { PAGE_HASH, onHashLink, useRoute } from "@/app/routes";
import { Icon } from "@/components/Icon";
import { bandLabel, bandTicks, difficultyLabel, weeksLabel } from "@/lib/format";
import { formatSavedAt, type SavedProject } from "@/lib/saved";
import type { FitBand } from "@/lib/types";

const LIME = "#A3C962";
const DIRECTION_ICONS = ["sparkles", "layers", "file-code-2"];

/** Bounded 12-tick fit meter — a band, never the raw numeric score. */
function FitMeter({ band }: { band: FitBand }) {
  const ticks = bandTicks(band);
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-[3px]" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span
            key={index}
            className={
              "h-1.5 w-2.5 rounded-full " + (index < ticks ? "bg-deep-forest" : "bg-deep-forest/12")
            }
          />
        ))}
      </div>
      <span className="font-label text-[11.5px] font-semibold text-deep-forest">
        {bandLabel(band)} fit
      </span>
    </div>
  );
}

/** Browser-local saved projects, shown as warm-white cards below the direction. */
function SavedProjectsPanel({
  projects,
  onOpen,
  onRemove,
}: {
  projects: SavedProject[];
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (projects.length === 0) return null;
  return (
    <section className="mt-10 border-t border-deep-forest/10 pt-6" aria-label="Saved projects">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
            Saved projects
          </h2>
          <p className="mt-1 font-body text-[13px] leading-6 text-muted-ink">
            Kept in this browser — open one to continue its deep dive in a fresh session.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-deep-forest/12 bg-warm-white px-3 py-1 font-label text-[11px] font-semibold text-deep-forest tabular-nums">
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
          {projects.length} saved
        </span>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => {
          const idea =
            project.result.ideas.find((entry) => entry.id === project.ideaId) ??
            project.result.ideas[0];
          if (!idea) return null;
          return (
            <li
              key={project.id}
              className="flex flex-col rounded-2xl border border-deep-forest/12 bg-warm-white/80 p-5 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)] backdrop-blur-[1px]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex rounded-full border border-deep-forest/12 bg-warm-white px-2.5 py-0.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-forest">
                    {idea.domain}
                  </span>
                  <h3 className="mt-2.5 break-words font-display text-[17px] font-semibold leading-snug text-deep-forest">
                    {idea.title}
                  </h3>
                </div>
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pale-sage/70 text-primary">
                  <Icon name="bookmark-check" className="h-4 w-4" strokeWidth={1.9} />
                </span>
              </div>
              <p className="mt-2 font-body text-[12px] leading-5 text-muted-forest">
                Saved {formatSavedAt(project.savedAt)}
              </p>
              <div className="mt-auto flex items-center gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => onOpen(project.id)}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-deep-forest px-3 font-label text-[12px] font-semibold text-warm-white transition-colors duration-150 hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
                >
                  Open deep dive
                  <Icon name="arrow-right" className="h-3.5 w-3.5" strokeWidth={2.25} />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(project.id)}
                  aria-label={`Remove ${idea.title} from saved projects`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-deep-forest/15 bg-warm-white text-muted-forest transition-colors duration-150 hover:border-error/30 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Icon name="trash-2" className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * IdeasPage — continues the current Botanical Intelligence language of the
 * Landing and Configure pages: the soft botanical canvas, the three-step
 * journey with oversized faded numerals and circle medallions, and one warm
 * white dossier panel for the active direction.
 */
export default function IdeasPage() {
  const { navigate } = useRoute();
  const {
    generated,
    selectedIdeaId,
    selectIdea,
    savedProjects,
    saveProject,
    unsaveProject,
    openSavedProject,
  } = useApp();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    },
    [],
  );

  const flash = (message: string) => {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2600);
  };

  const openSaved = (id: string) => {
    openSavedProject(id);
    navigate("deep-dive");
  };

  if (!generated || generated.ideas.length === 0) {
    return (
      <main id="main-content" tabIndex={-1} className="configure-canvas flex-1 w-full focus:outline-none">
        <div className="mx-auto w-full max-w-[1120px] px-space-4 py-16 sm:px-space-8">
          <div className="mx-auto max-w-2xl rounded-2xl border border-deep-forest/12 bg-warm-white/85 p-8 text-center shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)] backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-2 rounded-full bg-pale-sage px-3 py-1 font-label text-[11px] font-semibold text-primary">
              <Icon name="sparkles" className="h-3.5 w-3.5" strokeWidth={2} />
              Nothing to show yet
            </span>
            <h1 className="mt-4 font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-deep-forest">
              No ideas generated yet
            </h1>
            <p className="mt-2 font-body text-[14px] leading-6 text-muted-ink">
              Complete the brief in Configure and press Synthesise three ideas. Your three ranked
              projects will appear here.
            </p>
            <a
              href={PAGE_HASH.configure}
              onClick={(event) => onHashLink(event, navigate, "configure")}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-deep-forest px-5 py-2.5 font-label text-[13px] font-semibold text-warm-white transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
            >
              Configure the brief
              <Icon name="arrow-right" className="h-4 w-4" strokeWidth={2.25} />
            </a>
          </div>
          <div className="mx-auto max-w-[1120px]">
            <SavedProjectsPanel projects={savedProjects} onOpen={openSaved} onRemove={unsaveProject} />
          </div>
        </div>
      </main>
    );
  }

  const ideas = generated.ideas;
  const isFallback = generated.source === "fallback";
  const model = generated.receipt?.model ?? null;
  const elapsed = typeof generated.receipt?.elapsed_ms === "number" ? generated.receipt.elapsed_ms : null;
  const active =
    ideas.find((idea) => idea.id === activeId) ??
    ideas.find((idea) => idea.id === selectedIdeaId) ??
    ideas[0];
  const activeIndex = Math.max(0, ideas.findIndex((idea) => idea.id === active.id));
  const activePlaced = selectedIdeaId === active.id;
  const activeSaved = savedProjects.some((project) => project.id === active.id);

  const openDeepDive = (ideaId: string) => {
    selectIdea(ideaId);
    navigate("deep-dive");
  };

  const toggleSaved = (ideaId: string) => {
    if (savedProjects.some((project) => project.id === ideaId)) {
      unsaveProject(ideaId);
      flash("Removed from saved projects.");
    } else {
      saveProject(ideaId);
      flash("Project saved in this browser.");
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="configure-canvas flex-1 w-full focus:outline-none">
      <div className="mx-auto w-full max-w-[1280px] px-space-4 pb-20 pt-10 sm:px-space-6 sm:pt-14 lg:px-space-10">
        {/* ── Header — same centered masthead language as Configure ─────── */}
        <header className="hero-enter pb-10 border-b border-deep-forest/10">
          <div className="flex flex-col items-center text-center">
            <p className="inline-flex items-center gap-3 font-body text-[13px] text-muted-forest">
              <span className="inline-flex h-6 items-center rounded-full border border-deep-forest/12 bg-warm-white/70 px-2.5 font-label text-[11px] font-semibold text-deep-forest">
                02 / 04
              </span>
              Three ideas
            </p>

            <h1 className="mt-6 mx-auto max-w-[900px] text-balance font-display font-semibold text-[clamp(2.6rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.04em] text-deep-forest">
              Three directions. <span className="text-primary/85">One to build.</span>
            </h1>

            <p className="mt-6 mx-auto max-w-[620px] text-pretty font-body text-[17px] leading-[1.8] text-muted-ink sm:text-[18px]">
              Each direction answers your brief from a different angle — ranked by fit, with the
              reason visible before you choose.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              <span
                className={
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-label text-[11.5px] font-semibold " +
                  (isFallback
                    ? "border-warning/25 bg-warning-container/60 text-on-warning-container"
                    : "border-primary/20 bg-pale-sage/60 text-deep-forest")
                }
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: isFallback ? "#8A5A19" : LIME }}
                  aria-hidden="true"
                />
                {isFallback ? "Template fallback" : `AI · ${generated.provider ?? "nvidia"}`}
              </span>
              <span className="font-body text-[13px] leading-5 text-muted-forest">
                {isFallback ? "Deterministic template engine" : model ?? "Server engine"}
                {elapsed !== null ? ` · answered in ${(elapsed / 1000).toFixed(1)}s` : ""}
              </span>
            </div>
          </div>
        </header>

        {isFallback && (
          <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-xl border border-warning/25 bg-warning-container/60 px-4 py-3">
            <Icon name="alert-circle" className="mt-0.5 h-4 w-4 shrink-0 text-warning" strokeWidth={2} />
            <p className="font-body text-[13px] leading-6 text-on-warning-container">
              The AI provider could not be reached, so these ideas came from the deterministic
              template engine. They are honest, but more generic than a live model response.
            </p>
          </div>
        )}

        {notice && (
          <p
            role="status"
            className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-pale-sage/70 px-3.5 py-1.5 font-label text-[12px] font-semibold text-deep-forest"
          >
            <Icon name="check-circle-2" className="h-4 w-4 text-primary" strokeWidth={2} />
            {notice}
          </p>
        )}

        {/* ── Three directions — the Landing/Configure journey motif ───── */}
        <section aria-label="Ranked directions" className="mt-8">
          <h2 className="sr-only">Ranked directions</h2>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-6 lg:gap-8">
            {ideas.map((idea, index) => {
              const isActive = active.id === idea.id;
              const isSelected = selectedIdeaId === idea.id;
              const isSaved = savedProjects.some((project) => project.id === idea.id);
              return (
                <li key={idea.id} className="relative flex">
                  <article className="flex w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(idea.id);
                        selectIdea(idea.id);
                      }}
                      aria-pressed={isActive}
                      aria-label={`Inspect ${idea.title}`}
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
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span
                        className={
                          "relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all duration-200 sm:-mt-7 sm:h-14 sm:w-14 " +
                          (isActive
                            ? "border-[#A3C962] bg-[#A3C962] text-deep-forest"
                            : "border-deep-forest/20 bg-warm-white/85 text-primary group-hover:border-primary/45 group-hover:bg-warm-white motion-safe:group-hover:-translate-y-0.5")
                        }
                      >
                        <Icon name={DIRECTION_ICONS[index % DIRECTION_ICONS.length]} className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.75} />
                      </span>

                      <span className="min-w-0 flex-1 sm:flex sm:flex-none sm:flex-col sm:items-center">
                        <span
                          className={
                            "block font-label text-[10.5px] font-semibold uppercase tracking-[0.16em] sm:mt-space-3 sm:text-[11px] sm:tracking-[0.2em] " +
                            (isActive ? "text-primary" : "text-muted-forest")
                          }
                        >
                          {idea.domain}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block font-title text-[15px] leading-snug text-deep-forest sm:mt-space-1 sm:max-w-[26ch] sm:text-[clamp(1.1rem,1.8vw,1.45rem)] sm:leading-tight">
                          {idea.title}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-1.5 font-body text-[12px] leading-5 text-muted-ink sm:justify-center sm:text-[12.5px]">
                          <span>{difficultyLabel(idea.difficulty)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{weeksLabel(idea.duration_weeks)}</span>
                          {idea.fit ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{bandLabel(idea.fit.band)} fit</span>
                            </>
                          ) : null}
                        </span>
                        {(isSelected || isSaved) && (
                          <span className="mt-1.5 flex flex-wrap items-center gap-2 sm:justify-center">
                            {isSelected && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-pale-sage/80 px-2 py-0.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                                <Icon name="check-circle-2" className="h-3 w-3" strokeWidth={2} />
                                Selected
                              </span>
                            )}
                            {isSaved && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-pale-sage/80 px-2 py-0.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                                <Icon name="bookmark-check" className="h-3 w-3" strokeWidth={2} />
                                Saved
                              </span>
                            )}
                          </span>
                        )}
                      </span>
                    </button>
                  </article>

                  {index < ideas.length - 1 && (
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
        </section>

        {/* ── Active direction dossier — Configure panel language ─────── */}
        <section
          key={active.id}
          className="step-enter mt-6 overflow-hidden rounded-2xl border border-deep-forest/12 bg-warm-white/85 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)] backdrop-blur-[1px]"
          aria-label="Project dossier"
        >
          <div className="flex flex-wrap items-start justify-between gap-5 border-b border-deep-forest/8 px-5 py-5 sm:px-7 sm:py-6">
            <div className="flex min-w-0 items-start gap-4">
              <span className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg bg-[#A3C962] px-2 font-label text-[11px] font-semibold tracking-[0.08em] text-deep-forest tabular-nums">
                {String(activeIndex + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full border border-deep-forest/12 bg-warm-white px-2.5 py-0.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-forest">
                    {active.domain}
                  </span>
                  {activePlaced && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-pale-sage/60 px-2.5 py-0.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-primary">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
                      Selected direction
                    </span>
                  )}
                  {activeSaved && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-pale-sage/60 px-2.5 py-0.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-primary">
                      <Icon name="bookmark-check" className="h-3 w-3" strokeWidth={2} />
                      Saved
                    </span>
                  )}
                </div>

                <h2 className="mt-2 break-words font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-deep-forest text-balance">
                  {active.title}
                </h2>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-[13px] text-muted-ink">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="gauge" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                    {difficultyLabel(active.difficulty)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="calendar-days" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                    {weeksLabel(active.duration_weeks)}
                  </span>
                  {active.fit ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
                      {bandLabel(active.fit.band)} fit
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
              <button
                type="button"
                onClick={() => openDeepDive(active.id)}
                className="group inline-flex h-12 items-center justify-between gap-3 rounded-xl bg-[#A3C962] pl-4 pr-2 font-label text-[13px] font-semibold text-deep-forest transition-all duration-200 hover:bg-[#B2D377] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
              >
                <span>Open deep dive</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-deep-forest text-warm-white transition-transform duration-200 group-hover:translate-x-0.5">
                  <Icon name="arrow-right" className="h-4 w-4" strokeWidth={2.25} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => toggleSaved(active.id)}
                aria-pressed={activeSaved}
                title={activeSaved ? "Remove from saved projects" : "Save this project in this browser"}
                className={
                  "inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-4 font-label text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white " +
                  (activeSaved
                    ? "border-primary/35 bg-pale-sage/70 text-deep-forest hover:bg-pale-sage"
                    : "border-deep-forest/15 bg-warm-white text-deep-forest hover:border-deep-forest/35 hover:bg-pale-sage/40")
                }
              >
                <Icon name={activeSaved ? "bookmark-check" : "bookmark"} className="h-4 w-4" strokeWidth={1.9} />
                {activeSaved ? "Saved" : "Save project"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 px-5 py-6 sm:px-7 sm:py-7 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="flex min-w-0 flex-col gap-7">
              <p className="max-w-prose font-body text-[15px] leading-7 text-on-surface-variant text-pretty">
                {active.summary}
              </p>

              {active.why_fits ? (
                <div className="rounded-xl border border-deep-forest/8 bg-[#FCFAF4] px-4 py-4 sm:px-5">
                  <p className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                    Why it fits
                  </p>
                  <p className="mt-2 max-w-prose font-body text-[14px] leading-7 text-deep-forest/90 text-pretty">
                    {active.why_fits}
                  </p>
                </div>
              ) : null}

              {active.features.length > 0 && (
                <section>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                      Key features
                    </h3>
                    <span className="font-body text-[12px] text-muted-forest">
                      {active.features.length} capabilities
                    </span>
                  </div>
                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {active.features.map((feature, featureIndex) => (
                      <li
                        key={featureIndex}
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

              {active.roadmap.length > 0 && (
                <section>
                  <h3 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.015em] text-deep-forest">
                    Roadmap
                  </h3>
                  <ol className="mt-3">
                    {active.roadmap.map((step, stepIndex) => (
                      <li key={stepIndex} className="relative flex gap-3.5 pb-4 last:pb-0">
                        {stepIndex < active.roadmap.length - 1 && (
                          <span
                            className="absolute bottom-0 left-[13px] top-7 w-px bg-deep-forest/10"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-pale-sage/70 font-label text-[11px] font-semibold tabular-nums text-primary">
                          {String(stepIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 break-words pt-1 font-body text-[13.5px] leading-6 text-deep-forest/90">
                          {step}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>

            <aside className="flex flex-col gap-6 rounded-xl border border-deep-forest/10 bg-[#FCFAF4] p-5">
              <section>
                <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                  Fit evidence
                </h3>
                {active.fit ? (
                  <div className="mt-2.5">
                    <FitMeter band={active.fit.band} />
                    <div className="mt-4 flex flex-col gap-3.5">
                      {active.fit.matched_interests.length > 0 && (
                        <div>
                          <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-forest">
                            Matched interests
                          </span>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {active.fit.matched_interests.map((item) => (
                              <span
                                key={`interest-${item}`}
                                className="rounded-md bg-pale-sage/70 px-2 py-1 font-body text-[11.5px] text-deep-forest"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {active.fit.matched_skills.length > 0 && (
                        <div>
                          <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-forest">
                            Matched skills
                          </span>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {active.fit.matched_skills.map((item) => (
                              <span
                                key={`skill-${item}`}
                                className="rounded-md bg-pale-sage/70 px-2 py-1 font-body text-[11.5px] text-deep-forest"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {active.fit.matched_interests.length === 0 && active.fit.matched_skills.length === 0 && (
                        <p className="font-body text-[12.5px] leading-5 text-muted-forest">
                          No named interest or skill matched this direction directly.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 font-body text-[13px] leading-6 text-muted-forest">
                    Fit was not scored for this direction.
                  </p>
                )}
              </section>

              <section>
                <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                  Stack
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {active.stack.length > 0 ? (
                    active.stack.map((tool, toolIndex) => (
                      <span
                        key={toolIndex}
                        className="max-w-full break-words rounded-md border border-deep-forest/10 bg-warm-white px-2 py-1 font-label text-[11px] text-deep-forest"
                      >
                        {tool}
                      </span>
                    ))
                  ) : (
                    <span className="font-body text-[12.5px] text-muted-forest">No stack specified</span>
                  )}
                </div>
              </section>

              {active.skills_used.length > 0 && (
                <section>
                  <h3 className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                    Skills exercised
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {active.skills_used.map((skill, skillIndex) => (
                      <span
                        key={skillIndex}
                        className="rounded-md bg-pale-sage/55 px-2 py-1 font-body text-[11.5px] text-muted-forest"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              <p className="border-t border-deep-forest/10 pt-3 font-body text-[11px] leading-5 text-muted-forest">
                Saved projects are kept in this browser. Your brief, research and documents stay in
                this tab only.
              </p>
            </aside>
          </div>
        </section>

        <SavedProjectsPanel projects={savedProjects} onOpen={openSaved} onRemove={unsaveProject} />

        {/* ── Footer navigation ─────────────────────────────────────────── */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-deep-forest/12 pt-5">
          <a
            href={PAGE_HASH.configure}
            onClick={(event) => onHashLink(event, navigate, "configure")}
            className="inline-flex items-center gap-2 font-label text-[12.5px] font-semibold text-deep-forest transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
          >
            <Icon name="arrow-left" className="h-4 w-4" strokeWidth={2} />
            Back to configure
          </a>
          <span className="font-body text-[12.5px] text-muted-forest">
            Pick a direction above, then open its deep dive when you are ready.
          </span>
        </div>
      </div>
    </main>
  );
}
