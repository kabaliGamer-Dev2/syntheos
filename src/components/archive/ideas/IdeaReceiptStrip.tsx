import type { GeneratedResult } from "@/lib/workspace";

/**
 * The receipt carried onto Ideas: reads the engine/model/time from the real
 * response envelope. Renders only for a ready generation; fallback is named and
 * never presented as a live model. No focusables.
 */
export default function IdeaReceiptStrip({ result }: { result: GeneratedResult }) {
  const fallback = result.source === "fallback";
  const receipt = result.receipt;

  return (
    <div className="if-receiptstrip" aria-label="Generation receipt">
      <div className="if-receiptstrip__cell">
        <span className="if-receiptstrip__label">ENGINE</span>
        {fallback ? (
          <span className="if-receiptstrip__value if-receiptstrip__value--warn">
            <span className="if-lamp if-lamp--warning" aria-hidden="true" />
            TEMPLATE FALLBACK
            <span className="if-receiptstrip__sub">deterministic</span>
          </span>
        ) : (
          <span className="if-receiptstrip__value">
            <code className="if-receiptstrip__mono">{receipt?.model ?? result.engine.model}</code>
            <span className="if-receiptstrip__sub">
              {receipt ? (receipt.thinking ? "thinking on" : "thinking off") : "—"}
            </span>
          </span>
        )}
      </div>
      <div className="if-receiptstrip__cell">
        <span className="if-receiptstrip__label">SHEETS</span>
        <span className="if-receiptstrip__value">
          {result.returnedCount} / {result.requestedCount} returned · {result.discardedCount} discarded
        </span>
      </div>
      <div className="if-receiptstrip__cell">
        <span className="if-receiptstrip__label">TIME</span>
        <span className="if-receiptstrip__value if-receiptstrip__tabular">
          {receipt
            ? receipt.elapsed_ms < 100
              ? "instant"
              : `${receipt.elapsed_ms.toLocaleString("en-US")} ms`
            : "—"}
        </span>
      </div>
    </div>
  );
}
