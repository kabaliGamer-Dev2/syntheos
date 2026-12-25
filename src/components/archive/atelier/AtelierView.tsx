import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import AtelierHero from "./AtelierHero";
import AtelierIndex from "./AtelierIndex";
import BriefIndex from "./BriefIndex";
import CompositionSummary from "./CompositionSummary";
import EngineContract from "./EngineContract";
import EngineControls from "./EngineControls";
import EngineStatusBand from "./EngineStatusBand";
import GenerateBar from "./GenerateBar";
import GenerationReceipt from "./GenerationReceipt";
import InterestComposer from "./InterestComposer";
import KeyVault from "./KeyVault";
import LanguagePicker from "./LanguagePicker";
import LayerStack from "./LayerStack";
import LogicPipeline, { PipelineIndex, pipelineStatuses } from "./LogicPipeline";
import ModelDeck from "./ModelDeck";
import PreferenceControls from "./PreferenceControls";
import ProjectDescription from "./ProjectDescription";
import RunCard, { type EngineBandState } from "./RunCard";
import ScopePresets from "./ScopePresets";
import SpecificTools from "./SpecificTools";
import Button from "@/components/archive/shared/Button";
import SectionRule from "@/components/archive/shared/SectionRule";
import { verifyKey } from "@/lib/api";
import { difficultyLabel, weeksLabel } from "@/lib/format";
import { displayModelShort, isValidNvidiaKey, modelLabel } from "@/lib/models";
import { INITIAL_KEY_TEST, keyTail, type KeyTestState, type StoredNvidiaKey } from "@/lib/nvidia";
import { isPresetNote, type ScopePreset } from "@/lib/archive/scope";
import {
  type Async,
  type EngineSettings,
  type GenerationState,
  type ModelCatalogue,
  type Profile,
} from "@/lib/workspace";

function validate(profile: Profile): string | null {
  const hasBrief =
    profile.notes.trim().length >= 10 ||
    profile.interests.length > 0 ||
    profile.skills.length > 0 ||
    profile.languages.length > 0 ||
    profile.layers.length > 0;
  if (!hasBrief) {
    return "Write a project description or add at least one interest before generating.";
  }
  return null;
}

function FoldRow({
  id,
  open,
  summary,
  label,
  variant,
  onToggle,
}: {
  id: string;
  open: boolean;
  summary: string;
  label: string;
  variant: "engine" | "logic";
  onToggle: () => void;
}) {
  return (
    <div className={`if-atelier__foldrow if-atelier__foldrow--${variant}`}>
      <Button
        variant="ghost"
        size="sm"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        iconRight={
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className={`if-atelier__chevron${open ? " if-atelier__chevron--open" : ""}`}
          />
        }
      >
        {label}
      </Button>
      <p className="if-atelier__foldsummary">{summary}</p>
    </div>
  );
}

const LOGIC_SESSION_KEY = "ideaforge.atelier.logic-open";

