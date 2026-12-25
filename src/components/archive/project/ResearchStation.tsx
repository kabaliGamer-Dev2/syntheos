import type { ReactNode } from "react";
import FallbackNotice from "@/components/archive/ideas/FallbackNotice";
import Button from "@/components/archive/shared/Button";
import Notice from "@/components/archive/shared/Notice";
import Sheet from "@/components/archive/shared/Sheet";
import Skeleton from "@/components/archive/shared/Skeleton";
import type { ResearchDossier } from "@/lib/types";
import type { ResearchState } from "@/lib/workspace";

/**
 * §07 Research dossier. Never auto-fetches: idle explains and offers one action.
 * Only payload fields are rendered, in payload order; empty sections disappear.
 */
function dossierSections(dossier: ResearchDossier): { label: string; body: ReactNode }[] {
  const sections: { label: string; body: ReactNode }[] = [];
  if (dossier.summary.trim().length > 0) {
    sections.push({ label: "Summary", body: <p className="if-prose">{dossier.summary}</p> });
  }
  const lists: { label: string; items: string[] }[] = [
    { label: "Market context", items: dossier.market_context },
    { label: "Existing solutions", items: dossier.existing_solutions },
    { label: "Advanced features", items: dossier.advanced_features },
    { label: "Validation plan", items: dossier.validation_plan },
    { label: "Risks", items: dossier.risks },
  ];
  const gap =
    dossier.gap.trim().length > 0
      ? { label: "The gap", body: <p className="if-prose">{dossier.gap}</p> }
      : null;
  for (const list of lists) {
    if (list.label === "Advanced features" && gap) {
      // Payload order: summary, market, existing, the gap, advanced, validation, risks.
      sections.push(gap);
    }
    if (list.items.length > 0) {
      sections.push({
        label: list.label,
        body: (
          <ul className="if-dossier__list">
            {list.items.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        ),
      });
    }
  }
  return sections;
}

export default function ResearchStation({
  ideaId,
  state,
  onRun,
}: {
  ideaId: string;
  state: ResearchState;
  onRun: () => void;
}) {
  const active = state.status !== "idle" && state.ideaId === ideaId ? state : null;

  if (active === null) {
    return (
      <Sheet className="if-station if-research">
        <p className="if-station__plate">On demand</p>
        <h3 className="if-station__title">Research this sheet</h3>
        <p className="if-prose">
          A dossier adds market context, existing solutions, the gap, advanced features, a validation
          plan and risks. It is generated only when you ask for it, from this idea and your profile.
        </p>
        <Button variant="secondary" onClick={onRun}>
          Run research
        </Button>
      </Sheet>
    );
  }

  if (active.status === "loading") {
    return (
      <Sheet className="if-station if-research">
        <h3 className="if-station__title">Researching this sheet</h3>
        <p className="if-statusline" role="status">
          Building the dossier… requests can take a while; the server queues them.
        </p>
        <Skeleton lines={4} />
      </Sheet>
    );
  }

  if (active.status === "error") {
    return (
      <Sheet className="if-station if-research">
        <h3 className="if-station__title">Research dossier</h3>
        <Notice
          tone="error"
          title="Research failed"
          action={{ label: "Try again", onClick: onRun }}
        >
          {active.message}
        </Notice>
      </Sheet>
    );
  }

  const sections = dossierSections(active.dossier);

  return (
    <Sheet className="if-station if-research">
      <FallbackNotice source={active.source} provider={active.provider} subject="dossier" />
      {sections.length === 0 ? (
        <p className="if-prose if-prose--muted">The dossier arrived without usable sections.</p>
      ) : (
        <div className="if-research__sections">
          {sections.map((section, index) => (
            <div key={section.label} className="if-research__section">
              <p className="if-research__label">
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {section.label}
              </p>
              {section.body}
            </div>
          ))}
        </div>
      )}
      <Button variant="secondary" size="sm" onClick={onRun}>
        Refresh dossier
      </Button>
    </Sheet>
  );
}
