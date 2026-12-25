import { Minus, Plus } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { ENGINE_LIMITS } from "@/lib/models";
import type { EngineSettings } from "@/lib/workspace";

interface RangeControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  readout: string;
  valueText: string;
  explanation: string;
  scale: string[];
  onChange: (value: number) => void;
}

function RangeControl({
  id,
  label,
  value,
  min,
  max,
  step,
  readout,
  valueText,
  explanation,
  scale,
  onChange,
}: RangeControlProps) {
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;
  return (
    <div className="if-range">
      <div className="if-range__head">
        <label className="if-range__label" htmlFor={id}>
          {label}
        </label>
        <output className="if-range__readout" htmlFor={id}>
          {readout}
        </output>
      </div>
      <div className="if-range__trackwrap" style={{ "--range-fill": `${percent}%` } as CSSProperties}>
        <span className="if-range__track" aria-hidden="true" />
        <span className="if-range__fill" aria-hidden="true" />
        <span className="if-range__ticks" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((tick) => (
            <span key={tick} />
          ))}
        </span>
        <input
          id={id}
          className="if-range__input"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
      <div className="if-range__scale" aria-hidden="true">
        {scale.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>
      <p className="if-range__explain">{explanation}</p>
    </div>
  );
}

/**
 * The generation contract controls: two explained sliders, a clamped token
 * stepper and a reasoning switch, then the compact contract read-out. Every
 * value is real state; nothing is animated or fabricated.
 */
export default function EngineControls({
  engine,
  onChange,
}: {
  engine: EngineSettings;
  onChange: (engine: EngineSettings) => void;
}) {
  const [tokensDraft, setTokensDraft] = useState(String(engine.max_tokens));

  useEffect(() => {
    setTokensDraft(String(engine.max_tokens));
  }, [engine.max_tokens]);

  function setMaxTokens(raw: number): void {
    const clamped = Math.min(
      ENGINE_LIMITS.maxTokens.max,
      Math.max(ENGINE_LIMITS.maxTokens.min, Math.round(raw / 256) * 256),
    );
    setTokensDraft(String(clamped));
    onChange({ ...engine, max_tokens: clamped });
  }

  function commitTokens(): void {
    const parsed = Number(tokensDraft);
    setMaxTokens(Number.isFinite(parsed) ? parsed : engine.max_tokens);
  }

  const thinkingId = "if-thinking";

  return (
    <div className="if-enginecontrols">
      <h3 className="if-enginecontrols__title">Parameters</h3>
      <div className="if-enginecontrols__ranges">
        <RangeControl
          id="if-temperature"
          label="Temperature"
          value={engine.temperature}
          min={ENGINE_LIMITS.temperature.min}
          max={ENGINE_LIMITS.temperature.max}
          step={ENGINE_LIMITS.temperature.step}
          readout={engine.temperature.toFixed(2)}
          valueText={`Temperature ${engine.temperature.toFixed(2)}`}
          explanation="Higher invents more variety; 1 is balanced. JSON adherence falls above 1.4."
          scale={["0", "0.5", "1", "1.5", "2"]}
          onChange={(temperature) => onChange({ ...engine, temperature })}
        />
        <RangeControl
          id="if-top-p"
          label="Top-p"
          value={engine.top_p}
          min={ENGINE_LIMITS.topP.min}
          max={ENGINE_LIMITS.topP.max}
          step={ENGINE_LIMITS.topP.step}
          readout={engine.top_p.toFixed(2)}
          valueText={`Top-p ${engine.top_p.toFixed(2)}`}
          explanation="Caps the probability mass sampled. 0.95 keeps diversity without drift."
          scale={["0", "0.25", "0.5", "0.75", "1"]}
          onChange={(top_p) => onChange({ ...engine, top_p })}
        />
      </div>

      <div className="if-enginecontrols__row">
        <div className="if-stepper">
          <label className="if-range__label" htmlFor="if-max-tokens">
            Max tokens
          </label>
          <div className="if-stepper__control">
            <button
              type="button"
              className="if-stepper__btn"
              aria-label="Decrease maximum tokens"
              disabled={engine.max_tokens <= ENGINE_LIMITS.maxTokens.min}
              onClick={() => setMaxTokens(engine.max_tokens - ENGINE_LIMITS.maxTokens.step)}
            >
              <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <input
              className="if-input if-stepper__input"
              id="if-max-tokens"
              type="number"
              min={ENGINE_LIMITS.maxTokens.min}
              max={ENGINE_LIMITS.maxTokens.max}
              step={ENGINE_LIMITS.maxTokens.step}
              value={tokensDraft}
              aria-valuetext={`Maximum tokens ${engine.max_tokens}`}
              onChange={(event) => {
                const raw = event.target.value;
                setTokensDraft(raw);
                const parsed = Number(raw);
                if (
                  Number.isFinite(parsed) &&
                  parsed >= ENGINE_LIMITS.maxTokens.min &&
                  parsed <= ENGINE_LIMITS.maxTokens.max
                ) {
                  setMaxTokens(parsed);
                }
              }}
              onBlur={commitTokens}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitTokens();
                }
              }}
            />
            <button
              type="button"
              className="if-stepper__btn"
              aria-label="Increase maximum tokens"
              disabled={engine.max_tokens >= ENGINE_LIMITS.maxTokens.max}
              onClick={() => setMaxTokens(engine.max_tokens + ENGINE_LIMITS.maxTokens.step)}
            >
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <p className="if-range__explain">
            Reply budget, not idea count. 16,384 leaves room for reasoning plus the JSON.
          </p>
        </div>

        <div className="if-switchfield">
          <label className="if-range__label" htmlFor={thinkingId}>
            Reasoning (thinking)
          </label>
          <div className="if-switchrow">
            <label className="if-switch" htmlFor={thinkingId}>
              <input
                id={thinkingId}
                className="if-sr-only"
                type="checkbox"
                role="switch"
                checked={engine.enable_thinking}
                onChange={(event) =>
                  onChange({ ...engine, enable_thinking: event.target.checked })
                }
              />
              <span className="if-switch__track" aria-hidden="true">
                <span className="if-switch__knob" />
              </span>
              <span className="if-switch__word">{engine.enable_thinking ? "On" : "Off"}</span>
            </label>
          </div>
          <p className="if-range__explain">
            Nemotron reasons before answering. On gives better ranked ideas; off is faster.
          </p>
        </div>
      </div>

      <p className="if-enginecontrols__contract">
        <span className="if-plate">CONTRACT</span>
        <span>
          temp {engine.temperature.toFixed(2)} · top-p {engine.top_p.toFixed(2)} · max{" "}
          {engine.max_tokens.toLocaleString("en-US")} · thinking{" "}
          {engine.enable_thinking ? "on" : "off"}
        </span>
      </p>
    </div>
  );
}
