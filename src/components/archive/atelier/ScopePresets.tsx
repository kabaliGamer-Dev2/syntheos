import { useRef, type KeyboardEvent } from "react";
import { difficultyLabel, weeksLabel } from "@/lib/format";
import { SCOPE_PRESETS, type ScopePreset } from "@/lib/archive/scope";
import type { Profile } from "@/lib/workspace";

/**
 * Three ruled radio rows that write the real horizon + difficulty fields. The
 * selected state is derived (never stored), so editing weeks/difficulty clears
 * it honestly. Applying is announced once by the section status region.
 */
export default function ScopePresets({
  profile,
  onApply,
}: {
  profile: Profile;
  onApply: (preset: ScopePreset) => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number): void {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % SCOPE_PRESETS.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = (index - 1 + SCOPE_PRESETS.length) % SCOPE_PRESETS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = SCOPE_PRESETS.length - 1;
    else return;
    event.preventDefault();
    const preset = SCOPE_PRESETS[next];
    onApply(preset);
    refs.current[next]?.focus();
  }

  return (
    <div className="if-presets" role="radiogroup" aria-label="Scope preset">
      {SCOPE_PRESETS.map((preset, index) => {
        const selected =
          profile.duration_weeks === preset.weeks && profile.difficulty === preset.difficulty;
        return (
          <label className={`if-preset${selected ? " if-preset--selected" : ""}`} key={preset.id}>
            <input
              ref={(element) => {
                refs.current[index] = element;
              }}
              className="if-sr-only"
              type="radio"
              name="if-scope-preset"
              aria-label={preset.label}
              checked={selected}
              onChange={() => onApply(preset)}
              onKeyDown={(event) => onKeyDown(event, index)}
              tabIndex={selected || index === 0 ? 0 : -1}
            />
            <span className="if-preset__numeral" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="if-preset__body">
              <span className="if-preset__name">{preset.label}</span>
              <span className="if-preset__meta">
                {weeksLabel(preset.weeks)} · {difficultyLabel(preset.difficulty)}
              </span>
            </span>
            <span className="if-preset__radio" aria-hidden="true" />
          </label>
        );
      })}
    </div>
  );
}
