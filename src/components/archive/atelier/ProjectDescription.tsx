import type { ChangeEvent } from "react";

const MAX = 1000;

/**
 * The first control: the project description, passed verbatim into every
 * generation/research/document request.
 */
export default function ProjectDescription({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) {
  const count = value.length;
  const near = count >= 900;
  const invalid = error !== null;
  return (
    <div className="if-describe">
      <div className="if-describe__labelrow">
        <label className="if-field__label" htmlFor="if-description">
          Project description
        </label>
        <span
          className={`if-describe__count${near ? " if-describe__count--warn" : ""}`}
          id="if-description-count"
        >
          {count.toLocaleString("en-US")} / 1,000
        </span>
      </div>
      <textarea
        id="if-description"
        className="if-input if-describe__field"
        value={value}
        maxLength={MAX}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
        placeholder="Describe the project you want to build — the problem, who it is for, what you will build, and what you will leave out."
        aria-describedby="if-description-hint if-description-count"
        aria-invalid={invalid}
        aria-errormessage={invalid ? "if-description-error" : undefined}
        spellCheck
      />
      {invalid ? (
        <p className="if-field__error" id="if-description-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="if-field__hint" id="if-description-hint">
        Passed verbatim into every request: the three ideas, the research and all five documents
        read this text.
      </p>
      <span className="if-sr-only" role="status">
        {count >= 900 ? "900 of 1,000 characters used" : ""}
      </span>
    </div>
  );
}
