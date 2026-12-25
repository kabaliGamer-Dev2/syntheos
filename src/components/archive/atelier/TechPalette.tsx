import { useRef, useState, type KeyboardEvent } from "react";
import TechChip from "./TechChip";
import { TECH_GROUPS, TECH_TOTAL, type TechGroup } from "@/lib/tech";

/** One category row: label in the margin column, keyboard-roving chips beside it. */
function PaletteGroup({
  group,
  selected,
  onToggle,
}: {
  group: TechGroup;
  selected: string[];
  onToggle: (skill: string) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelId = `if-palette-${group.id}`;

  function focusAt(index: number): void {
    const next = (index + group.skills.length) % group.skills.length;
    setActiveIndex(next);
    refs.current[next]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusAt(index + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusAt(group.skills.length - 1);
    }
  }

  return (
    <div className="if-palette__row" role="group" aria-labelledby={labelId}>
      <p className="if-palette__label" id={labelId}>
        {group.label}
      </p>
      <div className="if-palette__chips">
        {group.skills.map((skill, index) => (
          <TechChip
            key={skill}
            ref={(element) => {
              refs.current[index] = element;
            }}
            skill={skill}
            selected={selected.includes(skill)}
            tabIndex={index === activeIndex ? 0 : -1}
            onFocus={() => setActiveIndex(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}

/** The nine grouped technology categories, all 54 SKILL_POOL names, none invented. */
export default function TechPalette({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (skill: string) => void;
}) {
  return (
    <div className="if-palette">
      <p className="if-palette__hint">
        {selected.length} of {TECH_TOTAL} technologies chosen. Use arrow keys to move inside a
        category.
      </p>
      {TECH_GROUPS.map((group) => (
        <PaletteGroup key={group.id} group={group} selected={selected} onToggle={onToggle} />
      ))}
    </div>
  );
}
