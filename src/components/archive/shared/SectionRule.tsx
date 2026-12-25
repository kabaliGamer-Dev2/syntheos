import type { ReactNode } from "react";

/**
 * The section opener implemented once: a full-width hairline carrying a small
 * forest filing tab with the section numeral, then the heading at the body
 * column. The tab labels the rule — it is never an eyebrow above the heading.
 * `margin` fills the ledger margin column (sticky marginalia, chosen lists).
 */
export default function SectionRule({
  id,
  numeral,
  title,
  margin,
  children,
}: {
  id: string;
  numeral: string;
  title: ReactNode;
  margin?: ReactNode;
  children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section className="if-section" aria-labelledby={headingId} id={id}>
      <div className="if-section__rule">
        <span className="if-section__tab" aria-hidden="true">
          {numeral}
        </span>
      </div>
      <div className="if-grid if-section__grid">
        {margin ? <div className="if-section__margin">{margin}</div> : null}
        <h2 className="if-section__title" id={headingId}>
          {title}
        </h2>
        <div className="if-section__content">{children}</div>
      </div>
    </section>
  );
}
