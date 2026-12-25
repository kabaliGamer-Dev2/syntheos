import { useMemo, useState } from "react";
import AgentHandoff from "./AgentHandoff";
import DocumentNav from "./DocumentNav";
import DocumentToolbar from "./DocumentToolbar";
import MarkdownView from "./MarkdownView";
import Button from "@/components/archive/shared/Button";
import Dialog from "@/components/archive/shared/Dialog";
import { copyText } from "@/lib/clipboard";
import { downloadBlob, downloadText } from "@/lib/download";
import {
  DOC_DISPLAY,
  DOC_KEYS,
  type DocKey,
  filePrefix,
  safeFileName,
} from "@/lib/format";
import { buildAgentHandoff } from "@/lib/archive/handoff";
import type { ClientIdea, ProjectFiles } from "@/lib/types";
import type { Profile, ToastState } from "@/lib/workspace";
import { createZip } from "@/lib/zip";

const COPY_UNAVAILABLE =
  "Copy isn't available in this browser — use the download button instead.";

/**
 * Three-pane document workspace (nav / preview / handoff) with copy, per-file
 * download, a six-entry ZIP and a confirmed regenerate. AGENTS.md is assembled
 * here in-browser and clearly labelled as such.
 */
export default function DocumentWorkspace({
  idea,
  files,
  profile,
  onRegenerate,
  onNotify,
}: {
  idea: ClientIdea;
  files: ProjectFiles;
  profile: Profile;
  onRegenerate: () => void;
  onNotify: (message: string, tone: ToastState["tone"]) => void;
}) {
  const [activeDoc, setActiveDoc] = useState<DocKey>("PRD.md");
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const handoff = useMemo(
    () => buildAgentHandoff(idea, files, profile),
    [idea, files, profile],
  );
  const activeContent = files[activeDoc];

  async function copyDocument(): Promise<void> {
    setCopyError(null);
    const ok = await copyText(activeContent);
    if (ok) onNotify(`Copied ${activeDoc}`, "success");
    else setCopyError(COPY_UNAVAILABLE);
  }

  async function copyHandoff(): Promise<void> {
    setCopyError(null);
    const ok = await copyText(handoff);
    if (ok) onNotify("Copied AGENTS.md handoff", "success");
    else setCopyError(COPY_UNAVAILABLE);
  }

  function downloadDocument(): void {
    downloadText(safeFileName(activeDoc), activeContent);
    onNotify(`Downloaded ${activeDoc}`, "success");
  }

  function downloadHandoff(): void {
    downloadText("AGENTS.md", handoff);
    onNotify("Downloaded AGENTS.md handoff", "success");
  }

  function downloadZip(): void {
    const entries = [
      ...DOC_KEYS.map((key) => ({ name: key, content: files[key] })),
      { name: "AGENTS.md", content: handoff },
    ];
    downloadBlob(createZip(entries), `${filePrefix(idea.title)}-starter-pack.zip`);
    onNotify("Downloaded the starter pack (5 documents + AGENTS.md)", "success");
  }

  return (
    <>
      <div className="if-workspace">
        <div className="if-workspace__nav">
          <DocumentNav active={activeDoc} onSelect={setActiveDoc} />
        </div>
        <div className="if-workspace__preview if-sheet if-sheet--stack">
          <DocumentToolbar
            docKey={activeDoc}
            copyError={copyError}
            onCopy={copyDocument}
            onDownload={downloadDocument}
            onDownloadZip={downloadZip}
            onRegenerateRequest={() => setRegenerateOpen(true)}
          />
          {/* Keyed by document: switching tabs remounts the article so the
              --dur-base preview fade replays without touching scroll or focus. */}
          <MarkdownView
            key={activeDoc}
            source={activeContent}
            ariaLabel={DOC_DISPLAY[activeDoc].name}
          />
        </div>
        <div className="if-workspace__handoff">
          <AgentHandoff
            content={handoff}
            onCopy={copyHandoff}
            onDownload={downloadHandoff}
          />
        </div>
      </div>

      <Dialog
        open={regenerateOpen}
        title="Regenerate the five documents?"
        onClose={() => setRegenerateOpen(false)}
        actions={
          <>
            <Button variant="secondary" data-autofocus onClick={() => setRegenerateOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setRegenerateOpen(false);
                onRegenerate();
              }}
            >
              Regenerate
            </Button>
          </>
        }
      >
        Regenerating replaces the current five documents. The in-browser handoff is rebuilt from the
        new set, and anything you copied or downloaded earlier is unaffected.
      </Dialog>
    </>
  );
}
