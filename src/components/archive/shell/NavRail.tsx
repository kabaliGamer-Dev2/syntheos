import { Lock } from "lucide-react";
import { ROUTES, gateFor } from "@/lib/archive/routes";
import type { Gates, ViewId } from "@/lib/workspace";
import BrandMark from "./BrandMark";

/**
 * Desktop (≥1024) forest nav rail, 84px wide. Locked destinations stay visible
 * with an honest reason attached; they are never hidden.
 */
export default function NavRail({
  active,
  gates,
  onNavigate,
}: {
  active: ViewId;
  gates: Gates;
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <aside className="if-rail">
      <div className="if-rail__brand">
        <BrandMark size={28} decorative />
      </div>
      <div className="if-rail__divider" aria-hidden="true" />
      <nav aria-label="Views" className="if-rail__nav">
        <ul className="if-rail__list">
          {ROUTES.map((route) => {
            const gate = gateFor(route.id, gates);
            const locked = !gate.allowed;
            const isActive = route.id === active;
            const Icon = route.icon;
            const reasonId = `if-gate-${route.id}`;
            return (
              <li key={route.id} className="if-rail__cell">
                <a
                  href={route.hash}
                  aria-current={isActive ? "page" : undefined}
                  aria-disabled={locked || undefined}
                  aria-describedby={locked ? reasonId : undefined}
                  className={`if-navitem${isActive ? " if-navitem--active" : ""}${
                    locked ? " if-navitem--locked" : ""
                  }`}
                  onClick={(event) => {
                    event.preventDefault();
                    if (!locked) onNavigate(route.id);
                  }}
                >
                  <span className="if-navitem__iconrow">
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" className="if-navitem__icon" />
                    {locked ? (
                      <Lock
                        size={12}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="if-navitem__lock"
                      />
                    ) : null}
                  </span>
                  <span className="if-navitem__label">{route.label}</span>
                </a>
                {locked && !gate.allowed ? (
                  <span className="if-navitem__reason" id={reasonId} role="tooltip">
                    {gate.reason}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
