import { modelIdTail } from "@/lib/models";
import type { EngineBandState } from "./RunCard";

const STATE_WORD: Record<EngineBandState, string> = {
  managed: "MANAGED",
  untested: "UNTESTED",
  testing: "TESTING",
  armed: "PRIMED",
  invalid: "INVALID",
};

const KEY_CELL: Record<EngineBandState, string> = {
  managed: "Not stored",
  untested: "Stored · untested",
  testing: "Stored · testing",
  armed: "Stored · tested",
  invalid: "Stored · invalid",
};

const SUBLINE: Record<EngineBandState, string> = {
  managed: "Server pool answers.",
  untested: "Test before a long run.",
  testing: "Testing against NVIDIA…",
  armed: "Your key verified.",
  invalid: "Server pool answers instead.",
};

/**
 * The one memorable moment: a warm-white ruled plate that turns forest only when
 * a saved key passed the real verification probe. Every state carries a word and
 * a lamp — colour is never the only signal. Not a live region (KeyVault owns the
 * single announcement).
 */
export default function EngineStatusBand({
  band,
  model,
  modelLabel,
}: {
  band: EngineBandState;
  model: string;
  modelLabel: string;
}) {
  return (
    <div
      className={`if-engineplate if-engineplate--${band}`}
      role="group"
      aria-label="Engine status"
    >
      <div className="if-engineplate__tile">NVIDIA</div>
      <div className="if-engineplate__cell">
        <span className="if-engineplate__label">KEY</span>
        <span className="if-engineplate__value">{KEY_CELL[band]}</span>
      </div>
      <div className="if-engineplate__cell">
        <span className="if-engineplate__label">MODEL</span>
        <span className="if-engineplate__value">
          {modelLabel} <code className="if-engineplate__id">…{modelIdTail(model)}</code>
        </span>
      </div>
      <div className="if-engineplate__cell if-engineplate__cell--state">
        <span className="if-engineplate__label">STATE</span>
        <span className="if-engineplate__state">
          <span className="if-lamp" aria-hidden="true" />
          {STATE_WORD[band]}
        </span>
        <span className="if-engineplate__sub">{SUBLINE[band]}</span>
      </div>
    </div>
  );
}
