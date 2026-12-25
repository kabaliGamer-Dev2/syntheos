import { Copy, Download, FileCode } from "lucide-react";
import Button from "@/components/archive/shared/Button";

/**
 * The sixth deliverable, and the product's second (and last) forest surface.
 * It is explicitly labelled as assembled in-browser and included in the ZIP as
 * an extra file, never counted among the five core documents.
 */
export default function AgentHandoff({
  content,
  onCopy,
  onDownload,
}: {
  content: string;
  onCopy: () => void;
  onDownload: () => void;
}) {
  return (
    <aside className="if-handoff" aria-labelledby="if-handoff-title">
      <p className="if-handoff__plate">Handoff · assembled</p>
      <h2 className="if-handoff__title" id="if-handoff-title">
        <FileCode size={20} strokeWidth={1.75} aria-hidden="true" />
        AGENTS.md
      </h2>
      <p className="if-handoff__text">
        Assembled in-browser from your generated documents and the selected sheet. Included in the
        ZIP as an extra file — not one of the five core documents.
      </p>
      <div className="if-handoff__actions">
        <Button
          variant="on-emphasis"
          size="sm"
          icon={<Copy size={14} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onCopy}
        >
          Copy handoff
        </Button>
        <Button
          variant="on-emphasis"
          size="sm"
          icon={<Download size={14} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onDownload}
        >
          Download .md
        </Button>
      </div>
      <details className="if-handoff__details">
        <summary className="if-handoff__summary">Preview handoff</summary>
        <pre className="if-handoff__pre">{content}</pre>
      </details>
    </aside>
  );
}
