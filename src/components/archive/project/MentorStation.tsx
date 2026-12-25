import { Lock, MessageSquare } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Button from "@/components/archive/shared/Button";
import Field from "@/components/archive/shared/Field";
import Notice from "@/components/archive/shared/Notice";
import Sheet from "@/components/archive/shared/Sheet";
import type { MentorState } from "@/lib/workspace";

/**
 * §08 Mentor. Locked until the idea is really saved; the title block owns the
 * save action and the single failure announcement, so this panel explains the
 * prerequisite in plain text (no duplicate alert, no duplicate save button).
 * Turns are ledger rows, not chat bubbles.
 */
export default function MentorStation({
  saved,
  saveStatus,
  saveMessage,
  mentor,
  onAsk,
  onRetry,
}: {
  saved: boolean;
  saveStatus: "idle" | "loading" | "ready" | "error";
  saveMessage: string | null;
  mentor: MentorState;
  onAsk: (message: string) => void;
  onRetry: (message: string) => void;
}) {
  const [input, setInput] = useState("");
  const lastMessageRef = useRef("");

  useEffect(() => {
    if (mentor.error && lastMessageRef.current) setInput(lastMessageRef.current);
  }, [mentor.error]);

  if (!saved) {
    return (
      <Sheet className="if-station if-station--locked if-mentor">
        <div className="if-station__head">
          <Lock size={18} strokeWidth={1.75} aria-hidden="true" />
          <h3 className="if-station__title">Mentor unlocks after saving</h3>
        </div>
        <p className="if-prose">
          The mentor answers about a saved idea, so the workspace has to accept the save first. Use
          “Save to workspace” in the title block above; this panel unlocks the moment a save succeeds.
        </p>
        {saveStatus === "loading" ? (
          <p className="if-statusline" role="status">
            Saving the idea…
          </p>
        ) : null}
        {saveStatus === "error" && saveMessage ? (
          <p className="if-prose if-prose--muted">
            The last save failed: {saveMessage} The mentor cannot unlock until the server accepts the
            save. If the server has no workspace storage configured, saving will keep failing honestly.
          </p>
        ) : null}
      </Sheet>
    );
  }

  function send(message: string): void {
    const trimmed = message.trim();
    if (trimmed.length === 0 || mentor.pending) return;
    lastMessageRef.current = trimmed;
    onAsk(trimmed);
    setInput("");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    send(input);
  }

  return (
    <Sheet className="if-station if-mentor">
      <div className="if-station__head">
        <MessageSquare size={18} strokeWidth={1.75} aria-hidden="true" />
        <h3 className="if-station__title">Mentor</h3>
      </div>

      {mentor.turns.length === 0 ? (
        <p className="if-prose if-prose--muted">
          Ask about scope, skills, stack, timeline, improvements, or what the examiner will probe.
        </p>
      ) : (
        <ol className="if-transcript">
          {mentor.turns.map((turn, index) => (
            <li
              key={`${index}-${turn.role}`}
              className={`if-transcript__turn if-transcript__turn--${turn.role}`}
            >
              <p className="if-transcript__speaker">{turn.role === "user" ? "You" : "Mentor"}</p>
              <p className="if-transcript__text">{turn.content}</p>
              {turn.pending ? (
                <p className="if-transcript__pending" role="status">
                  Mentor is thinking…
                </p>
              ) : null}
              {turn.role === "assistant" && turn.source === "fallback" ? (
                <span className="if-transcript__note">
                  Template reply — the AI service was unavailable.
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}

      {mentor.error ? (
        <Notice
          tone="error"
          title="Mentor reply failed"
          action={{
            label: "Retry last message",
            onClick: () => {
              if (lastMessageRef.current) onRetry(lastMessageRef.current);
            },
          }}
        >
          {mentor.error} Your message is kept in the field below.
        </Notice>
      ) : null}

      <form className="if-mentor__composer" onSubmit={onSubmit}>
        <Field
          id="if-mentor-input"
          label="Ask the mentor"
          hint="Scope, skills, stack, timeline, improvements, or viva prep."
        >
          <input
            className="if-input"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="e.g. I don't know PyTorch yet — can I still finish in 12 weeks?"
            disabled={mentor.pending}
            autoComplete="off"
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          loading={mentor.pending}
          statusText="Thinking…"
          disabled={mentor.pending || input.trim().length === 0}
        >
          Ask
        </Button>
      </form>
    </Sheet>
  );
}
