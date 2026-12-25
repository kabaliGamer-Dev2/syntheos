import { useState } from "react";
import { logicCopy } from "./logic-copy";
import Button from "@/components/archive/shared/Button";
import { modelLabel } from "@/lib/models";
import type { EngineSettings, GenerationState, Profile } from "@/lib/workspace";

export type LampState = "idle" | "active" | "done" | "error";

const SCORING_FORMULA = `score = (0.4 × model_score) + (1.2 × matched_interests) + (0.8 × matched_skills)
bands = weak | moderate | strong | excellent      ties → higher model_score`;

const JSON_SHAPE = `{
  "ideas": [{
    "title": "string",
    "domain": "string",
    "summary": "string",
    "why_fits": "string",
    "difficulty": "low | beginner | medium | high | advanced",
    "duration_weeks": 1,
    "features": ["string"],
    "stack": ["string"],
    "skills_used": ["string"],
    "roadmap": ["string"]
  }]
}`;

const JSON_FULL_SHAPE = `{
  "ideas": [
    {
      "title": "string",
      "domain": "string",
      "summary": "string",
      "why_fits": "string",
      "difficulty": "low | beginner | medium | high | advanced",
      "duration_weeks": 1,
      "features": ["string"],
      "stack": ["string"],
      "skills_used": ["string"],
      "roadmap": ["string"]
    }
  ]
}`;

const JSON_PREVIEW = JSON_SHAPE.split("\n").slice(0, 12).join("\n");

const LAMP_WORD: Record<LampState, string> = {
  idle: "Waiting",
  active: "Running",
  done: "Done",
  error: "Failed",
};

/** The five steps share one honest state machine with the pipeline. */
export function pipelineStatuses(generation: GenerationState): LampState[] {
  if (generation.status === "loading") return ["done", "done", "active", "idle", "idle"];
  if (generation.status === "ready") return ["done", "done", "done", "done", "done"];
  if (generation.status === "error") return ["done", "done", "error", "idle", "idle"];
  return ["idle", "idle", "idle", "idle", "idle"];
}

const PIPELINE_TITLES = ["Profile", "Prompt", "Engine", "Guard", "Rank"];

/** §04 margin index: the same five steps as a static ruled list. */
export function PipelineIndex({ statuses }: { statuses: LampState[] }) {
  return (
    <div className="if-pipelineindex" aria-label="Pipeline index">
      <p className="if-plate">PIPELINE</p>
      <ol className="if-pipelineindex__rows">
        {PIPELINE_TITLES.map((title, index) => (
          <li className="if-pipelineindex__row" key={title}>
            <span className="if-pipelineindex__num">{String(index + 1).padStart(2, "0")}</span>
            <span className="if-pipelineindex__name">{title}</span>
            <span className={`if-lamp if-lamp--${statuses[index]}`} aria-hidden="true" />
            <span className="if-pipelineindex__word">{LAMP_WORD[statuses[index]]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The whole machine printed as five live steps: the requirement that the logic
 * be visible, not described. Values come from the real brief, the engine
 * contract and the generation envelope; idle is fully informative.
 */
export default function LogicPipeline({
  profile,
  engine,
  keyStored,
  generation,
  generationError,
}: {
  profile: Profile;
  engine: EngineSettings;
  keyStored: boolean;
  generation: GenerationState;
  generationError: { message: string } | null;
}) {
  const [jsonOpen, setJsonOpen] = useState(false);
  const statuses = pipelineStatuses(generation);
  const ready = generation.status === "ready" ? generation.data : null;
  const receipt = ready?.receipt ?? null;
  const copy = logicCopy(profile, engine);
  const modelShort = modelLabel(engine.model).replace(/^Nemotron\s+\d+\s+/, "");

  const chain: Array<{ label: string; state: string; tone: "live" | "warning" | "idle" }> = [
    {
      label: `01 Your key · ${modelShort}`,
      state: !keyStored
        ? "Not stored"
        : receipt?.key_source === "user"
          ? "Answered"
          : ready
            ? "Bypassed"
            : "Configured",
      tone: receipt?.key_source === "user" ? "live" : keyStored ? "warning" : "idle",
    },
    {
      label: "02 Server pool",
      state: receipt?.key_source === "managed" ? "Answered" : ready ? "Not used" : "Standby",
      tone: receipt?.key_source === "managed" ? "live" : "idle",
    },
    {
      label: "03 Deterministic fallback",
      state: ready?.source === "fallback" ? "Answered" : ready ? "Not used" : "Last resort",
      tone: ready?.source === "fallback" ? "warning" : "idle",
    },
  ];

  const liveLines = [
    copy.profile,
    copy.prompt,
    null,
    ready
      ? `returned ${ready.returnedCount} · discarded ${ready.discardedCount}`
      : generationError
        ? "Last run failed — see the generation bar."
        : "No reply yet · discarded count appears after a run.",
    ready
      ? "Band published per idea · ties → higher model score."
      : "No ranking yet. Scores stay server-side; the band is what ships.",
  ];

  return (
    <div className="if-logic">
      <ol className="if-logic__steps">
        {PIPELINE_TITLES.map((title, index) => {
          const status = statuses[index];
          return (
            <li className="if-logicstep" key={title}>
              <div className="if-logicstep__head">
                <span className="if-logicstep__num">{String(index + 1).padStart(2, "0")}</span>
                <h4 className="if-logicstep__title">{title}</h4>
                <span className="if-logicstep__state">
                  <span className={`if-lamp if-lamp--${status}`} aria-hidden="true" />
                  {LAMP_WORD[status]}
                </span>
              </div>
              <p className="if-logicstep__text">{copy.steps[index]}</p>
              {index === 2 ? (
                <ul className="if-logicstep__chain" aria-label="Engine chain">
                  {chain.map((row) => (
                    <li className="if-logicstep__chainrow" key={row.label}>
                      <span className={`if-lamp if-lamp--${row.tone}`} aria-hidden="true" />
                      <span className="if-logicstep__chainlabel">{row.label}</span>
                      <span className="if-logicstep__chainstate">{row.state}</span>
                    </li>
                  ))}
                </ul>
              ) : liveLines[index] ? (
                <p className="if-logicstep__live">{liveLines[index]}</p>
              ) : null}
              {index === 4 ? (
                <div className="if-logicstep__blocks">
                  <div className="if-codeblock">
                    <p className="if-codeblock__caption">SCORING FORMULA</p>
                    <pre
                      className="if-formula"
                      tabIndex={0}
                      role="group"
                      aria-label="Scoring formula"
                    >
                      {SCORING_FORMULA}
                    </pre>
                  </div>
                  <div className="if-codeblock">
                    <p className="if-codeblock__caption">EXPECTED JSON SHAPE</p>
                    <pre
                      className="if-json"
                      id="if-json-shape"
                      tabIndex={0}
                      role="group"
                      aria-label="Expected JSON shape"
                    >
                      {jsonOpen ? JSON_FULL_SHAPE : JSON_PREVIEW}
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={jsonOpen}
                      aria-controls="if-json-shape"
                      onClick={() => setJsonOpen((open) => !open)}
                    >
                      {jsonOpen ? "Show less" : "Show full shape"}
                    </Button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <p className="if-sr-only" role="status">
        {generation.status === "loading"
          ? "Engine step running"
          : ready
            ? `Guard complete — ${ready.returnedCount} ideas kept`
            : generationError
              ? "Engine step failed"
              : ""}
      </p>
    </div>
  );
}
