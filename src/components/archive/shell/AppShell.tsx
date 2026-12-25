import type { ReactNode } from "react";
import type { Gates, ToastState, ViewId } from "@/lib/workspace";
import MobileNav from "./MobileNav";
import NavRail from "./NavRail";
import SkipLink from "./SkipLink";
import Toast from "./Toast";

/**
 * The application frame: skip link first, forest rail (desktop) or bottom nav
 * (mobile), one `<main>` offset so no fixed chrome covers content, and the
 * copy/download confirmation toast.
 */
export default function AppShell({
  view,
  gates,
  onNavigate,
  toast,
  onDismissToast,
  children,
}: {
  view: ViewId;
  gates: Gates;
  onNavigate: (view: ViewId) => void;
  toast: ToastState | null;
  onDismissToast: (id: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="if-shell">
      <SkipLink />
      <NavRail active={view} gates={gates} onNavigate={onNavigate} />
      <MobileNav active={view} gates={gates} onNavigate={onNavigate} />
      <main id="main" className="if-main" tabIndex={-1}>
        {children}
      </main>
      <Toast toast={toast} onDismiss={onDismissToast} />
    </div>
  );
}
