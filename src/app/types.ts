import type { ClientIdea, ResearchDossier } from "@/lib/types";
import type { DocKey } from "@/lib/docs";
import type { SavedProject } from "@/lib/saved";
import type { GeneratedResult, Source } from "@/lib/workspace";

/** The five destinations in the new front end. */
export type PageId = "landing" | "configure" | "ideas" | "deep-dive" | "documents";

/* ───────────────────────── Configure screen state ───────────────────────── */

export type DifficultyChoice = "Beginner-Friendly" | "Intermediate" | "Advanced";
export type TimelineChoice = "48h Hackathon" | "2–3 Weeks" | "6–8 Weeks" | "Custom";
export type FormatChoice = "Individual" | "Team (2–4)";
export type GenerationMode = "automatic" | "customized";

export interface CustomBrief {
  problem: string;
  requirements: string;
  audience: string;
  functionality: string;
  restrictions: string;
  instructions: string;
}

export interface ConfigureForm {
  /** Tech ids from TECH_CATALOG (plus custom ids). */
  tech: string[];
  customTech: { id: string; name: string; category: string }[];
  /** Empty string = the visitor has not chosen yet. */
  difficulty: DifficultyChoice | "";
  timeline: TimelineChoice | "";
  /** Weeks the visitor types when timeline === "Custom" (kept as raw input text). */
  customWeeks: string;
  format: FormatChoice | "";
  domain: string;
  experience: string;
  appType: string;
  interests: string[];
  learning: string[];
  mode: GenerationMode | "";
  custom: CustomBrief;
}

/** Nothing is preselected — every choice belongs to the visitor. */
export const DEFAULT_CONFIGURE: ConfigureForm = {
  tech: [],
  customTech: [],
  difficulty: "",
  timeline: "",
  customWeeks: "",
  format: "",
  domain: "",
  experience: "",
  appType: "",
  interests: [],
  learning: [],
  mode: "",
  custom: {
    problem: "",
    requirements: "",
    audience: "",
    functionality: "",
    restrictions: "",
    instructions: "",
  },
};

/* ───────────────────────── Live generation state ───────────────────────── */

export type StreamSlotState = "waiting" | "composing" | "ready";

export interface StreamView {
  status: "idle" | "streaming" | "done" | "error";
  phaseLabel: string;
  phases: string[];
  reasoningChars: number;
  contentChars: number;
  /** Server-reported completion percentage (0–100). */
  progress: number;
  slots: [StreamSlotState, StreamSlotState, StreamSlotState];
  error: string | null;
}

export function initialStream(): StreamView {
  return {
    status: "idle",
    phaseLabel: "",
    phases: [],
    reasoningChars: 0,
    contentChars: 0,
    progress: 0,
    slots: ["waiting", "waiting", "waiting"],
    error: null,
  };
}

/* ───────────────────────── Documents state ───────────────────────── */

export interface DocEntry {
  status: "idle" | "running" | "done" | "error";
  content: string | null;
  source: Source | null;
  error: string | null;
  elapsedMs: number | null;
}

export function initialDocs(keys: DocKey[]): Record<DocKey, DocEntry> {
  const empty = () => ({ status: "idle" as const, content: null, source: null, error: null, elapsedMs: null });
  return Object.fromEntries(keys.map((key) => [key, empty()])) as Record<DocKey, DocEntry>;
}

/* ───────────────────────── Research state ───────────────────────── */

export interface ResearchEntry {
  status: "idle" | "running" | "done" | "error";
  dossier: ResearchDossier | null;
  source: Source | null;
  provider: string | null;
  error: string | null;
}

/* ───────────────────────── Whole app snapshot ───────────────────────── */

export interface AppSnapshot {
  configure: ConfigureForm;
  generated: GeneratedResult | null;
  selectedIdeaId: string | null;
  research: ResearchEntry | null;
  docs: Record<DocKey, DocEntry>;
  agentsMd: string | null;
}

export interface AppContextValue extends AppSnapshot {
  /** Server document plan (generation order). */
  docPlan: { file: string; key: DocKey; label: string; title: string; purpose: string }[];
  stream: StreamView;
  docsRunning: boolean;
  updateConfigure: (patch: Partial<ConfigureForm>) => void;
  generate: () => Promise<boolean>;
  cancelGenerate: () => void;
  selectIdea: (id: string | null) => void;
  /** Run deep research on the selected idea (dossier JSON). */
  runResearch: () => Promise<void>;
  runDocs: (keys: DocKey[]) => Promise<void>;
  runAllDocs: () => Promise<void>;
  /** Rebuild AGENTS.md from the documents that already exist (no new requests). */
  buildHandoff: () => void;
  selectedIdea: ClientIdea | null;
  /** Projects saved to this browser (localStorage), newest first. */
  savedProjects: SavedProject[];
  /** Save one idea from the current generation snapshot. */
  saveProject: (ideaId: string) => void;
  /** Remove a saved project by its saved id. */
  unsaveProject: (id: string) => void;
  /** Restore a saved snapshot into the workspace (clears stale research/docs). */
  openSavedProject: (id: string) => void;
  reset: () => void;
}
