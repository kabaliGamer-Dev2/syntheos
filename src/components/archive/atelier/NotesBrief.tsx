import type { ChangeEvent } from "react";

const MAX = 1000;

/**
 * Optional free-text brief, passed verbatim into the advisor prompt. Counter in
 * the label row; warning ink from 900; a visually hidden status announces only
 * at the thresholds (never per keystroke).
 */
export default function NotesBrief({
  value,
  onChange,
}: {
  value: string;
  onChange: (notes: string) => void;
}) {
  const count = value.length;
  const near = count >= 900;

  return (
    <div className="if-notesbrief">
      <div className="if-notesbrief__labelrow">
        <label className="if-field__label" htmlFor="if-notes">
          Notes for the advisor
        </label>
        <span
          className={`if-notesbrief__count${near ? " if-notesbrief__count--warn" : ""}`}
          id="if-notes-count"
        >
          {count} / 1,000
        </span>
      </div>
      <textarea
        id="if-notes"
        className="if-input if-notesbrief__field"
        value={value}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
        maxLength={MAX}
        placeholder="Optional — scope, must-haves, exclusions…"
        aria-describedby="if-notes-hint if-notes-count"
        spellCheck={false}
      />
      <p className="if-field__hint" id="if-notes-hint">
        Optional — passed verbatim into the advisor prompt. Use it for scope, must-haves, exclusions.
      </p>
      <span className="if-sr-only" role="status">
        {count === 1000
          ? "Notes limit reached"
          : count >= 900
            ? "900 of 1,000 characters used"
            : ""}
      </span>
    </div>
  );
}
