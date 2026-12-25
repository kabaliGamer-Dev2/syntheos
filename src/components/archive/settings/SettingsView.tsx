import { Copy, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import StatusPill, { type StatusTone } from "@/components/archive/shell/StatusPill";
import ViewHeader from "@/components/archive/shell/ViewHeader";
import Button from "@/components/archive/shared/Button";
import Dialog from "@/components/archive/shared/Dialog";
import IconButton from "@/components/archive/shared/IconButton";
import Notice from "@/components/archive/shared/Notice";
import Sheet from "@/components/archive/shared/Sheet";
import Skeleton from "@/components/archive/shared/Skeleton";
import { getHealth, toFailure, type Health } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { formatHealthTime } from "@/lib/format";
import { getSessionId } from "@/lib/session";
import type { ToastState, ViewId } from "@/lib/workspace";

type HealthState =
  | { status: "loading" }
  | { status: "ready"; data: Health }
  | { status: "error"; message: string };

function SectionShell({
  id,
  numeral,
  title,
  children,
}: {
  id: string;
  numeral: string;
  title: string;
  children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section className="if-setting" aria-labelledby={headingId} id={id}>
      <div className="if-setting__rule">
        <span className="if-section__tab" aria-hidden="true">
          {numeral}
        </span>
      </div>
      <div className="if-setting__grid">
        <h2 className="if-setting__title" id={headingId}>
          {title}
        </h2>
        <div className="if-setting__content">{children}</div>
      </div>
    </section>
  );
}

function SystemLedgerCard() {
  return (
    <Sheet paperStack className="if-systemledger">
      <p className="if-systemledger__plate">System ledger</p>
      <dl className="if-systemledger__rows">
        <div className="if-systemledger__row">
          <dt>Provider</dt>
          <dd>NVIDIA only</dd>
        </div>
        <div className="if-systemledger__row">
          <dt>Workspace</dt>
          <dd>sessionStorage</dd>
        </div>
        <div className="if-systemledger__row">
          <dt>Saved key</dt>
          <dd>localStorage · until Forget</dd>
        </div>
      </dl>
      <p className="if-systemledger__foot">
        Live health detail is in §03 above; the interface never claims more is saved than this.
      </p>
    </Sheet>
  );
}

function SpecRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="if-spec__row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function statusOf(health: HealthState): { tone: StatusTone; label: string } {
  if (health.status === "loading") return { tone: "idle", label: "Checking…" };
  if (health.status === "error") return { tone: "error", label: "Unavailable" };
  return health.data.llm_configured
    ? { tone: "live", label: "Configured" }
    : { tone: "warning", label: "Not configured" };
}

function storageOf(health: HealthState): { tone: StatusTone; label: string } {
  if (health.status === "loading") return { tone: "idle", label: "Checking…" };
  if (health.status === "error") return { tone: "error", label: "Unavailable" };
  return health.data.db_configured
    ? { tone: "live", label: "Configured" }
    : { tone: "warning", label: "Not configured" };
}

