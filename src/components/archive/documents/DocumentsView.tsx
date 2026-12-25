import { useEffect, useMemo, useState } from "react";
import { Copy, Download, FolderArchive, MapPin, RotateCw } from "lucide-react";
import AgentHandoff from "./AgentHandoff";
import MarkdownView from "./MarkdownView";
import StatusPill from "@/components/archive/shell/StatusPill";
import ViewHeader from "@/components/archive/shell/ViewHeader";
import Button from "@/components/archive/shared/Button";
import Dialog from "@/components/archive/shared/Dialog";
import Notice from "@/components/archive/shared/Notice";
import { copyText } from "@/lib/clipboard";
import { downloadBlob, downloadText } from "@/lib/download";
import type { DocKey, DocSpec } from "@/lib/docs";
import { filePrefix } from "@/lib/format";
import { buildAgentHandoff } from "@/lib/archive/handoff";
import { derivedSkills } from "@/lib/tech-v3";
import type { ClientIdea, ProjectFiles } from "@/lib/types";
import type {
  DocsState,
  EngineSettings,
  Profile,
  ResearchState,
  ToastState,
} from "@/lib/workspace";
import { createZip } from "@/lib/zip";

const COPY_UNAVAILABLE = "Copy isn't available in this browser — use the download button instead.";

function statusWord(entry: DocsState["entries"][DocKey], runningKey: DocKey | null): string {
  if (entry.status === "generating") return "Generating…";
  if (entry.status === "done") return `Done · ${entry.chars.toLocaleString("en-US")} chars`;
  if (entry.status === "failed") return "Failed";
  if (entry.status === "queued") return "Queued";
  return runningKey ? "Queued" : "Not started";
}

