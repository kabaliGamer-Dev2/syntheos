import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import Button from "@/components/archive/shared/Button";
import Notice from "@/components/archive/shared/Notice";
import { isValidModelId } from "@/lib/models";
import type { ModelCatalogue } from "@/lib/workspace";
import type { Async } from "@/lib/workspace";

/**
 * Two real model cards from `GET /api/models` (radio group) plus an advanced
 * custom-id disclosure. Nothing is hardcoded as a live value: loading shows
 * skeleton geometry, failure shows an honest notice with Retry.
 */
export default function ModelDeck({
  models,
  value,
  onSelect,
  onRetry,
}: {
  models: Async<ModelCatalogue>;
  value: string;
  onSelect: (id: string) => void;
  onRetry: () => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const catalogue = models.status === "ready" ? models.data : null;
  const builtInIds = catalogue ? catalogue.models.map((model) => model.id) : [];
  const isCustom = catalogue !== null && !builtInIds.includes(value);
  const defaultId = catalogue?.default_model ?? "";

  function applyCustom(): void {
    const trimmed = customDraft.trim();
    if (!isValidModelId(trimmed)) {
      setCustomError(
        "Use the vendor/model form — letters, numbers, dot, dash and one slash.",
      );
      return;
    }
    setCustomError(null);
    onSelect(trimmed);
    setAnnouncement(`Custom model selected: ${trimmed}`);
  }

  function clearCustom(): void {
    setCustomDraft("");
    setCustomError(null);
    onSelect(defaultId || value);
    setAnnouncement("Custom model cleared — the default model is selected.");
  }

  return (
    <div className="if-modeldeck">
      <div className="if-modeldeck__head">
        <h3 className="if-modeldeck__title" id="if-models-label">
          Model
        </h3>
        <span className="if-modeldeck__note">NVIDIA · thinking capable</span>
      </div>

      {models.status === "loading" || models.status === "idle" ? (
        <div className="if-modeldeck__grid" aria-busy="true" aria-label="Loading model catalogue">
          {[0, 1].map((index) => (
            <div className="if-modelcard if-modelcard--skeleton" key={index}>
              <span className="if-skelblock if-modelcard__skel if-modelcard__skel--title" />
              <span className="if-skelblock if-modelcard__skel if-modelcard__skel--id" />
              <span className="if-skelblock if-modelcard__skel if-modelcard__skel--text" />
            </div>
          ))}
        </div>
      ) : models.status === "error" ? (
        <div className="if-modeldeck__error">
          <Notice tone="warning" title="Model catalogue unavailable">
            {models.message} Using the server&apos;s configured default.
          </Notice>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : (
        <div
          className="if-modeldeck__grid"
          role="radiogroup"
          aria-labelledby="if-models-label"
        >
          {(catalogue?.models ?? []).map((model) => {
            const selected = model.id === value;
            return (
              <label
                className={`if-modelcard${selected ? " if-modelcard--selected" : ""}`}
                key={model.id}
              >
                <input
                  className="if-sr-only"
                  type="radio"
                  name="if-model"
                  checked={selected}
                  onChange={() => onSelect(model.id)}
                />
                <span className="if-modelcard__top">
                  <span className="if-modelcard__radio" aria-hidden="true" />
                  <span className="if-modelcard__name">{model.label}</span>
                  {model.id === defaultId ? (
                    <span className="if-modelcard__default">DEFAULT</span>
                  ) : null}
                </span>
                <span className="if-modelcard__params">
                  <span className="if-modelcard__param">
                    <span className="if-modelcard__param-label">TOTAL</span>
                    <span className="if-modelcard__param-value">{model.totalParams}</span>
                  </span>
                  <span className="if-modelcard__param">
                    <span className="if-modelcard__param-label">ACTIVE</span>
                    <span className="if-modelcard__param-value">{model.activeParams}</span>
                  </span>
                </span>
                <code className="if-modelcard__id">{model.id}</code>
                <span className="if-modelcard__blurb">{model.blurb}</span>
                <span className="if-modelcard__foot">
                  <span className="if-lamp if-lamp--live" aria-hidden="true" />
                  Thinking
                  <span className="if-modelcard__thinking">{model.thinking ? "on" : "off"}</span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {isCustom && catalogue ? (
        <div className="if-modeldeck__customrow" aria-label="Custom model selected">
          <Check size={14} strokeWidth={1.75} aria-hidden="true" />
          <code>{value}</code>
          <button type="button" className="if-btn if-btn--ghost if-btn--sm" onClick={clearCustom}>
            Clear
          </button>
        </div>
      ) : null}

      <div className="if-modeldeck__more">
        <Button
          variant="ghost"
          fullWidth
          aria-expanded={moreOpen}
          aria-controls="if-custom-model"
          iconRight={
            <ChevronDown
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
              className={`if-modeldeck__chevron${moreOpen ? " if-modeldeck__chevron--open" : ""}`}
            />
          }
          onClick={() => setMoreOpen((open) => !open)}
        >
          Use a custom NVIDIA model
        </Button>
        {moreOpen ? (
          <div className="if-modeldeck__custom" id="if-custom-model">
            <label className="if-field__label" htmlFor="if-custom-model-id">
              Custom model id
            </label>
            <div className="if-modeldeck__customrow">
              <input
                className="if-input if-modelcard__input"
                id="if-custom-model-id"
                type="text"
                value={customDraft}
                placeholder="nvidia/nemotron-3-ultra-550b-a55b"
                spellCheck={false}
                autoComplete="off"
                aria-invalid={customError ? true : undefined}
                aria-describedby="if-custom-model-hint if-custom-model-error"
                onChange={(event) => {
                  setCustomDraft(event.target.value);
                  setCustomError(null);
                }}
              />
              <Button variant="secondary" size="sm" onClick={applyCustom}>
                Use this model
              </Button>
            </div>
            <p className="if-field__hint" id="if-custom-model-hint">
              vendor/model — e.g. nvidia/nemotron-3-ultra-550b-a55b
            </p>
            {customError ? (
              <p className="if-field__error" id="if-custom-model-error">
                {customError}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <p className="if-sr-only" role="status">
        {announcement}
      </p>
    </div>
  );
}
