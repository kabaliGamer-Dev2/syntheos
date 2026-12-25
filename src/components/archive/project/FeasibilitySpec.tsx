import { bandLabel, difficultyLabel, weeksLabel } from "@/lib/format";
import type { ClientIdea } from "@/lib/types";

/** §05 feasibility spec table — only fields the payload actually carries. */
export default function FeasibilitySpec({ idea }: { idea: ClientIdea }) {
  return (
    <dl className="if-spec">
      <div className="if-spec__row">
        <dt>Difficulty</dt>
        <dd>{difficultyLabel(idea.difficulty)}</dd>
      </div>
      <div className="if-spec__row">
        <dt>Duration</dt>
        <dd>{weeksLabel(idea.duration_weeks)}</dd>
      </div>
      <div className="if-spec__row">
        <dt>Fit band</dt>
        <dd>{idea.fit ? bandLabel(idea.fit.band) : "Not provided"}</dd>
      </div>
    </dl>
  );
}
