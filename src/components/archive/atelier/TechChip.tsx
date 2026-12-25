import { Check } from "lucide-react";
import { forwardRef, type KeyboardEventHandler } from "react";

export interface TechChipProps {
  skill: string;
  selected: boolean;
  tabIndex: number;
  onToggle: (skill: string) => void;
  onFocus?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLButtonElement>;
}

/**
 * One selectable technology. A real button with aria-pressed; selected state
 * carries a leading Check icon, never colour alone.
 */
const TechChip = forwardRef<HTMLButtonElement, TechChipProps>(function TechChip(
  { skill, selected, tabIndex, onToggle, onFocus, onKeyDown },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={selected}
      tabIndex={tabIndex}
      className={`if-techchip${selected ? " if-techchip--selected" : ""}`}
      onClick={() => onToggle(skill)}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
    >
      {selected ? <Check size={14} strokeWidth={1.75} aria-hidden="true" /> : null}
      <span>{skill}</span>
    </button>
  );
});

export default TechChip;
