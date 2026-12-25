export type StatusTone = "live" | "warning" | "error" | "idle";

/**
 * A status dot plus an always-present text label: colour is never the only
 * carrier of meaning. Dots are the only 999px-radius elements in the product.
 */
export default function StatusPill({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className={`if-pill if-pill--${tone}`}>
      <span className="if-pill__dot" aria-hidden="true" />
      <span className="if-pill__label">{label}</span>
    </span>
  );
}
