import { useEffect, useRef, useState } from "react";
import { XCircle } from "lucide-react";
import Button from "@/components/archive/shared/Button";
import { STREAM_STAGES, type StreamState, type StreamStage } from "@/lib/workspace";

const PHASE_LABEL: Record<StreamStage, string> = {
  profile: "Brief",
  engine: "Engine",
  stream: "Stream",
  guard: "Guard",
  rank: "Rank",
};

const STATE_WORD: Record<string, string> = {
  waiting: "Waiting",
  running: "Running",
  done: "Done",
  error: "Failed",
};

const SLOT_GENRES = ["Narrative dossier", "Feature ledger", "Build sheet"];

function PhaseRail({ stream }: { stream: StreamState }) {
  return (
    <div className="if-phaserail" aria-label="Composing phases">
      <ol className="if-phaserail__cells">
        {STREAM_STAGES.map((stage, index) => {
          const state = stream.phases[stage];
          return (
            <li className={`if-phaserail__cell if-phaserail__cell--${state}`} key={stage}>
              <span className="if-phaserail__num">{String(index + 1).padStart(2, "0")}</span>
              <span className="if-phaserail__name">{PHASE_LABEL[stage]}</span>
              <span className={`if-lamp if-lamp--${state}`} aria-hidden="true" />
              <span className="if-phaserail__word">{STATE_WORD[state]}</span>
            </li>
          );
        })}
      </ol>
      {stream.fallback ? (
        <span className="if-plate if-plate--warning if-phaserail__fallback">TEMPLATE FALLBACK</span>
      ) : null}
    </div>
  );
}

function ThinkingConsole({ stream }: { stream: StreamState }) {
  const bodyRef = useRef<HTMLPreElement | null>(null);
  const [following, setFollowing] = useState(true);

  useEffect(() => {
    if (!following) return;
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [stream.reasoning, stream.phaseLabels, following]);

  function follow(): void {
    setFollowing(true);
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }

  return (
    <div className="if-console">
      <div className="if-console__head">
        <span className="if-plate">THINKING</span>
        <span className="if-console__state">
          {stream.status === "streaming" ? "streaming" : stream.status === "done" ? "complete" : "stopped"}
        </span>
        <span className="if-console__counts">
          reasoning {stream.reasoningChars.toLocaleString("en-US")} chars · content{" "}
          {stream.contentChars.toLocaleString("en-US")} chars
        </span>
        <Button variant="ghost" size="sm" onClick={follow} disabled={following}>
          Follow output
        </Button>
      </div>
      <pre
        className="if-console__body"
        ref={bodyRef}
        tabIndex={0}
        role="log"
        aria-live="off"
        aria-label="Model thinking output"
        onScroll={(event) => {
          const el = event.currentTarget;
          const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
          setFollowing(nearBottom);
        }}
      >
        {stream.phaseLabels.map((label, index) => (
          <span className="if-console__line" key={`${index}-${label}`}>
            {`› ${label}\n`}
          </span>
        ))}
        {stream.reasoning.length > 0 ? stream.reasoning : (
          <span className="if-console__waiting">Waiting for the model’s first reasoning token…</span>
        )}
      </pre>
    </div>
  );
}

function SlotFrames({ stream, elapsed }: { stream: StreamState; elapsed: number }) {
  return (
    <div className="if-slotboard" aria-label="Three idea slots">
      {[0, 1, 2].map((index) => {
        const slot = stream.slots[index as 0 | 1 | 2];
        const word =
          slot === "composing" ? "Composing" : slot === "ready" ? "Ready" : slot === "failed" ? "Failed" : "Waiting";
        return (
          <article className={`if-slot if-slot--${slot}`} key={index} aria-busy={slot === "composing"}>
            <div className="if-slot__caption">
              <span className="if-slot__rank">{String(index + 1).padStart(2, "0")}</span>
              <span className="if-slot__genre">{SLOT_GENRES[index]}</span>
              <span className="if-slot__state">
                <span className={`if-lamp if-lamp--${slot === "composing" ? "active" : slot === "ready" ? "done" : slot === "failed" ? "error" : "idle"}`} aria-hidden="true" />
                {word}
              </span>
            </div>
            <div className="if-slot__body" aria-hidden="true">
              <span className="if-slot__title-skeleton" />
              <span className="if-slot__line if-slot__line--wide" />
              <span className="if-slot__line" />
              <span className="if-slot__line if-slot__line--short" />
              <span className="if-slot__line if-slot__line--wide" />
              <span className="if-slot__line if-slot__line--short" />
            </div>
            <p className="if-slot__foot">
              {slot === "composing" ? "Receiving the model’s reply…" : slot === "ready" ? "Composed — waiting for the full set." : slot === "failed" ? "This slot received no idea." : "Waiting for the engine."}
              {elapsed > 0 ? ` · ${elapsed}s` : ""}
            </p>
          </article>
        );
      })}
    </div>
  );
}

export default function StreamComposer({
  stream,
  onCancel,
  onRetry,
}: {
  stream: StreamState;
  onCancel: () => void;
  onRetry: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const streaming = stream.status === "streaming";

  useEffect(() => {
    if (!streaming) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [streaming]);

  const startedAt = stream.startedAt ?? now;
  const elapsed = streaming ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="if-composer">
      <div className="if-composer__metrics">
        <span className="if-composer__elapsed">
          ELAPSED <strong>{mm}:{ss}</strong>
        </span>
        {streaming ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<XCircle size={14} strokeWidth={1.75} aria-hidden="true" />}
            onClick={onCancel}
          >
            Cancel
          </Button>
        ) : stream.status === "error" ? (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
      <PhaseRail stream={stream} />
      <ThinkingConsole stream={stream} />
      <SlotFrames stream={stream} elapsed={elapsed} />
    </div>
  );
}
