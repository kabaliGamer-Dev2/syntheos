import type { FitBand } from "@/lib/types";
import { bandLabel, bandTicks } from "@/lib/format";

/**
 * Ruled 12-tick measurement meter. The band word is always present, so colour
 * is never the only signal; `role="meter"` carries the numeric band value.
 */
export default function FitMeter({ band }: { band: FitBand }) {
  const ticks = bandTicks(band);
  return (
    <div
      className="if-meter"
      role="meter"
      aria-label={`Fit band: ${bandLabel(band)}`}
      aria-valuemin={0}
      aria-valuemax={12}
      aria-valuenow={ticks}
      aria-valuetext={`Fit band: ${bandLabel(band)}`}
    >
      <div className="if-meter__ticks" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span
            key={index}
            className={`if-meter__tick${index < ticks ? " if-meter__tick--on" : ""}`}
          />
        ))}
      </div>
      <span className="if-meter__band">Fit · {bandLabel(band)}</span>
    </div>
  );
}
