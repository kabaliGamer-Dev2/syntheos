import { Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Button from "@/components/archive/shared/Button";
import Field from "@/components/archive/shared/Field";
import IconButton from "@/components/archive/shared/IconButton";
import { INTEREST_POOL, pickRandom } from "@/lib/archive/pools";

function normalize(term: string): string {
  return term.trim().replace(/\s+/g, " ");
}

/**
 * Comma/Enter interest input with parsed specimen chips and one-click removal.
 * Suggestions come from INTEREST_POOL — input vocabulary, never product data.
 */
export default function InterestComposer({
  value,
  onChange,
  error,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  error?: string | null;
}) {
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>(() => pickRandom(INTEREST_POOL, 6));
  // Compose synchronous commits (blur + suggestion click) without losing a draft.
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  function commit(raw: string): void {
    const parts = raw
      .split(",")
      .map(normalize)
      .filter((part) => part.length > 0);
    if (parts.length === 0) {
      setDraft("");
      return;
    }
    const next = [...valueRef.current];
    for (const part of parts) {
      if (!next.some((existing) => existing.toLowerCase() === part.toLowerCase())) next.push(part);
    }
    valueRef.current = next;
    onChange(next);
    setDraft("");
    setSuggestions(pickRandom(INTEREST_POOL, 6));
  }

  function remove(term: string): void {
    const next = valueRef.current.filter((item) => item !== term);
    valueRef.current = next;
    onChange(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
    }
  }

  const remaining = INTEREST_POOL.filter(
    (interest) => !value.some((existing) => existing.toLowerCase() === interest.toLowerCase()),
  );
  const shownSuggestions = suggestions.filter((suggestion) =>
    remaining.some((item) => item.toLowerCase() === suggestion.toLowerCase()),
  );

  return (
    <div className="if-interest">
      <Field
        id="if-interests"
        label="Interests"
        error={error ?? undefined}
        hint="Separate with commas or press Enter. At least one interest or one technology is required."
      >
        <input
          className="if-input"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => commit(draft)}
          placeholder="e.g. healthcare, computer vision"
          autoComplete="off"
          spellCheck={false}
        />
      </Field>

      {value.length > 0 ? (
        <ul className="if-tokenlist" aria-label="Added interests">
          {value.map((interest) => (
            <li key={interest} className="if-token">
              <span className="if-token__text">{interest}</span>
              <IconButton
                label={`Remove ${interest}`}
                icon={<X size={14} strokeWidth={1.75} aria-hidden="true" />}
                size="sm"
                tooltip={false}
                onClick={() => remove(interest)}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {shownSuggestions.length > 0 ? (
        <div className="if-suggest">
          <span className="if-suggest__label" id="if-interest-suggestions">
            Suggestions
          </span>
          <div className="if-suggest__chips" role="group" aria-labelledby="if-interest-suggestions">
            {shownSuggestions.map((suggestion) => (
              <Button
                key={suggestion}
                variant="secondary"
                size="sm"
                icon={<Plus size={14} strokeWidth={1.75} aria-hidden="true" />}
                onClick={() => commit(suggestion)}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      <p className="if-sr-only" role="status">
        {value.length} {value.length === 1 ? "interest" : "interests"} added
      </p>
    </div>
  );
}
