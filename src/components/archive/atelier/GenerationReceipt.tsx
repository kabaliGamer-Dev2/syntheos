import type { GenerationState } from "@/lib/workspace";

/**
 * The truth table for the run, printed after the pipeline. Every value comes from
 * the generation envelope or the server's `engine` receipt; fallback is named,
 * never presented as a live model. Idle and loading are honest states.
 */
export default function GenerationReceipt({ generation }: { generation: GenerationState }) {
  const ready = generation.status === "ready" ? generation.data : null;
  const receipt = ready?.receipt ?? null;

  const sourceWord = ready
    ? ready.source === "fallback"
      ? "Template fallback"
      : "LLM"
    : null;
  const rows: Array<{ label: string; value: string; mono?: boolean; tone?: "warning" }> = [
    {
      label: "Source",
      value:
        sourceWord ??
        (generation.status === "loading"
          ? "Composing…"
          : generation.status === "error"
            ? "Run failed"
            : "No run yet"),
      tone: ready?.source === "fallback" ? "warning" : undefined,
    },
    { label: "Provider", value: receipt?.provider ?? "—" },
    { label: "Model", value: receipt?.model ?? "—", mono: true },
    { label: "Thinking", value: receipt ? (receipt.thinking ? "On" : "Off") : "—" },
    {
      label: "Elapsed",
      value:
        receipt !== null
          ? receipt.elapsed_ms < 100
            ? "instant"
            : `${receipt.elapsed_ms.toLocaleString("en-US")} ms`
          : generation.status === "loading"
            ? "Composing…"
            : "—",
    },
    { label: "Requested", value: ready ? String(ready.requestedCount) : "3" },
    { label: "Returned", value: ready ? String(ready.returnedCount) : "—" },
    { label: "Discarded", value: ready ? String(ready.discardedCount) : "—" },
  ];

  if (generation.status === "idle") {
    return (
      <div className="if-receipt">
        <p className="if-plate">RECEIPT</p>
        <p className="if-receipt__idle">
          No run in this session yet. Values appear here after your first generation.
        </p>
      </div>
    );
  }

  return (
    <div className="if-receipt" aria-busy={generation.status === "loading"}>
      <p className="if-plate">RECEIPT</p>
      <dl className="if-receipt__rows">
        {rows.map((row) => (
          <div className="if-receipt__row" key={row.label}>
            <dt>{row.label}</dt>
            <dd
              className={[
                row.mono ? "if-receipt__mono" : "",
                row.tone === "warning" ? "if-receipt__warn" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
      {ready?.source === "fallback" ? (
        <p className="if-receipt__note">
          The deterministic fallback answered this run; no model is claimed.
        </p>
      ) : null}
    </div>
  );
}
