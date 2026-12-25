import { cloneElement, useId, useState, type ReactElement } from "react";

/**
 * Text-only tooltip for icon controls and locked destinations. Appears on
 * hover/focus after 300ms; the child keeps its own accessible name. Escape
 * dismisses it until the pointer/focus leaves (10.5), so a keyboard user can
 * clear the bubble without moving focus.
 */
export default function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  const id = useId();
  const [dismissed, setDismissed] = useState(false);
  const child = children as ReactElement<Record<string, unknown>>;
  const existing = typeof child.props["aria-describedby"] === "string" ? child.props["aria-describedby"] : "";
  const describedBy = existing.length > 0 ? `${existing} ${id}` : id;
  return (
    <span
      className={`if-tooltip${dismissed ? " if-tooltip--dismissed" : ""}`}
      onMouseEnter={() => setDismissed(false)}
      onMouseLeave={() => setDismissed(false)}
      onFocus={() => setDismissed(false)}
      onBlur={() => setDismissed(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
    >
      {cloneElement(child, { "aria-describedby": describedBy })}
      <span className="if-tooltip__bubble" role="tooltip" id={id}>
        {label}
      </span>
    </span>
  );
}
