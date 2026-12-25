import { MapPin } from "lucide-react";
import FitMeter from "./FitMeter";
import SignalChips from "./SignalChips";
import Button from "@/components/archive/shared/Button";
import { bandLabel, difficultyLabel, truncateStack, weeksLabel } from "@/lib/format";
import type { ClientIdea } from "@/lib/types";

export type Genre = "dossier" | "ledger" | "build";

const GENRE_NAME: Record<Genre, string> = {
  dossier: "Narrative dossier",
  ledger: "Feature ledger",
  build: "Build sheet",
};

function Evidence({ idea }: { idea: ClientIdea }) {
  const stack = truncateStack(idea.stack, 6);
  return (
    <div className="if-genre__evidence">
      {idea.fit ? <FitMeter band={idea.fit.band} /> : <p className="if-prose if-prose--muted">Fit unavailable.</p>}
      <SignalChips
        interests={idea.fit?.matched_interests ?? []}
        skills={idea.fit?.matched_skills ?? []}
      />
      {stack.shown.length > 0 ? (
        <div className="if-genre__stack">
          <p className="if-signals__label">Stack</p>
          <ul className="if-signals__chips">
            {stack.shown.map((item, index) => (
              <li key={`${index}-${item}`} className="if-tag if-tag--quiet">
                {item}
              </li>
            ))}
            {stack.more > 0 ? <li className="if-tag if-tag--quiet">+{stack.more} more</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ActionRow({
  idea,
  onPlacemark,
}: {
  idea: ClientIdea;
  onPlacemark: (id: string) => void;
}) {
  return (
    <div className="if-genre__actionrow">
      <Button
        variant="secondary"
        size="md"
        icon={<MapPin size={16} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />}
        aria-label={`Placemark this project: ${idea.title}`}
        onClick={() => onPlacemark(idea.id)}
      >
        Placemark this project
      </Button>
      <span className="if-genre__actionhint">Opens the project sheet.</span>
    </div>
  );
}

/**
 * One idea, one of three genres. The caption/title/metadata/why/fit/stack/action
 * frame is identical across all three; only the composition inside differs.
 */
export default function IdeaSheet({
  idea,
  rank,
  genre,
  placed,
  onPlacemark,
}: {
  idea: ClientIdea;
  rank: number;
  genre: Genre;
  placed: boolean;
  onPlacemark: (id: string) => void;
}) {
  const numeral = String(rank).padStart(2, "0");
  const titleId = `if-idea-${rank}-title`;

  return (
    <article className={`if-genre if-genre--${genre}`} aria-labelledby={titleId}>
      <div className="if-genre__caption">
        <span className="if-genre__rank">{numeral}</span>
        <span className="if-genre__sep" aria-hidden="true">
          ·
        </span>
        <span className="if-genre__genrename">{GENRE_NAME[genre]}</span>
        <span className="if-genre__captionright">
          {placed ? (
            <span className="if-plate if-genre__placed">PLACEMARKED</span>
          ) : idea.fit ? (
            <span className="if-genre__fit">Fit · {bandLabel(idea.fit.band)}</span>
          ) : null}
        </span>
      </div>

      {genre === "dossier" ? (
        <div className="if-genre__dossier">
          <div className="if-genre__margin">
            <p className="if-genre__meta">
              {idea.domain} · {difficultyLabel(idea.difficulty)}
            </p>
            <p className="if-genre__duration">{weeksLabel(idea.duration_weeks)}</p>
          </div>
          <div className="if-genre__narrative">
            <h2 className="if-genre__title" id={titleId}>
              {idea.title}
            </h2>
            <p className="if-genre__lede">{idea.summary}</p>
            <div className="if-genre__note">
              <p className="if-signals__label">Why it fits</p>
              <p className="if-genre__whytext">{idea.why_fits || "No fit explanation was returned."}</p>
            </div>
          </div>
          <div className="if-genre__ledger">
            <Evidence idea={idea} />
          </div>
        </div>
      ) : null}

      {genre === "ledger" ? (
        <div className="if-genre__ledgerlayout">
          <div className="if-genre__ledgerhead">
            <h2 className="if-genre__title" id={titleId}>
              {idea.title}
            </h2>
            <p className="if-genre__meta">
              {idea.domain} · {difficultyLabel(idea.difficulty)} · {weeksLabel(idea.duration_weeks)}
            </p>
            <p className="if-genre__whytext">{idea.why_fits || "No fit explanation was returned."}</p>
          </div>
          <div className="if-genre__inventory">
            <p className="if-signals__label">What you build · {idea.features.length} items</p>
            {idea.features.length > 0 ? (
              <ol className="if-genre__features">
                {idea.features.map((feature, index) => (
                  <li key={`${index}-${feature}`}>
                    <span className="if-genre__featurenum">{String(index + 1).padStart(2, "0")}</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="if-prose if-prose--muted">No features were returned.</p>
            )}
          </div>
          <div className="if-genre__ledgeraside">
            <Evidence idea={idea} />
          </div>
        </div>
      ) : null}

      {genre === "build" ? (
        <div className="if-genre__buildlayout">
          <div className="if-genre__buildtitle">
            <h2 className="if-genre__title" id={titleId}>
              {idea.title}
            </h2>
            <p className="if-genre__meta">
              {idea.domain} · {difficultyLabel(idea.difficulty)} · {weeksLabel(idea.duration_weeks)}
            </p>
            <p className="if-genre__whytext">{idea.why_fits || "No fit explanation was returned."}</p>
          </div>
          <div className="if-genre__spine">
            <p className="if-signals__label">Build spine</p>
            {idea.roadmap.length > 0 ? (
              <ol className="if-genre__spinerows">
                {idea.roadmap.map((step, index) => (
                  <li key={`${index}-${step}`}>
                    <span className="if-genre__spinenum">{String(index + 1).padStart(2, "0")}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="if-prose if-prose--muted">No build order was returned.</p>
            )}
          </div>
          <div className="if-genre__buildaside">
            <div className="if-genre__checklist">
              <p className="if-signals__label">What ships</p>
              <ul className="if-genre__checks">
                {idea.features.slice(0, 6).map((feature, index) => (
                  <li key={`${index}-${feature}`}>{feature}</li>
                ))}
              </ul>
            </div>
            <Evidence idea={idea} />
          </div>
        </div>
      ) : null}

      <ActionRow idea={idea} onPlacemark={onPlacemark} />
    </article>
  );
}
