import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import IconButton from "./IconButton";

const FOCUSABLE =
  "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

/**
 * Destructive-confirmation dialog only. Labelled, modal, Escape closes, focus
 * is trapped and restored, and a control marked `data-autofocus` (the cancel
 * action) receives initial focus.
 */
export default function Dialog({
  open,
  title,
  onClose,
  children,
  actions,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const getFocusable = (): HTMLElement[] =>
      Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);

    const preferred = panel?.querySelector<HTMLElement>("[data-autofocus]") ?? getFocusable()[0] ?? null;
    preferred?.focus();

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="if-dialog-layer">
      <div className="if-dialog-scrim" aria-hidden="true" onClick={() => closeRef.current()} />
      <div className="if-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panelRef}>
        <div className="if-dialog__head">
          <h2 className="if-dialog__title" id={titleId}>
            {title}
          </h2>
          <IconButton
            label="Close dialog"
            icon={<X size={16} strokeWidth={1.75} aria-hidden="true" />}
            size="sm"
            onClick={() => closeRef.current()}
          />
        </div>
        <div className="if-dialog__body">{children}</div>
        {actions ? <div className="if-dialog__actions">{actions}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
