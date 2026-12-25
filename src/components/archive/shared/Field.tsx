import { AlertCircle } from "lucide-react";
import { cloneElement, type ReactElement, type ReactNode } from "react";

/**
 * Label + control + hint + error, wired with htmlFor / aria-describedby /
 * aria-invalid. The control is passed as the single child and receives the id.
 */
export default function Field({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  srOnlyLabel = false,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactElement;
  srOnlyLabel?: boolean;
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");
  const child = cloneElement(children as ReactElement<Record<string, unknown>>, {
    id,
    "aria-describedby": describedBy.length > 0 ? describedBy : undefined,
    "aria-invalid": error ? true : undefined,
  });

  return (
    <div className={`if-field${error ? " if-field--invalid" : ""}`}>
      <label className={`if-field__label${srOnlyLabel ? " if-sr-only" : ""}`} htmlFor={id}>
        {label}
        {required ? <span className="if-field__required">Required</span> : null}
      </label>
      {child}
      {hint ? (
        <p className="if-field__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        /* Wired through aria-describedby, not a second live alert: the owning
           view keeps its single role="alert" region for the submit outcome. */
        <p className="if-field__error" id={errorId}>
          <AlertCircle size={14} strokeWidth={1.75} aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
