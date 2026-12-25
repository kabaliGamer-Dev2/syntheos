import { Check, Save, MapPin } from "lucide-react";
import Button from "@/components/archive/shared/Button";
import Notice from "@/components/archive/shared/Notice";
import Sheet from "@/components/archive/shared/Sheet";
import { bandLabel, difficultyLabel, weeksLabel } from "@/lib/format";
import type { ClientIdea } from "@/lib/types";
import type { SaveState } from "@/lib/workspace";

/**
 * The title block: rank margin, the view's single h1, and a state marker above
 * the title. The placemark is the first fact about this page (chosen from three
 * sheets); it is real text, not a badge or a tooltip.
 */
export default function ProjectHeader({
  idea,
  rank,
  save,
  onSave,
}: {
  idea: ClientIdea;
  rank: number;
  save: SaveState;
  onSave: () => void;
}) {
  const saving = save.status === "loading" && save.clientId === idea.id;
  const saved = save.status === "ready" && save.clientId === idea.id;
  const saveFailed = save.status === "error" && save.clientId === idea.id;
  const statusValue = saved ? "Saved" : saving ? "Saving" : saveFailed ? "Save failed" : "Not saved";

  return (
    <Sheet as="header" paperStack className="if-projectheader">
      <div className="if-grid if-projectheader__grid">
        <div className="if-projectheader__margin">
          <span className="if-projectheader__rank" aria-hidden="true">
            {String(rank).padStart(2, "0")}
          </span>
          <p className="if-projectheader__meta">
            {idea.domain} · {weeksLabel(idea.duration_weeks)}
          </p>
        </div>

        <div className="if-projectheader__main">
          <p className="if-placemark">
            <MapPin size={18} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />
            <span className="if-placemark__plate">PLACEMARKED</span>
            <span className="if-placemark__note">Chosen from three sheets</span>
          </p>
          <h1 className="if-projectheader__title" id="view-title" tabIndex={-1}>
            {idea.title}
          </h1>
          <p className="if-projectheader__lead">
            {idea.domain} · {difficultyLabel(idea.difficulty)} · {weeksLabel(idea.duration_weeks)}
          </p>
        </div>

        <div className="if-projectheader__block">
          <dl className="if-titleblock">
            <div className="if-titleblock__row">
              <dt>Difficulty</dt>
              <dd>{difficultyLabel(idea.difficulty)}</dd>
            </div>
            <div className="if-titleblock__row">
              <dt>Duration</dt>
              <dd>{weeksLabel(idea.duration_weeks)}</dd>
            </div>
            <div className="if-titleblock__row">
              <dt>Fit</dt>
              <dd>{idea.fit ? bandLabel(idea.fit.band) : "Not provided"}</dd>
            </div>
            <div className="if-titleblock__row">
              <dt>Status</dt>
              <dd>{statusValue}</dd>
            </div>
          </dl>
          {saved ? (
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              disabled
              icon={<Check size={18} strokeWidth={1.75} aria-hidden="true" />}
            >
              Saved
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={saving}
              statusText="Saving…"
              icon={saving ? undefined : <Save size={18} strokeWidth={1.75} aria-hidden="true" />}
              onClick={onSave}
            >
              {saveFailed ? "Retry save" : "Save to workspace"}
            </Button>
          )}
        </div>
      </div>

      {saveFailed ? (
        <div className="if-projectheader__error">
          <Notice tone="error" title="Save failed">
            {save.message} The mentor stays locked until a save succeeds; retry from the button above.
            If the server has no workspace storage, saving will keep failing honestly.
          </Notice>
        </div>
      ) : null}
    </Sheet>
  );
}
