import {
  BookOpen,
  FileText,
  Layers,
  PenLine,
  Settings,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Gates, ViewId } from "@/lib/workspace";

export interface RouteDef {
  id: ViewId;
  label: string;
  shortLabel: string;
  hash: string;
  navIndex: string;
  icon: LucideIcon;
}

/** The six destinations, in the brief's order (Atelier, Ideas, Project, Documents, Guide, Settings). */
export const ROUTES: RouteDef[] = [
  { id: "atelier", label: "Atelier", shortLabel: "Atelier", hash: "#/atelier", navIndex: "01", icon: PenLine },
  { id: "ideas", label: "Ideas", shortLabel: "Ideas", hash: "#/ideas", navIndex: "02", icon: Layers },
  { id: "project", label: "Project", shortLabel: "Project", hash: "#/project", navIndex: "03", icon: Sprout },
  { id: "documents", label: "Documents", shortLabel: "Docs", hash: "#/documents", navIndex: "04", icon: FileText },
  { id: "guide", label: "Guide", shortLabel: "Guide", hash: "#/guide", navIndex: "05", icon: BookOpen },
  { id: "settings", label: "Settings", shortLabel: "Settings", hash: "#/settings", navIndex: "06", icon: Settings },
];

const VIEW_IDS = new Set<string>(ROUTES.map((route) => route.id));

export function routeFor(view: ViewId): RouteDef {
  return ROUTES.find((route) => route.id === view) ?? ROUTES[0];
}

/** Unknown or empty hashes resolve to the Atelier; never throws. */
export function parseHash(hash: string): ViewId {
  const cleaned = hash.replace(/^#\/?/, "").split("?")[0].split("/")[0].trim();
  return VIEW_IDS.has(cleaned) ? (cleaned as ViewId) : "atelier";
}

export type GateResult =
  | { allowed: true }
  | {
      allowed: false;
      reason: string;
      heading: string;
      body: string;
      cta: { label: string; view: ViewId };
    };

export function gateFor(view: ViewId, gates: Gates): GateResult {
  if (view === "ideas" && !gates.ideas) {
    const reason = "Generate your three ideas first.";
    return {
      allowed: false,
      reason,
      heading: "No sheets yet",
      body: `${reason} Three ranked sheets appear here after your first generation.`,
      cta: { label: "Configure the atelier", view: "atelier" },
    };
  }
  if ((view === "project" || view === "documents") && !gates.project) {
    if (!gates.ideas) {
      const reason = "Generate your three ideas first.";
      return {
        allowed: false,
        reason,
        heading: "No sheet to open",
        body: `${reason} The atelier turns a profile into three ranked sheets; open one to see its deep dive.`,
        cta: { label: "Configure the atelier", view: "atelier" },
      };
    }
    const reason = "Open a sheet from Ideas first.";
    return {
      allowed: false,
      reason,
      heading: "No sheet selected",
      body: `${reason} All three sheets are equally usable — open any one to continue.`,
      cta: { label: "Go to Ideas", view: "ideas" },
    };
  }
  return { allowed: true };
}

export function useHashRoute(): { view: ViewId; navigate: (view: ViewId) => void } {
  const read = useCallback((): ViewId => {
    if (typeof window === "undefined") return "atelier";
    return parseHash(window.location.hash);
  }, []);
  const [view, setView] = useState<ViewId>(read);

  useEffect(() => {
    function sync() {
      const raw = window.location.hash;
      const parsed = parseHash(raw);
      const canonical = `#/${parsed}`;
      if (raw !== canonical) {
        try {
          window.history.replaceState(null, "", canonical);
        } catch {
          window.location.hash = canonical;
        }
      }
      setView(parsed);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    document.title = `IdeaForge — ${routeFor(view).label}`;
  }, [view]);

  const navigate = useCallback((next: ViewId) => {
    const target = `#/${next}`;
    if (window.location.hash === target) return;
    window.location.hash = target;
  }, []);

  return { view, navigate };
}
