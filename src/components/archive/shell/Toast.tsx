import { AlertCircle, Check, Info } from "lucide-react";
import { useEffect, useState } from "react";
import type { ToastState } from "@/lib/workspace";

const TONE_ICONS = {
  success: Check,
  error: AlertCircle,
  info: Info,
} as const;

/** Copy/download/save confirmation. Auto-dismisses after 4s, pauses on hover/focus. */
export default function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast || paused) return;
    const timer = window.setTimeout(() => onDismiss(toast.id), 4000);
    return () => window.clearTimeout(timer);
  }, [toast, paused, onDismiss]);

  if (!toast) return null;
  const Icon = TONE_ICONS[toast.tone];

  return (
    <div
      className={`if-toast if-toast--${toast.tone}`}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  );
}