export default function SettingsView({
  onClearSession,
  onNotify,
  onNavigate,
  session,
}: {
  onClearSession: () => void;
  onNotify: (message: string, tone: ToastState["tone"]) => void;
  onNavigate: (view: ViewId) => void;
  session: {
    savedAt: number | null;
    ideaTitle: string | null;
    docCount: number;
    descriptionChars: number;
    languages: number;
    layers: number;
  };
}) {
  const [sessionId, setSessionId] = useState(() => getSessionId());
  const [health, setHealth] = useState<HealthState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [clearOpen, setClearOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setHealth({ status: "loading" });
    getHealth(controller.signal)
      .then((data) => setHealth({ status: "ready", data }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setHealth({ status: "error", message: toFailure(error).message });
      });
    return () => controller.abort();
  }, [reloadKey]);

  async function copySession(): Promise<void> {
    const ok = await copyText(sessionId);
    if (ok) onNotify("Copied session id", "success");
    else onNotify("Copy isn't available in this browser.", "error");
  }

  const llm = statusOf(health);
  const storage = storageOf(health);
  const dbOff = health.status === "ready" && !health.data.db_configured;

  return (
    <div className="if-view if-settings">
      <ViewHeader
        meta="06 / SETTINGS"
        title="Settings"
        lead="What the system actually is — one managed provider, an honest session model, and live workspace status."
      />

      <div className="if-grid if-settings__body">
        <div className="if-settings__sections">
          <SectionShell id="if-settings-provider" numeral="01" title="Provider">
            <dl className="if-spec">
              <SpecRow label="Provider" value="NVIDIA only" />
              <SpecRow
                label="Your key"
                value="Optional. Stored in this browser (localStorage) only after Save key; sent with a request only when stored."
              />
              <SpecRow label="Without a key" value="The server's managed key is tried, then deterministic templates." />
            </dl>
            <Notice tone="info" title="One provider, two key sources">
              Atelier v2 and v3 run on NVIDIA only. A saved key never appears in the page text, the
              URL, sessionStorage or this ledger; Forget removes it from this browser.
            </Notice>
          </SectionShell>

          <aside className="if-settings__ledger if-settings__ledger--mobile" aria-label="System ledger">
            <SystemLedgerCard />
          </aside>

          <SectionShell id="if-settings-session" numeral="02" title="Session">
            <div className="if-session">
              <div className="if-session__row">
                <code className="if-session__id">{sessionId.length > 0 ? sessionId : "unavailable"}</code>
                <IconButton
                  label="Copy session id"
                  icon={<Copy size={16} strokeWidth={1.75} aria-hidden="true" />}
                  onClick={copySession}
                />
              </div>
              <p className="if-field__hint">
                The workspace snapshot lives in <code>sessionStorage</code> for this browser tab:
                your description, languages and layers, engine snapshot, selected project, its
                research and all five documents. It survives reload and navigation; closing the tab
                ends it. The saved NVIDIA key is separate, in <code>localStorage</code>, until Forget.
              </p>
              <dl className="if-spec">
                <SpecRow
                  label="Workspace snapshot"
                  value={
                    session.savedAt
                      ? `Saved ${formatHealthTime(new Date(session.savedAt).toISOString())}`
                      : "Not saved yet"
                  }
                />
                <SpecRow
                  label="Project"
                  value={session.ideaTitle ? `Placemarked · ${session.ideaTitle}` : "None placemarked"}
                />
                <SpecRow
                  label="Holds"
                  value={`${session.descriptionChars} description chars · ${session.languages} languages · ${session.layers} layers · ${session.docCount}/5 documents`}
                />
              </dl>
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />}
                onClick={() => setClearOpen(true)}
              >
                Clear session
              </Button>
            </div>
          </SectionShell>

          <SectionShell id="if-settings-workspace" numeral="03" title="Workspace status">
            {health.status === "loading" ? (
              <div className="if-session">
                <p className="if-statusline" role="status">
                  Checking the server…
                </p>
                <Skeleton lines={3} />
              </div>
            ) : health.status === "error" ? (
              <Notice
                tone="warning"
                title="Status unavailable"
                action={{ label: "Retry", onClick: () => setReloadKey((value) => value + 1) }}
              >
                {health.message}
              </Notice>
            ) : (
              <>
                <dl className="if-spec">
                  <SpecRow
                    label="Service"
                    value={`${health.data.service} · v${health.data.version}`}
                  />
                  <SpecRow
                    label="LLM"
                    value={<StatusPill tone={llm.tone} label={llm.label} />}
                  />
                  <SpecRow
                    label="Workspace storage"
                    value={<StatusPill tone={storage.tone} label={storage.label} />}
                  />
                  <SpecRow
                    label="Checked"
                    value={
                      <time className="if-session__id" dateTime={health.data.time} title={health.data.time}>
                        {formatHealthTime(health.data.time)}
                      </time>
                    }
                  />
                </dl>
                <p className="if-field__hint">
                  “Configured” means a key is present, not that the provider is reachable: if it
                  rejects the key, generation falls back to templates and the Ideas view labels the
                  source.
                </p>
                {dbOff ? (
                  <Notice tone="warning" title="Workspace storage is off">
                    Saving an idea needs workspace storage configured on the server. Until then,
                    saving returns an error and the mentor stays locked — the interface reports that
                    failure instead of faking a saved state.
                  </Notice>
                ) : null}
              </>
            )}
          </SectionShell>

          <SectionShell id="if-settings-about" numeral="04" title="About">
            <dl className="if-spec">
              <SpecRow label="Application" value="SYNTH EOS — the digital project atelier" />
              <SpecRow label="Build" value="demo build · no auth, no tracking" />
              <SpecRow
                label="Version"
                value={health.status === "ready" ? health.data.version : "—"}
              />
              <SpecRow label="Design system" value="Botanical Intelligence" />
            </dl>
            <Button variant="secondary" size="sm" onClick={() => onNavigate("guide")}>
              Read the Guide
            </Button>
          </SectionShell>
        </div>

        <aside className="if-settings__ledger if-settings__ledger--desktop" aria-label="System ledger">
          <SystemLedgerCard />
        </aside>
      </div>

      <Dialog
        open={clearOpen}
        title="Clear this browser session?"
        onClose={() => setClearOpen(false)}
        actions={
          <>
            <Button variant="secondary" data-autofocus onClick={() => setClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setClearOpen(false);
                onClearSession();
                setSessionId("");
                onNotify("Session cleared", "success");
              }}
            >
              Clear session
            </Button>
          </>
        }
      >
        Clears the workspace snapshot (description, selection, research, documents, engine
        snapshot) and the session id, then returns you to the Atelier. The saved NVIDIA key is not
        touched — use Forget in the Atelier to remove it. Saved workspace ideas are not deleted.
      </Dialog>
    </div>
  );
}
