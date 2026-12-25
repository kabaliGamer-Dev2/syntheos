import FitMeter from "@/components/archive/ideas/FitMeter";
import SignalChips from "@/components/archive/ideas/SignalChips";
import SectionRule from "@/components/archive/shared/SectionRule";
import type { ClientIdea } from "@/lib/types";

/**
 * §01 Brief and §02 Why it fits. The brief keeps the sheet summary verbatim, then
 * adds the user's own description from the generation snapshot (never live form
 * state), so the page explains what the project is in the user's terms.
 */
export default function ProjectNarrative({
  idea,
  profileNote,
}: {
  idea: ClientIdea;
  profileNote: string | null;
}) {
  const note = profileNote?.trim() ?? "";
  return (
    <>
      <SectionRule id="if-project-brief" numeral="01" title="Brief">
        <p className="if-prose">{idea.summary}</p>
        <div className="if-briefnote">
          <p className="if-briefnote__plate">YOUR BRIEF · PASSED VERBATIM</p>
          {note.length > 0 ? (
            <p className="if-briefnote__text">{note}</p>
          ) : (
            <p className="if-briefnote__empty">
              No project description was provided — these sheets were composed from interests and
              stack.
            </p>
          )}
        </div>
      </SectionRule>

      <SectionRule id="if-project-fit" numeral="02" title="Why it fits">
        <div className="if-narrative">
          <div className="if-narrative__prose">
            {idea.why_fits ? (
              <p className="if-prose">{idea.why_fits}</p>
            ) : (
              <p className="if-prose if-prose--muted">
                No fit explanation was returned for this sheet.
              </p>
            )}
          </div>
          <div className="if-narrative__evidence">
            {idea.fit ? (
              <FitMeter band={idea.fit.band} />
            ) : (
              <p className="if-prose if-prose--muted">Fit explanation unavailable for this sheet.</p>
            )}
            <SignalChips
              interests={idea.fit?.matched_interests ?? []}
              skills={idea.fit?.matched_skills ?? []}
            />
          </div>
        </div>
      </SectionRule>
    </>
  );
}
