import type { ReactNode } from "react";

/**
 * The shared view frame: the view's single h1, the filing meta plate, optional
 * lead, optional actions. DOM order is the reading order required at every
 * width: h1 → meta → lead → actions. Desktop places the meta in the margin
 * column beside the h1 via CSS grid (it is never an eyebrow above the title).
 */
export default function ViewHeader({
  meta,
  title,
  lead,
  actions,
}: {
  meta: string;
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="if-header">
      <div className="if-grid if-header__grid">
        <div className="if-header__content">
          <h1 className="if-header__title" id="view-title" tabIndex={-1}>
            {title}
          </h1>
        </div>
        <p className="if-header__meta">{meta}</p>
        {lead ? <p className="if-header__lead">{lead}</p> : null}
        {actions ? <div className="if-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}
