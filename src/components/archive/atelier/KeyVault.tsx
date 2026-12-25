import { Eye, EyeOff, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/archive/shared/Button";
import Dialog from "@/components/archive/shared/Dialog";
import StatusPill from "@/components/archive/shell/StatusPill";
import { formatSavedAt, keyTail, maskKey, type KeyTestState, type StoredNvidiaKey } from "@/lib/nvidia";

const EXPLAIN_ROWS = [
  {
    label: "Stored",
    text: "In this browser only (localStorage), and only after Save key.",
  },
  {
    label: "Sent",
    text: "To this app's server, then integrate.api.nvidia.com. Never in the URL.",
  },
  {
    label: "Kept",
    text: "Never written to the repository, the logs, or the project documents.",
  },
  {
    label: "Removed",
    text: "Forget deletes it here. Generation still works on the server's engine.",
  },
];

/**
 * The explicit key vault. Save is the only commit path; typing, blur and Test
 * never persist. The result line is the single live region; the explanation is
 * visible body text, not a tooltip. No toast on the Atelier.
 */
export default function KeyVault({
  draft,
  revealed,
  storedKey,
  test,
  modelLabel,
  onDraftChange,
  onRevealChange,
  onSave,
  onForget,
  onTest,
}: {
  draft: string;
  revealed: boolean;
  storedKey: StoredNvidiaKey | null;
  test: KeyTestState;
  modelLabel: string;
  onDraftChange: (draft: string) => void;
  onRevealChange: (revealed: boolean) => void;
  /** Persists the draft. Returns true only when storage accepted the write. */
  onSave: () => boolean;
  onForget: () => void;
  onTest: () => void;
}) {
  const [touched, setTouched] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fieldRow = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLInputElement | null>(null);

  // D1: the key field is uncontrolled so React never serialises a `value`
  // attribute into the DOM. State lives in React via onChange; the DOM value is a
  // property only (set here), and any attribute is defensively stripped after
  // every render and on unmount.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    if (field.value !== draft) field.value = draft;
    field.removeAttribute("value");
  }, [draft, revealed]);

  useEffect(
    () => () => {
      fieldRef.current?.removeAttribute("value");
    },
    [],
  );

  const trimmed = draft.trim();
  const valid = /^[A-Za-z0-9._-]{20,200}$/.test(trimmed);
  const storedValue = storedKey?.key ?? "";
  const dirty = trimmed !== storedValue;
  const validateError =
    touched && dirty && !valid
      ? "Keys start with nvapi- and use at least 20 letters, numbers, dots, dashes or underscores."
      : null;

  useEffect(() => {
    if (!savedMessage) return;
    const timer = window.setTimeout(() => setSavedMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [savedMessage]);

  function handleSave(): void {
    setTouched(true);
    if (!valid || !dirty) return;
    const ok = onSave();
    if (ok) {
      setSaveError(null);
      setSavedMessage("Saved in this browser");
    } else {
      setSaveError(
        "Could not save — browser storage is unavailable. Generation still works without it.",
      );
    }
  }

  function handleForget(): void {
    setConfirmOpen(false);
    onForget();
    setSavedMessage(null);
    setSaveError(null);
    setTouched(false);
    setRemoved(true);
  }

  const statusTone = null;
  void statusTone;

  return (
    <div className="if-keyvault">
      <div className="if-keyvault__head">
        <h3 className="if-keyvault__title">NVIDIA API key</h3>
        <code className="if-keyvault__plate">nvapi-…</code>
        <span className="if-keyvault__counter" aria-hidden="true">
          {trimmed.length} chars
        </span>
      </div>

      <div className="if-keyvault__fieldrow" ref={fieldRow}>
        <div className="if-keyvault__fieldwrap">
          <input
            ref={fieldRef}
            className="if-input if-keyvault__field"
            id="if-nvidia-key"
            type={revealed ? "text" : "password"}
            name="nvidia-api-key"
            autoComplete="off"
            spellCheck={false}
            placeholder="nvapi-…"
            aria-label="NVIDIA API key"
            aria-invalid={validateError ? true : undefined}
            aria-describedby={validateError ? "if-nvidia-key-error" : "if-nvidia-key-hint"}
            onChange={(event) => {
              setSavedMessage(null);
              setRemoved(false);
              onDraftChange(event.currentTarget.value);
            }}
            onBlur={() => {
              setTouched(true);
              window.setTimeout(() => {
                if (!fieldRow.current?.contains(document.activeElement)) onRevealChange(false);
              }, 0);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && revealed) {
                event.preventDefault();
                onRevealChange(false);
              }
              // Enter in the key field deliberately does nothing: no implicit save.
            }}
          />
          <span className="if-keyvault__eyewrap">
            <button
              type="button"
              className="if-keyvault__eye"
              aria-label={revealed ? "Hide key" : "Show key"}
              aria-pressed={revealed}
              onClick={() => onRevealChange(!revealed)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && revealed) {
                  event.preventDefault();
                  onRevealChange(false);
                }
              }}
            >
              {revealed ? (
                <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            <span className="if-keyvault__eyetip" aria-hidden="true">
              {revealed ? "Hide key" : "Show key"}
            </span>
          </span>
        </div>
        <Button
          variant="secondary"
          size="md"
          onClick={handleSave}
          disabled={!dirty || !valid}
          className="if-keyvault__save"
        >
          Save key
        </Button>
      </div>

      <div className="if-keyvault__actions">
        <Button
          variant="secondary"
          size="sm"
          icon={<ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />}
          loading={test.status === "testing"}
          statusText="Testing…"
          disabled={test.status === "testing" || (!valid && storedKey === null)}
          onClick={onTest}
        >
          Test key
        </Button>
        {storedKey ? (
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />}
            onClick={() => setConfirmOpen(true)}
          >
            Forget
          </Button>
        ) : null}
        {storedKey ? (
          <span className="if-keyvault__stored">
            <StatusPill tone="live" label="Stored" />
            <span className="if-keyvault__stored-text">
              saved {formatSavedAt(storedKey.savedAt)} · this browser only
            </span>
          </span>
        ) : (
          <span className="if-keyvault__stored if-keyvault__stored--none">
            No key stored · this browser only
          </span>
        )}
      </div>

      <p className="if-keyvault__hint" id="if-nvidia-key-hint">
        Paste an NVIDIA API key. It is stored only when you press Save key.
      </p>
      {validateError ? (
        <p className="if-field__error" id="if-nvidia-key-error">
          {validateError}
        </p>
      ) : null}

      <div className="if-keyvault__status">
        {removed ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--ok" role="status">
            Key removed from this browser.
          </p>
        ) : saveError ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--error" role="alert">
            {saveError}
          </p>
        ) : test.status === "testing" ? (
          <p className="if-keyvault__statusline" role="status">
            Testing the key against NVIDIA…
          </p>
        ) : test.status === "valid" ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--ok" role="status">
            <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
            {test.rateLimited
              ? "Authenticated — NVIDIA is rate-limiting right now."
              : test.modelsCount !== null
                ? `Valid — ${test.modelsCount} models available · ${
                    test.modelListed ? `${modelLabel} present` : "selected model not listed"
                  }`
                : "Valid — NVIDIA accepted the key."}
            {test.testedTail ? ` (…${test.testedTail})` : null}
          </p>
        ) : test.status === "invalid" ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--error" role="alert">
            {test.message ?? "NVIDIA rejected this key (invalid_key). Check it and try again."}
          </p>
        ) : test.status === "unreachable" ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--warn" role="alert">
            {test.message ?? "Could not reach NVIDIA — check your connection and try again."}
          </p>
        ) : test.status === "forbidden" ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--error" role="alert">
            This key is not allowed to use the selected model (forbidden).
          </p>
        ) : savedMessage ? (
          <p className="if-keyvault__statusline if-keyvault__statusline--ok" role="status">
            <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
            {savedMessage} · {formatSavedAt(Date.now())}
          </p>
        ) : null}
      </div>

      <div className="if-keyvault__explain">
        <p className="if-keyvault__explain-title">HOW THIS KEY IS HANDLED</p>
        <dl className="if-keyvault__explain-rows">
          {EXPLAIN_ROWS.map((row) => (
            <div className="if-keyvault__explain-row" key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.text}</dd>
            </div>
          ))}
        </dl>
        <p className="if-keyvault__preview">
          Preview only: <code>{storedKey ? maskKey(storedKey.key) : draft ? maskKey(draft) : "nvapi-••••••"}</code>
          {draft && storedKey && keyTail(draft) !== keyTail(storedKey.key) ? " · unsaved draft differs" : null}
        </p>
      </div>

      <Dialog
        open={confirmOpen}
        title="Remove your NVIDIA key from this browser?"
        onClose={() => setConfirmOpen(false)}
        actions={
          <>
            <Button
              variant="secondary"
              data-autofocus
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleForget}>
              Remove
            </Button>
          </>
        }
      >
        <p>Server-engine generation keeps working.</p>
      </Dialog>
    </div>
  );
}
