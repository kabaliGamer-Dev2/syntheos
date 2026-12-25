import type { EngineSettings, Profile } from "@/lib/workspace";

/** Read-only print-out of what the engine receives. Never shows the key. */
export default function EngineContract({
  engine,
  profile,
}: {
  engine: EngineSettings;
  profile: Profile;
}) {
  const rows = [
    { label: "Model", value: engine.model, mono: true },
    { label: "Temperature", value: engine.temperature.toFixed(2) },
    { label: "Top-p", value: engine.top_p.toFixed(2) },
    { label: "Max tokens", value: engine.max_tokens.toLocaleString("en-US") },
    { label: "Thinking", value: engine.enable_thinking ? "On" : "Off" },
    { label: "Description", value: `${profile.notes.trim().length} chars` },
    {
      label: "Composition",
      value: `${profile.languages.length} lang · ${profile.layers.length} layers`,
    },
  ];

  return (
    <div className="if-contract" aria-label="Request contract">
      <p className="if-plate if-contract__plate">REQUEST</p>
      <dl className="if-contract__rows">
        {rows.map((row) => (
          <div className="if-contract__row" key={row.label}>
            <dt>{row.label}</dt>
            <dd className={row.mono ? "if-contract__mono" : undefined}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
