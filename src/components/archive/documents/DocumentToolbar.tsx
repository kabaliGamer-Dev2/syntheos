import { Copy, Download, FolderArchive, RotateCw } from "lucide-react";
import Button from "@/components/archive/shared/Button";
import type { DocKey } from "@/lib/format";

/**
 * One desktop action row (56px) inside the reading sheet: filename followed by
 * labelled Copy / Download / emphasised ZIP / secondary Regenerate. Below 1024
 * the row becomes a 2×2 grid of 44px labelled buttons. The source plate lives in
 * the view header, not here, so the bar never wraps on desktop.
 */
export default function DocumentToolbar({
  docKey,
  copyError,
  onCopy,
  onDownload,
  onDownloadZip,
  onRegenerateRequest,
}: {
  docKey: DocKey;
  copyError: string | null;
  onCopy: () => void;
  onDownload: () => void;
  onDownloadZip: () => void;
  onRegenerateRequest: () => void;
}) {
  return (
    <div className="if-toolbar">
      <div className="if-toolbar__title">
        <h2 className="if-toolbar__filename">{docKey}</h2>
      </div>
      <div className="if-toolbar__actions">
        <Button
          variant="secondary"
          size="sm"
          icon={<Copy size={16} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onCopy}
          aria-label={`Copy ${docKey}`}
        >
          Copy
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Download size={16} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onDownload}
          aria-label={`Download ${docKey}`}
        >
          Download
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={<FolderArchive size={16} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onDownloadZip}
          aria-label="Download all (ZIP)"
        >
          ZIP
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<RotateCw size={16} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onRegenerateRequest}
        >
          Regenerate
        </Button>
      </div>
      {copyError ? (
        <p className="if-toolbar__error" role="alert">
          {copyError}
        </p>
      ) : null}
    </div>
  );
}