export default function DocumentsView({
  idea,
  docs,
  profile,
  research,
  engine,
  running,
  onRunAll,
  onRunOne,
  onRunStale,
  onNotify,
}: {
  idea: ClientIdea;
  docs: DocsState;
  profile: Profile;
  research: ResearchState;
  engine: EngineSettings;
  running: boolean;
  onRunAll: () => void;
  onRunOne: (key: DocKey) => void;
  onRunStale: () => void;
  onNotify: (message: string, tone: ToastState["tone"]) => void;
}) {
  const [activeKey, setActiveKey] = useState<DocKey | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const plan: DocSpec[] = docs.plan;
  const entries = docs.entries;
  const doneEntries = plan.filter((spec) => entries[spec.key]?.status === "done" && entries[spec.key]?.content);
  const doneCount = doneEntries.length;
  const staleCount = plan.filter((spec) => {
    const entry = entries[spec.key];
    return entry?.content !== null && entry?.content !== undefined && entry.stale;
  }).length;
  const generating = plan.find((spec) => entries[spec.key]?.status === "generating") ?? null;
  const failed = plan.filter((spec) => entries[spec.key]?.status === "failed");
  const done = doneCount === plan.length && plan.length > 0;

  useEffect(() => {
    if (activeKey && entries[activeKey]?.content) return;
    const firstDone = plan.find((spec) => entries[spec.key]?.status === "done");
    const firstGenerating = plan.find((spec) => entries[spec.key]?.status === "generating");
    setActiveKey((current) => {
      if (current && entries[current]?.content) return current;
      return firstDone?.key ?? firstGenerating?.key ?? current ?? plan[0]?.key ?? null;
    });
  }, [entries, plan, activeKey]);

  const activeSpec = plan.find((spec) => spec.key === activeKey) ?? null;
  const activeEntry = activeKey ? entries[activeKey] : null;
  const activeContent = activeEntry?.content ?? "";
  const doneMap = Object.fromEntries(
    doneEntries.map((spec) => [spec.file, entries[spec.key].content ?? ""]),
  ) as Partial<ProjectFiles>;

  const handoff = useMemo(() => {
    if (!done) return "";
    return buildAgentHandoff(idea, doneMap as ProjectFiles, profile);
  }, [done, idea, doneMap, profile]);

  async function copyDocument(): Promise<void> {
    if (!activeSpec || !activeContent) return;
    setCopyError(null);
    const ok = await copyText(activeContent);
    if (ok) onNotify(`Copied ${activeSpec.file}`, "success");
    else setCopyError(COPY_UNAVAILABLE);
  }

  function downloadDocument(): void {
    if (!activeSpec || !activeContent) return;
    downloadText(activeSpec.file, activeContent);
    onNotify(`Downloaded ${activeSpec.file}`, "success");
  }

  async function copyHandoff(): Promise<void> {
    setCopyError(null);
    const ok = await copyText(handoff);
    if (ok) onNotify("Copied AGENTS.md handoff", "success");
    else setCopyError(COPY_UNAVAILABLE);
  }

  function downloadHandoff(): void {
    downloadText("AGENTS.md", handoff);
    onNotify("Downloaded AGENTS.md handoff", "success");
  }

  function downloadZip(): void {
    if (!done) return;
    const entriesForZip = [
      ...doneEntries.map((spec) => ({ name: spec.file, content: entries[spec.key].content ?? "" })),
      { name: "AGENTS.md", content: handoff },
    ];
    downloadBlob(createZip(entriesForZip), `${filePrefix(idea.title)}-starter-pack.zip`);
    onNotify("Downloaded the starter pack (5 documents + AGENTS.md)", "success");
  }

  const sourceLabel = (entry: DocsState["entries"][DocKey] | undefined): string | null => {
    if (!entry) return null;
    if (entry.source === "fallback") return "TEMPLATE";
    if (entry.source === "llm") return entry.provider ? `AI · ${entry.provider}` : "AI";
    return null;
  };

  const sources = doneEntries.map((spec) => entries[spec.key].source);
  const allFallback = done && sources.length > 0 && sources.every((source) => source === "fallback");
  const mixed = done && sources.some((source) => source === "fallback") && sources.some((source) => source === "llm");
  const packLabel = allFallback ? "Template fallback" : mixed ? "Mixed sources" : "AI · nvidia";

  return (
    <div className="if-view if-documents if-documents--v3">
      <ViewHeader
        meta="04 / DOCUMENTS"
        title="Project documents"
        lead="Five files, five separate requests. Each row is a real request; each request carries the project, your profile, the research and every earlier document."
        actions={
          <>
            <p className="if-documents__idea">
              <MapPin size={14} strokeWidth={1.75} aria-hidden="true" /> Placemarked · {idea.title}
            </p>
            <StatusPill
              tone={done ? (allFallback ? "warning" : mixed ? "warning" : "live") : running ? "live" : "idle"}
              label={done ? packLabel : `${doneCount} of ${plan.length} done`}
            />
          </>
        }
      />

      <div className="if-dispatch">
        <section className="if-docqueue" aria-label="Document requests">
          <div className="if-docqueue__head">
            <div className="if-docqueue__bar">
              <p className="if-docqueue__progress" role="status">
                {running
                  ? generating
                    ? `${doneCount} of ${plan.length} done · ${generating.file} generating`
                    : "Preparing the next request…"
                  : done
                    ? staleCount > 0
                      ? `${doneCount} of ${plan.length} done · ${staleCount} stale`
                      : "5 of 5 done · pack ready"
                    : doneCount === 0
                      ? "Not started"
                      : `${doneCount} of ${plan.length} done`}
              </p>
              <div className="if-docqueue__actions">
                <Button
                  variant={done ? "secondary" : "primary"}
                  size="sm"
                  disabled={running}
                  onClick={() => {
                    if (doneCount > 0) setConfirmOpen(true);
                    else onRunAll();
                  }}
                >
                  {running
                    ? `Generating ${Math.min(doneCount + 1, plan.length)} of ${plan.length}…`
                    : done
                      ? "Re-run all five"
                      : doneCount > 0
                        ? "Generate remaining"
                        : "Generate starter pack"}
                </Button>
              </div>
            </div>
            <p className="if-docqueue__auto" role="status">
              {generating
                ? `Generating ${generating.file} — request ${plan.findIndex((spec) => spec.key === generating.key) + 1} of ${plan.length} · carries ${entries[generating.key].carriedFiles.length} earlier document(s).`
                : "One request per file, in order: PRD → ARCHITECTURE → BRAIN → PLAN → PLAN-DAY."}
            </p>
            {staleCount > 0 && !running ? (
              <div className="if-docqueue__stale" role="status">
                <span className="if-plate if-plate--warning">STALE</span>
                <p>
                  Pack generated from an earlier brief or engine. {staleCount} file
                  {staleCount === 1 ? "" : "s"} no longer match the current composition and are
                  marked below.
                </p>
                <Button variant="secondary" size="sm" onClick={onRunStale}>
                  Re-run stale
                </Button>
              </div>
            ) : null}
            {failed.length > 0 && !running ? (
              <Notice tone="error" title={`${failed.length} of ${plan.length} files failed`}>
                {plan.length - failed.length} of {plan.length} files are ready. Retry the failed files
                individually — the queue does not block on them.
              </Notice>
            ) : null}
          </div>

          <ol className="if-docqueue__rows">
            {plan.map((spec, index) => {
              const entry = entries[spec.key];
              const isActive = spec.key === activeKey;
              const word = statusWord(entry, generating?.key ?? null);
              return (
                <li
                  className={`if-docrow${isActive ? " if-docrow--active" : ""} if-docrow--${entry.status}${entry.stale ? " if-docrow--stale" : ""}`}
                  key={spec.key}
                >
                  <button
                    type="button"
                    className="if-docrow__open"
                    onClick={() => setActiveKey(spec.key)}
                    aria-current={isActive}
                  >
                    <span className="if-docrow__num">{String(index + 1).padStart(2, "0")}</span>
                    <span className="if-docrow__body">
                      <span className="if-docrow__labelline">
                        <span className="if-docrow__plate">{spec.label}</span>
                        <span className="if-docrow__title">{spec.title}</span>
                        {entry.stale ? <span className="if-plate if-plate--warning">STALE</span> : null}
                      </span>
                      <span className="if-docrow__purpose">{spec.purpose}</span>
                      <span className="if-docrow__meta">
                        {word}
                        {entry.elapsedMs !== null ? ` · ${(entry.elapsedMs / 1000).toFixed(1)}s` : ""}
                        {" · carries "}
                        {entry.carriedFiles.length} earlier file(s)
                        {sourceLabel(entry) ? ` · ${sourceLabel(entry)}` : ""}
                      </span>
                    </span>
                  </button>
                  <span className="if-docrow__actions">
                    {entry.status === "failed" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />}
                        disabled={running}
                        onClick={() => onRunOne(spec.key)}
                      >
                        Retry
                      </Button>
                    ) : entry.status === "done" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<RotateCw size={14} strokeWidth={1.75} aria-hidden="true" />}
                        disabled={running}
                        onClick={() => onRunOne(spec.key)}
                      >
                        Re-run
                      </Button>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="if-contextrail" aria-label="Context carried by every request">
          <p className="if-plate">CONTEXT CARRIED</p>
          <dl className="if-contextrail__rows">
            <div className="if-contextrail__row">
              <dt>Project</dt>
              <dd>
                <MapPin size={14} strokeWidth={1.75} aria-hidden="true" /> Placemarked · {idea.title}
              </dd>
            </div>
            <div className="if-contextrail__row">
              <dt>Profile</dt>
              <dd>
                {profile.notes.trim().length} description chars · {profile.languages.length} languages ·{" "}
                {profile.layers.length} layers · {derivedSkills(profile.languages, profile.layers, profile.skills).length} tools
              </dd>
            </div>
            <div className="if-contextrail__row">
              <dt>Research</dt>
              <dd>
                {research.status === "ready"
                  ? "Dossier ready"
                  : research.status === "loading"
                    ? "Dossier generating"
                    : "No dossier — idea only"}
              </dd>
            </div>
            <div className="if-contextrail__row">
              <dt>Engine</dt>
              <dd>
                {engine.model.replace(/^nvidia\//, "")} · thinking {engine.enable_thinking ? "on" : "off"}
              </dd>
            </div>
            <div className="if-contextrail__row">
              <dt>Siblings</dt>
              <dd>
                {generating ? `${entries[generating.key].carriedFiles.length}` : "0"}–{Math.max(0, plan.length - 1)} earlier files, per request
              </dd>
            </div>
            <div className="if-contextrail__row">
              <dt>Limit</dt>
              <dd>{docs.siblingLimit.toLocaleString("en-US")} chars each</dd>
            </div>
          </dl>
          <p className="if-contextrail__foot">
            Every later request carries the selected project, your profile, the research and every
            earlier <em>done</em> document — in order.
          </p>
        </aside>
      </div>

      {activeSpec ? (
        <div className="if-docpreview">
          <div className="if-docpreview__bar">
            <h2 className="if-docpreview__name">{activeSpec.file}</h2>
            {activeEntry?.source === "fallback" ? (
              <span className="if-plate if-plate--warning">TEMPLATE</span>
            ) : null}
            <div className="if-docpreview__actions">
              <Button
                variant="secondary"
                size="sm"
                disabled={!activeContent}
                icon={<Copy size={16} strokeWidth={1.75} aria-hidden="true" />}
                onClick={() => {
                  void copyDocument();
                }}
              >
                Copy
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!activeContent}
                icon={<Download size={16} strokeWidth={1.75} aria-hidden="true" />}
                onClick={downloadDocument}
              >
                Download
              </Button>
              {done ? (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<FolderArchive size={16} strokeWidth={1.75} aria-hidden="true" />}
                  onClick={downloadZip}
                >
                  Download all (ZIP){staleCount > 0 ? " · includes stale files" : ""}
                </Button>
              ) : null}
            </div>
          </div>
          {copyError ? (
            <p className="if-toolbar__error" role="alert">
              {copyError}
            </p>
          ) : null}
          {activeEntry?.status === "generating" ? (
            <p className="if-docpreview__loading" role="status">
              Generating {activeSpec.file} — this request carries{" "}
              {activeEntry.carriedFiles.length} earlier document(s).
            </p>
          ) : activeContent ? (
            <MarkdownView source={activeContent} ariaLabel={activeSpec.file} />
          ) : activeEntry?.status === "failed" ? (
            <Notice tone="error" title={`${activeSpec.file} failed`}>
              {activeEntry.error ?? "The request failed."} Retry this file from the queue; the other
              documents are unaffected.
            </Notice>
          ) : (
            <p className="if-prose if-prose--muted">
              This file has not been requested yet. Its request will carry the project, the profile,
              the research and every earlier document.
            </p>
          )}
        </div>
      ) : null}

      {done ? (
        <div className="if-handoff-wrap">
          {staleCount > 0 ? (
            <div className="if-handoff__stale" role="status">
              <span className="if-plate if-plate--warning">STALE</span>
              <p>
                This pack was generated from an earlier brief or engine; {staleCount} file
                {staleCount === 1 ? "" : "s"} no longer match the current composition. ZIP and the
                handoff retain the old files and are labelled honestly — re-run the stale files for a
                current pack.
              </p>
            </div>
          ) : null}
          <AgentHandoff content={handoff} onCopy={() => void copyHandoff()} onDownload={downloadHandoff} />
        </div>
      ) : (
        <p className="if-handoff__gate if-plate">AGENTS.md handoff unlocks at 5/5 files.</p>
      )}

      <Dialog
        open={confirmOpen}
        title="Re-run all five documents?"
        onClose={() => setConfirmOpen(false)}
        actions={
          <>
            <Button variant="secondary" data-autofocus onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmOpen(false);
                onRunAll();
              }}
            >
              Re-run all five
            </Button>
          </>
        }
      >
        Re-running replaces each document as its request succeeds. If a request fails its previous
        content is kept and marked STALE; a failure never blocks the remaining requests.
      </Dialog>
    </div>
  );
}
