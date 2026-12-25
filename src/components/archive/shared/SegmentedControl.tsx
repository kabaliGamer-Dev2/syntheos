import { useRef, type KeyboardEvent } from "react";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Segmented control with a roving tabindex and arrow-key support. Used for the
 * difficulty choice; exposed as a radiogroup, never as tabs.
 */
export default function SegmentedControl<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  hint?: string;
}) {
  const labelId = `${id}-label`;
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % options.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = (index - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else return;
    event.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div className="if-segmented-field">
      <span className="if-field__label" id={labelId}>
        {label}
      </span>
      <div className="if-segmented" role="radiogroup" aria-labelledby={labelId} id={id}>
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              ref={(element) => {
                refs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={index === activeIndex ? 0 : -1}
              className={`if-segmented__option${selected ? " if-segmented__option--selected" : ""}`}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hint ? <p className="if-field__hint">{hint}</p> : null}
    </div>
  );
}
