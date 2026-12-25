import { AlertCircle, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import Button from "./Button";

export type NoticeTone = "info" | "warning" | "error";

const TONE_ICONS = {
  info: Info,
  warning: TriangleAlert,
  error: AlertCircle,
} as const;

/**
 * Tone-tinted notice with a leading icon and always-present text. No left
 * border strip, no icon-only variant, no dismiss button unless recoverable.
 */
export default function Notice({
  tone,
  title,
  children,
  action,
}: {
  tone: NoticeTone;
  title?: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  const Icon = TONE_ICONS[tone];
  return (
    <div className={`if-notice if-notice--${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="if-notice__icon" />
      <div className="if-notice__body">
        {title ? <p className="if-notice__title">{title}</p> : null}
        <div className="if-notice__text">{children}</div>
        {action ? (
          <Button variant="secondary" size="sm" onClick={action.onClick} className="if-notice__action">
            {action.label}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
