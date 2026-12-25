import type { ReactNode } from "react";
import Button from "./Button";

/**
 * Editorial empty state on the ledger grid, not a full-bleed slab: the numeral
 * lives in the margin column (as every section numeral does), the heading and
 * body start at the content column, and the page keeps its stone ground.
 */
export default function EmptyState({
  numeral = "00",
  title,
  body,
  action,
  gated = false,
}: {
  numeral?: string;
  title: string;
  body: ReactNode;
  action?: { label: string; onClick: () => void };
  /** Attach the numeral as a filing tab to the preceding header rule. */
  gated?: boolean;
}) {
  return (
    <section className={`if-empty${gated ? " if-empty--gated" : ""}`}>
      {gated ? null : <div className="if-empty__rule" aria-hidden="true" />}
      <div className="if-empty__grid">
        <span className="if-empty__numeral" aria-hidden="true">
          {numeral}
        </span>
        <div className="if-empty__body">
          <h2 className="if-empty__title">{title}</h2>
          <p className="if-empty__text">{body}</p>
          {action ? (
            <Button variant="primary" size="md" onClick={action.onClick}>
              {action.label}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
