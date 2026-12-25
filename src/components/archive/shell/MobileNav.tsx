import { Lock } from "lucide-react";
import { ROUTES, gateFor } from "@/lib/archive/routes";
import type { Gates, ViewId } from "@/lib/workspace";

/**
 * Mobile (<1024) fixed bottom nav: six equal destinations, 64px + safe area.
 * Visible labels are short (Atelier, Ideas, Project, Docs, Guide, Settings) but
 * each link's accessible name is the full destination label.
 */
export default function MobileNav({
  active,
  gates,
  onNavigate,
}: {
  active: ViewId;
  gates: Gates;
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <nav aria-label="Views" className="if-nav">
      {ROUTES.map((route) => {
        const gate = gateFor(route.id, gates);
        const locked = !gate.allowed;
        const isActive = route.id === active;
        const Icon = route.icon;
        const reasonId = `if-mobile-gate-${route.id}`;
        return (
          <a
            key={route.id}
            href={route.hash}
            aria-current={isActive ? "page" : undefined}
            aria-disabled={locked || undefined}
            aria-describedby={locked ? reasonId : undefined}
            aria-label={route.label}
            className={`if-navitem if-navitem--bottom${isActive ? " if-navitem--active" : ""}${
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
            <span className="if-navitem__label" aria-hidden="true">
              {route.shortLabel}
            </span>
            {locked && !gate.allowed ? (
              <span className="if-sr-only" id={reasonId}>
                {gate.reason}
              </span>
            ) : null}
          </a>
        );
      })}
    </nav>
  );
}
