import { useEffect, useState } from "react";
import Button from "@/components/archive/shared/Button";

/**
 * The single primary action. While the stream runs it offers a secondary
 * "View live stream →", so the console is one click away without hiding the bar.
 */
export default function GenerateBar({
  pending,
  error,
  summary,
  onGenerate,
  onViewStream,
}: {
  pending: boolean;
  error: string | null;
  summary: string;
  onGenerate: () => void;
  onViewStream: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!pending) {
      setElapsed(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pending]);

  return (
    <div className="if-generatebar">
      {pending ? <div className="if-loadbar" aria-hidden="true" /> : null}
      <div className="if-generatebar__inner">
        <div className="if-generatebar__meta">
          {pending ? (
            <p className="if-generatebar__status" role="status">
              Composing three sheets… {elapsed > 0 ? `(${elapsed}s)` : null}
            </p>
          ) : error ? (
            <div className="if-generatebar__error" role="alert">
              <span className="if-generatebar__error-text">{error}</span>
              <Button variant="secondary" size="sm" onClick={onGenerate}>
                Try again
              </Button>
            </div>
          ) : (
            <p className="if-generatebar__summary">{summary}</p>
          )}
          <p className="if-generatebar__hint">
            {pending ? (
              <button type="button" className="if-generatebar__streamlink" onClick={onViewStream}>
                View live stream →
              </button>
            ) : (
              "Exactly three, ranked by fit. Your description and stack are sent verbatim."
            )}
          </p>
        </div>
        <div className="if-generatebar__action">
          <Button
            variant="primary"
            size="lg"
            loading={pending}
            statusText="Generating…"
            onClick={onGenerate}
          >
            Generate three ideas
          </Button>
        </div>
      </div>
    </div>
  );
}
