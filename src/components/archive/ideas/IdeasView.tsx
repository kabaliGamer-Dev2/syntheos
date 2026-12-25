import FallbackNotice from "./FallbackNotice";
import IdeaBoard from "./IdeaBoard";
import IdeaReceiptStrip from "./IdeaReceiptStrip";
import StreamComposer from "./StreamComposer";
import StatusPill from "@/components/archive/shell/StatusPill";
import ViewHeader from "@/components/archive/shell/ViewHeader";
import Button from "@/components/archive/shared/Button";
import Notice from "@/components/archive/shared/Notice";
import type { GeneratedResult, GenerationState, StreamState, ViewId } from "@/lib/workspace";

/**
 * Ideas is both the composing workspace and the result board.
 * While streaming, the three slots ARE the three genre frames; on done the band
 * collapses to the receipt strip and the finished genres fill the same order.
 */
export default function IdeasView({
  generation,
  generationError,
  stream,
  selectedIdeaId,
  stale,
  onPlacemark,
  onRegenerate,
  onCancel,
  onNavigate,
}: {
  generation: GenerationState;
  generationError: { message: string; code: number; retryable: boolean } | null;
  stream: StreamState;
  selectedIdeaId: string | null;
  stale: boolean;
  onPlacemark: (id: string) => void;
  onRegenerate: () => void;
  onCancel: () => void;
  onNavigate: (view: ViewId) => void;
}) {
  const ready = generation.status === "ready" ? generation.data : null;
  const composing = generation.status === "loading" || stream.status === "streaming";
  const cancelled = stream.status === "cancelled";
  const failed = !ready && !cancelled && (stream.status === "error" || generation.status === "error");
  const errorMessage =
    stream.error?.message ?? generationError?.message ?? "Generation failed. Try again.";

  const count = ready?.ideas.length ?? 0;
  const countLabel = `${String(count).padStart(2, "0")} ${count === 1 ? "sheet" : "sheets"}`;
  const title = composing
    ? "Composing three sheets"
    : cancelled && !ready
      ? "Composition cancelled"
      : ready && count !== 3
        ? `${count} ${count === 1 ? "sheet" : "sheets"}`
        : failed
          ? "Composition failed"
          : "Three sheets";
  const lead = composing
    ? "Three sheets are being composed from your description and stack. The full reasoning streams below."
    : "Ranked by fit. Three genres, equal weight — placemark the project you want to build.";

  const actions = ready ? (
    <>
      <StatusPill
        tone={ready.source === "fallback" ? "warning" : "live"}
        label={
          ready.source === "fallback"
            ? "Template fallback"
            : ready.provider
              ? `AI · ${ready.provider}`
              : "AI generated"
        }
      />
      <span className="if-countplate">{countLabel}</span>
    </>
  ) : null;

  return (
    <div className="if-view if-ideas if-ideas--v3">
      <ViewHeader meta="02 / IDEAS" title={title} lead={lead} actions={actions} />

      {composing ? <StreamComposer stream={stream} onCancel={onCancel} onRetry={onRegenerate} /> : null}

      {cancelled && !ready ? (
        <div className="if-ideas__empty">
          <Notice tone="info">
            Generation cancelled — nothing was saved. Your brief and stack are untouched.
          </Notice>
          <div className="if-actions">
            <Button variant="primary" onClick={onRegenerate}>
              Try again
            </Button>
            <Button variant="secondary" onClick={() => onNavigate("atelier")}>
              Edit the brief
            </Button>
          </div>
        </div>
      ) : null}

      {failed && !composing ? (
        <div className="if-ideas__empty">
          <Notice tone="error" title="Generation failed">
            {errorMessage}
          </Notice>
          <div className="if-actions">
            <Button variant="primary" onClick={onRegenerate}>
              Try again
            </Button>
            <Button variant="secondary" onClick={() => onNavigate("atelier")}>
              Edit the brief
            </Button>
          </div>
        </div>
      ) : null}

      {ready ? (
        <>
          {generationError && !composing && !cancelled ? (
            <Notice tone="error" title="The last run failed" action={{ label: "Try again", onClick: onRegenerate }}>
              {generationError.message} Your previous sheets are still shown below.
            </Notice>
          ) : null}
          {stale && !composing ? (
            <Notice
              tone="info"
              title="Brief or engine changed since these sheets"
              action={{ label: "Regenerate", onClick: onRegenerate }}
            >
              You edited the brief or the engine contract after generating. This ledger keeps the
              original request; research and documents use that snapshot. Regenerate to match your new
              settings.
            </Notice>
          ) : null}
          <FallbackNotice
            source={ready.source}
            provider={ready.provider}
            keySource={ready.receipt?.key_source ?? null}
          />
          <IdeaReceiptStrip result={ready as GeneratedResult} />
          {count > 0 ? (
            <IdeaBoard ideas={ready.ideas} selectedIdeaId={selectedIdeaId} onPlacemark={onPlacemark} />
          ) : (
            <Notice tone="warning" title="No usable sheets returned">
              The generation completed without a usable idea. Try again, or adjust the brief first.
            </Notice>
          )}
        </>
      ) : null}
    </div>
  );
}