export default function AtelierView({
  profile,
  engine,
  storedKey,
  models,
  generation,
  generationError,
  stale,
  onChange,
  onEngineChange,
  onSaveKey,
  onForgetKey,
  onRetryModels,
  onGenerate,
  onRegenerate,
  onViewStream,
}: {
  profile: Profile;
  engine: EngineSettings;
  storedKey: StoredNvidiaKey | null;
  models: Async<ModelCatalogue>;
  generation: GenerationState;
  generationError: { message: string; code: number; retryable: boolean } | null;
  stale: boolean;
  onChange: (profile: Profile) => void;
  onEngineChange: (engine: EngineSettings) => void;
  onSaveKey: (key: string) => boolean;
  onForgetKey: () => void;
  onRetryModels: () => void;
  onGenerate: (profile: Profile) => void;
  onRegenerate: () => void;
  onViewStream: () => void;
}) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [presetStatus, setPresetStatus] = useState("");
  const [draft, setDraft] = useState(storedKey?.key ?? "");
  const [revealed, setRevealed] = useState(false);
  const [test, setTest] = useState<KeyTestState>(INITIAL_KEY_TEST);
  const [engineOpen, setEngineOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 768px)").matches;
  });
  const [logicOpen, setLogicOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem(LOGIC_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  });

  const pending = generation.status === "loading";

  useEffect(() => {
    if (storedKey) setDraft(storedKey.key);
  }, [storedKey]);

  useEffect(() => {
    try {
      if (logicOpen) window.sessionStorage.setItem(LOGIC_SESSION_KEY, "1");
      else window.sessionStorage.removeItem(LOGIC_SESSION_KEY);
    } catch {
      /* session storage unavailable: disclosure still works */
    }
  }, [logicOpen]);

  function update(next: Profile): void {
    setValidationError(null);
    onChange(next);
  }

  function handleGenerate(): void {
    if (pending) return;
    const problem = validate(profile);
    setValidationError(problem);
    if (problem) {
      window.requestAnimationFrame(() => {
        document.getElementById("if-description")?.focus();
      });
      return;
    }
    onGenerate(profile);
  }

  function applyPreset(preset: ScopePreset): void {
    let next: Profile = {
      ...profile,
      difficulty: preset.difficulty,
      duration_weeks: preset.weeks,
    };
    let announcement = `Preset applied: ${preset.label} — ${preset.weeks} weeks, ${preset.difficulty}.`;
    if (profile.notes.trim().length === 0 || isPresetNote(profile.notes)) {
      next = { ...next, notes: preset.note };
      announcement += " Suggested description added — edit freely.";
    } else {
      announcement += " Your description was kept.";
    }
    setPresetStatus(announcement);
    update(next);
  }

  async function runKeyTest(): Promise<void> {
    const draftValid = isValidNvidiaKey(draft);
    const testedKey = draftValid ? draft.trim() : storedKey?.key;
    if (!testedKey) return;
    setTest({ ...INITIAL_KEY_TEST, status: "testing", testedKey, testedModel: engine.model });
    const result = await verifyKey(testedKey, engine.model);
    if (result.kind === "valid") {
      setTest({
        status: "valid",
        message: null,
        modelsCount: result.modelsCount,
        modelListed: result.modelListed,
        rateLimited: result.rateLimited,
        testedKey,
        testedModel: engine.model,
        testedTail: keyTail(testedKey),
      });
      return;
    }
    setTest({
      ...INITIAL_KEY_TEST,
      status: result.kind === "invalid_key" || result.kind === "model_unavailable" ? "invalid" : "unreachable",
      message:
        result.kind === "invalid_key"
          ? "NVIDIA rejected this key (invalid_key). Check it and try again."
          : result.message,
      testedKey,
      testedModel: engine.model,
      testedTail: keyTail(testedKey),
    });
  }

  function handleDraftChange(next: string): void {
    setDraft(next);
    if (test.status !== "idle") setTest(INITIAL_KEY_TEST);
  }

  function handleSaveKey(): boolean {
    const ok = onSaveKey(draft.trim());
    if (ok) setTest(INITIAL_KEY_TEST);
    return ok;
  }

  function handleForgetKey(): void {
    onForgetKey();
    setDraft("");
    setTest(INITIAL_KEY_TEST);
  }

  function handleEngineChange(next: EngineSettings): void {
    if (next.model !== engine.model && test.status !== "idle") setTest(INITIAL_KEY_TEST);
    onEngineChange(next);
  }

  const band: EngineBandState =
    test.status === "testing"
      ? "testing"
      : test.status === "invalid" || test.status === "forbidden"
        ? "invalid"
        : !storedKey
          ? "managed"
          : test.status === "valid" &&
              test.testedKey === storedKey.key &&
              test.testedModel === engine.model
            ? "armed"
            : "untested";

  const modelShort = displayModelShort(engine.model);
  const currentModelLabel =
    models.status === "ready"
      ? (models.data.models.find((model) => model.id === engine.model)?.label ?? modelLabel(engine.model))
      : modelLabel(engine.model);
  const statuses = pipelineStatuses(generation);
  const summary = `3 sheets · ${difficultyLabel(profile.difficulty)} · ${weeksLabel(
    profile.duration_weeks,
  )} · ${modelShort}`;
  const logicSummary =
    generation.status === "ready"
      ? "5 steps · last run complete"
      : generation.status === "loading"
        ? "5 steps · run in flight"
        : "5 steps · no run yet";

  return (
    <div className="if-view if-atelier if-atelier--v3">
      <div className="if-atelier__frame">
        <div className="if-atelier__main">
          <AtelierHero />
          <AtelierIndex />

          <SectionRule id="if-atelier-brief" numeral="01" title="Brief" margin={<BriefIndex profile={profile} />}>
            <p className="if-section__lead">
              Write the project first. A brief is the only thing the engine reads: your description,
              interests, a stack and the scope you can defend.
            </p>
            <div className="if-atelier__briefbody">
              <ProjectDescription
                value={profile.notes}
                error={validationError}
                onChange={(notes) => update({ ...profile, notes })}
              />
              <InterestComposer
                value={profile.interests}
                error={validationError}
                onChange={(interests) => update({ ...profile, interests })}
              />
              <div className="if-atelier__scope">
                <p className="if-plate">SCOPE PRESETS</p>
                <ScopePresets profile={profile} onApply={applyPreset} />
              </div>
              <div className="if-atelier__constraints" id="if-atelier-constraints">
                <PreferenceControls
                  difficulty={profile.difficulty}
                  weeks={profile.duration_weeks}
                  onChange={(partial) => update({ ...profile, ...partial })}
                />
              </div>
              <p className="if-sr-only" role="status">
                {presetStatus}
              </p>
            </div>
          </SectionRule>

          <SectionRule
            id="if-atelier-stack"
            numeral="02"
            title="Stack"
            margin={<CompositionSummary profile={profile} onChange={onChange} />}
          >
            <p className="if-section__lead">
              Languages are the material; layers are the structure. Both shape every idea; the
              optional tools list is what the fit chips match.
            </p>
            <div className="if-atelier__compose">
              <LanguagePicker
                value={profile.languages}
                onChange={(languages) => update({ ...profile, languages })}
              />
              <LayerStack value={profile.layers} onChange={(layers) => update({ ...profile, layers })} />
            </div>
            <SpecificTools
              layers={profile.layers}
              value={profile.skills}
              onChange={(skills) => update({ ...profile, skills })}
            />
          </SectionRule>

          <SectionRule
            id="if-atelier-engine"
            numeral="03"
            title="Engine"
            margin={<EngineContract engine={engine} profile={profile} />}
          >
            <p className="if-section__lead">
              The engine is a contract: key source, model, and parameters. Nothing is sent until Generate.
            </p>
            <FoldRow
              id="if-atelier-engine-body"
              open={engineOpen}
              summary={`${storedKey ? "Key stored" : "Key not stored"} · ${modelShort} · thinking ${
                engine.enable_thinking ? "on" : "off"
              }`}
              label={engineOpen ? "Hide engine" : "Show engine"}
              variant="engine"
              onToggle={() => setEngineOpen((open) => !open)}
            />
            <div
              className="if-atelier__foldcontent if-atelier__foldcontent--engine"
              id="if-atelier-engine-body"
              hidden={!engineOpen}
            >
              <EngineStatusBand band={band} model={engine.model} modelLabel={modelShort} />
              <KeyVault
                draft={draft}
                revealed={revealed}
                storedKey={storedKey}
                test={test}
                modelLabel={modelShort}
                onDraftChange={handleDraftChange}
                onRevealChange={setRevealed}
                onSave={handleSaveKey}
                onForget={handleForgetKey}
                onTest={() => {
                  void runKeyTest();
                }}
              />
              <ModelDeck
                models={models}
                value={engine.model}
                onSelect={(model) => handleEngineChange({ ...engine, model })}
                onRetry={onRetryModels}
              />
              <EngineControls engine={engine} onChange={handleEngineChange} />
            </div>
          </SectionRule>

          <SectionRule
            id="if-atelier-logic"
            numeral="04"
            title="Logic"
            margin={<PipelineIndex statuses={statuses} />}
          >
            <p className="if-section__lead">
              The whole machine: brief → contract → engine → guard → rank. Nothing hidden behind a spinner.
            </p>
            <FoldRow
              id="if-atelier-logic-body"
              open={logicOpen}
              summary={logicSummary}
              label={logicOpen ? "Hide logic" : "Show logic"}
              variant="logic"
              onToggle={() => setLogicOpen((open) => !open)}
            />
            <div
              className="if-atelier__foldcontent if-atelier__foldcontent--logic"
              id="if-atelier-logic-body"
              hidden={!logicOpen}
            >
              <LogicPipeline
                profile={profile}
                engine={engine}
                keyStored={storedKey !== null}
                generation={generation}
                generationError={generationError}
              />
              <GenerationReceipt generation={generation} />
            </div>
          </SectionRule>

          <RunCard
            variant="strip"
            profile={profile}
            engine={engine}
            modelLabel={currentModelLabel}
            band={band}
            generation={generation}
            stale={stale}
            onRegenerate={onRegenerate}
          />
        </div>

        <div className="if-atelier__rail">
          <RunCard
            variant="card"
            profile={profile}
            engine={engine}
            modelLabel={currentModelLabel}
            band={band}
            generation={generation}
            stale={stale}
            onRegenerate={onRegenerate}
          />
        </div>
      </div>

      <GenerateBar
        pending={pending}
        error={validationError ?? generationError?.message ?? null}
        summary={summary}
        onGenerate={handleGenerate}
        onViewStream={onViewStream}
      />
    </div>
  );
}
