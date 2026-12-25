import type {
  DocsState,
  EngineSettings,
  GenerationState,
  Profile,
  ResearchState,
  DocsState as DocsStateType,
} from "@/lib/workspace";
import { DOC_PLAN, type DocKey } from "@/lib/docs";
import { initialDocs } from "@/lib/workspace";

/**
 * Temporary context survives navigation and reload in sessionStorage.
 *
 * Saved: profile (incl. description/languages/layers), engine snapshot, selected
 * project, generation, research and the five per-file documents. Never the saved
 * NVIDIA key (localStorage, explicit Save) and never provider secrets.
 */
const KEY = "ideaforge.workspace.v3";

export interface WorkspaceSnapshot {
  version: 3;
  savedAt: number;
  profile: Profile;
  engine: EngineSettings;
  generation: GenerationState;
  selectedIdeaId: string | null;
  research: ResearchState;
  docs: DocsState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function loadWorkspaceSnapshot(): WorkspaceSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 3) return null;
    if (!isRecord(parsed.profile) || !isRecord(parsed.engine)) return null;
    const generation = parsed.generation;
    if (!isRecord(generation)) return null;
    const docs = isRecord(parsed.docs) ? (parsed.docs as unknown as DocsState) : initialDocs();
    // Re-shape documents against the canonical plan so a stale snapshot cannot
    // drop a file or invent a sixth row.
    const entries = { ...initialDocs().entries };
    if (isRecord(docs.entries)) {
      for (const spec of DOC_PLAN) {
        const entry = (docs.entries as Record<string, unknown>)[spec.key];
        if (isRecord(entry)) {
          entries[spec.key as DocKey] = {
            ...entries[spec.key as DocKey],
            ...(entry as unknown as DocsStateType["entries"][DocKey]),
          };
        }
      }
    }
    return {
      version: 3,
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
      profile: parsed.profile as unknown as Profile,
      engine: parsed.engine as unknown as EngineSettings,
      generation: generation as unknown as GenerationState,
      selectedIdeaId: typeof parsed.selectedIdeaId === "string" ? parsed.selectedIdeaId : null,
      research: isRecord(parsed.research)
        ? (parsed.research as unknown as ResearchState)
        : { status: "idle" },
      docs: {
        ...initialDocs(),
        ...docs,
        planStatus: docs.planStatus === "ready" ? "ready" : "idle",
        entries,
      },
    };
  } catch {
    return null;
  }
}

export function saveWorkspaceSnapshot(snapshot: Omit<WorkspaceSnapshot, "version" | "savedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const payload: WorkspaceSnapshot = { ...snapshot, version: 3, savedAt: Date.now() };
    window.sessionStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* quota/unavailable: the UI stays functional and Settings reports state honestly */
  }
}

export function clearWorkspaceSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

export function snapshotSavedAt(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) && typeof parsed.savedAt === "number" ? parsed.savedAt : null;
  } catch {
    return null;
  }
}
