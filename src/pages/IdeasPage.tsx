import { useApp } from "@/app/store";
import { PAGE_HASH, onHashLink, useRoute } from "@/app/routes";
import { Icon } from "@/components/Icon";
import { bandLabel, difficultyLabel, weeksLabel } from "@/lib/format";

const LIME = "#A3C962";

/**
 * IdeasPage — the results screen the atelier lands on after the AI answers.
 * Renders the three generated projects side by side; each card carries its own
 * problem, fit evidence, features, stack and roadmap. The visitor placemarks
 * one project, which becomes the selected idea for the deep dive.
 */
export default function IdeasPage() {
  const { navigate } = useRoute();
  const { generated, selectedIdeaId, selectIdea } = useApp();

  if (!generated) {
    return (
      <main id="main-content" tabIndex={-1} className="flex-1 w-full focus:outline-none">
        <div className="w-full max-w-[1120px] mx-auto px-space-4 sm:px-space-8 py-16">
          <div className="max-w-2xl mx-auto rounded-2xl border border-deep-forest/12 bg-warm-white/85 p-8 text-center shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)]">
            <span className="inline-flex items-center gap-2 rounded-full bg-pale-sage px-3 py-1 font-label text-[11px] font-semibold text-primary">
              <Icon name="sparkles" className="w-3.5 h-3.5" strokeWidth={2} />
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
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-deep-forest px-5 py-2.5 font-label text-[13px] font-semibold text-warm-white transition-colors hover:bg-primary"
            >
              Configure the brief
              <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
            </a>
          </div>
        </div>
      </main>
    );
  }

  const ideas = generated.ideas;
  const isFallback = generated.source === "fallback";
  const model = generated.receipt?.model ?? null;
  const elapsed = typeof generated.receipt?.elapsed_ms === "number" ? generated.receipt.elapsed_ms : null;
  const selected = ideas.find((idea) => idea.id === selectedIdeaId) ?? null;

  return (
    <main id="main-content" tabIndex={-1} className="flex-1 w-full focus:outline-none">
      <div className="w-full max-w-[1280px] mx-auto px-space-4 sm:px-space-6 lg:px-space-10 pt-10 sm:pt-12 pb-20">
        <header className="hero-enter pb-8 border-b border-deep-forest/10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-3 font-body text-[13px] text-muted-forest">
                <span className="inline-flex h-6 items-center rounded-full border border-deep-forest/12 bg-warm-white/70 px-2.5 font-label text-[11px] font-semibold text-deep-forest">
                  02 / 04
                </span>
                Three ideas
              </p>
              <h1 className="mt-4 max-w-[760px] font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-deep-forest text-balance">
                Three different projects, <span className="text-primary/85">ranked by fit.</span>
              </h1>
              <p className="mt-3 max-w-[640px] font-body text-[15px] leading-7 text-muted-ink text-pretty">
                Each direction tackles a different problem for a different user. Placemark the one
                you want to build; it becomes the project for your deep dive.
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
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
              <span className="font-mono text-[11px] text-muted-forest">
                {model ?? "deterministic templates"}
                {elapsed !== null ? ` · ${(elapsed / 1000).toFixed(1)}s` : ""}
              </span>
            </div>
          </div>
        </header>

        {isFallback && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-warning/25 bg-warning-container/60 px-4 py-3">
            <Icon name="alert-circle" className="mt-0.5 h-4 w-4 shrink-0 text-warning" strokeWidth={2} />
            <p className="font-body text-[13px] leading-6 text-on-warning-container">
              The AI provider could not be reached, so these ideas came from the deterministic
              template engine. They are honest, but more generic than a live model response.
            </p>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          {ideas.map((idea, index) => {
            const placed = selectedIdeaId === idea.id;
            return (
              <article
                key={idea.id}
                className={
                  "hero-enter flex h-full flex-col rounded-2xl border p-5 sm:p-6 transition-all duration-200 " +
                  (placed
                    ? "border-primary/50 bg-primary/[0.06] shadow-[0_24px_60px_-40px_rgba(20,41,27,0.5)]"
                    : "border-deep-forest/12 bg-warm-white/80 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)]")
                }
                style={{ animationDelay: `${60 + index * 70}ms` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-[14px] font-semibold tabular-nums text-primary/70">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="rounded-full border border-deep-forest/12 bg-warm-white px-2.5 py-1 font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-forest">
                    {idea.domain}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-[22px] font-semibold leading-[1.15] tracking-[-0.02em] text-deep-forest text-balance">
                  {idea.title}
                </h2>
                <p className="mt-3 font-body text-[13.5px] leading-6 text-muted-ink text-pretty">
                  {idea.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-pale-sage/60 px-2.5 py-1 font-label text-[11px] text-deep-forest">
                    <Icon name="gauge" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                    {difficultyLabel(idea.difficulty)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-pale-sage/60 px-2.5 py-1 font-label text-[11px] text-deep-forest">
                    <Icon name="calendar-days" className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                    {weeksLabel(idea.duration_weeks)}
                  </span>
                  {idea.fit ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-warm-white px-2.5 py-1 font-label text-[11px] font-semibold text-primary">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: LIME }}
                        aria-hidden="true"
                      />
                      {bandLabel(idea.fit.band)} fit
                    </span>
                  ) : null}
                </div>

                {idea.fit && (idea.fit.matched_interests.length > 0 || idea.fit.matched_skills.length > 0) ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {idea.fit.matched_interests.map((item) => (
                      <span
                        key={`interest-${item}`}
                        className="rounded-md bg-[#F3EFE4] px-2 py-1 font-body text-[11px] text-muted-forest"
                      >
                        interest · {item}
                      </span>
                    ))}
                    {idea.fit.matched_skills.map((item) => (
                      <span
                        key={`skill-${item}`}
                        className="rounded-md bg-[#F3EFE4] px-2 py-1 font-body text-[11px] text-muted-forest"
                      >
                        skill · {item}
                      </span>
                    ))}
                  </div>
                ) : null}

                {idea.why_fits ? (
                  <p className="mt-4 border-l-2 border-[#A3C962] pl-3 font-body text-[12.5px] leading-5 text-muted-forest">
                    <span className="font-semibold text-deep-forest">Why it fits: </span>
                    {idea.why_fits}
                  </p>
                ) : null}

                {idea.features.length > 0 && (
                  <div className="mt-4">
                    <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                      Key features
                    </span>
                    <ul className="mt-2 space-y-1.5">
                      {idea.features.slice(0, 5).map((feature, featureIndex) => (
                        <li
                          key={featureIndex}
                          className="flex items-start gap-2 font-body text-[12.5px] leading-5 text-deep-forest/90"
                        >
                          <Icon
                            name="check"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                            strokeWidth={2.4}
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {idea.stack.length > 0 && (
                  <div className="mt-4">
                    <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                      Stack
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {idea.stack.map((tool, toolIndex) => (
                        <span
                          key={toolIndex}
                          className="rounded-md border border-deep-forest/10 bg-warm-white px-2 py-1 font-label text-[11px] text-deep-forest"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {idea.roadmap.length > 0 && (
                  <div className="mt-4">
                    <span className="font-label text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-forest">
                      Roadmap
                    </span>
                    <ol className="mt-2 space-y-1.5">
                      {idea.roadmap.slice(0, 6).map((step, stepIndex) => (
                        <li
                          key={stepIndex}
                          className="flex items-start gap-2 font-body text-[12px] leading-5 text-muted-ink"
                        >
                          <span className="mt-0.5 font-label text-[10px] tabular-nums text-muted-forest/70">
                            {String(stepIndex + 1).padStart(2, "0")}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => selectIdea(idea.id)}
                  aria-pressed={placed}
                  className={
                    "mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 font-label text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white " +
                    (placed
                      ? "bg-deep-forest text-warm-white"
                      : "bg-[#A3C962] text-deep-forest hover:bg-[#B2D377]")
                  }
                >
                  <Icon
                    name={placed ? "check-circle-2" : "circle-dot"}
                    className="h-4 w-4"
                    strokeWidth={2}
                  />
                  {placed ? "Project selected" : "Placemark this project"}
                </button>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-deep-forest/12 pt-5">
          <a
            href={PAGE_HASH.configure}
            onClick={(event) => onHashLink(event, navigate, "configure")}
            className="inline-flex items-center gap-2 font-label text-[12.5px] font-semibold text-deep-forest transition-colors hover:text-primary"
          >
            <Icon name="arrow-left" className="h-4 w-4" strokeWidth={2} />
            Back to configure
          </a>
          <span className="font-body text-[12.5px] text-muted-forest">
            {selected
              ? `Selected: ${selected.title} — the deep dive for this project is next.`
              : "Select a project to carry it into the deep dive."}
          </span>
        </div>
      </div>
    </main>
  );
}
