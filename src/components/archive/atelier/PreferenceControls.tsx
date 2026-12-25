import { useEffect, useState } from "react";
import Field from "@/components/archive/shared/Field";
import SegmentedControl from "@/components/archive/shared/SegmentedControl";
import { DIFFICULTY_OPTIONS } from "@/lib/format";
import type { Difficulty } from "@/lib/types";

/** Difficulty (segmented, roving) + weeks (1–52), inside §01 Brief. */
export default function PreferenceControls({
  difficulty,
  weeks,
  onChange,
}: {
  difficulty: Difficulty;
  weeks: number;
  onChange: (partial: { difficulty?: Difficulty; duration_weeks?: number }) => void;
}) {
  const [weeksDraft, setWeeksDraft] = useState(String(weeks));

  useEffect(() => {
    setWeeksDraft(String(weeks));
  }, [weeks]);

  function commitWeeks(): void {
    const parsed = Number(weeksDraft);
    const clamped = Number.isFinite(parsed) ? Math.min(52, Math.max(1, Math.round(parsed))) : 12;
    setWeeksDraft(String(clamped));
    onChange({ duration_weeks: clamped });
  }

  return (
    <div className="if-prefs">
      <SegmentedControl
        id="if-difficulty"
        label="Difficulty"
        options={DIFFICULTY_OPTIONS}
        value={difficulty}
        onChange={(value) => onChange({ difficulty: value })}
        hint="The target level the ideas are pitched at."
      />
      <Field
        id="if-weeks"
        label="Weeks available"
        hint="1–52 weeks. The roadmap is scaled to this."
      >
        <input
          className="if-input"
          type="number"
          min={1}
          max={52}
          inputMode="numeric"
          value={weeksDraft}
          onChange={(event) => {
            const raw = event.target.value;
            setWeeksDraft(raw);
            const parsed = Number(raw);
            if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 52) {
              onChange({ duration_weeks: Math.round(parsed) });
            }
          }}
          onBlur={commitWeeks}
        />
      </Field>
    </div>
  );
}
