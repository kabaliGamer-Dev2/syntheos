import { useEffect, useRef, type KeyboardEvent } from "react";
import { DOC_DISPLAY, DOC_KEYS, type DocKey } from "@/lib/format";

/**
 * The five core documents with a roving-tabindex navigator (arrows/Home/End).
 * On the mobile tab strip the active item is scrolled into view horizontally so
 * an off-screen document never becomes untraceable. AgentHandoff is deliberately
 * not in this list: it is not one of the five.
 */
export default function DocumentNav({
  active,
  onSelect,
}: {
  active: DocKey;
  onSelect: (key: DocKey) => void;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const index = DOC_KEYS.indexOf(active);
    refs.current[index]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
  }, [active]);

  function focusAt(index: number): void {
    const next = (index + DOC_KEYS.length) % DOC_KEYS.length;
    onSelect(DOC_KEYS[next]);
    refs.current[next]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      focusAt(index + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusAt(DOC_KEYS.length - 1);
    }
  }

  return (
    <nav className="if-docnav" aria-label="Project documents">
      <p className="if-docnav__plate">Documents</p>
      <ul className="if-docnav__list">
        {DOC_KEYS.map((key, index) => {
          const current = key === active;
          return (
            <li key={key} className="if-docnav__cell">
              <button
                ref={(element) => {
                  refs.current[index] = element;
                }}
                type="button"
                className={`if-docnav__item${current ? " if-docnav__item--active" : ""}`}
                aria-current={current ? "true" : undefined}
                aria-label={DOC_DISPLAY[key].name}
                tabIndex={current ? 0 : -1}
                onClick={() => onSelect(key)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span className="if-docnav__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="if-docnav__name">{DOC_DISPLAY[key].name}</span>
                <span className="if-docnav__short" aria-hidden="true">
                  {DOC_DISPLAY[key].short}
                </span>
                <span className="if-docnav__caption">{DOC_DISPLAY[key].caption}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="if-docnav__note">
        The AGENTS.md handoff is assembled in-browser and is not one of these five documents.
      </p>
    </nav>
  );
}
