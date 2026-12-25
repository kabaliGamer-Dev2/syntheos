/**
 * Saved projects — browser-local bookmarks for generated ideas.
 *
 * A saved project keeps the whole generated snapshot (ideas, profile, engine,
 * receipt) so it can be reopened in a fresh tab and taken straight into the
 * deep dive even after the session-scoped workspace has been cleared.
 * Storage is localStorage so saves survive closing the tab; everything is
 * wrapped so blocked/full storage degrades to in-memory only.
 */
import type { GeneratedResult } from "@/lib/workspace";

export const SAVED_PROJECTS_KEY = "syntheos.saved-projects.v1";

export interface SavedProject {
  /** Stable id for this saved entry (the idea id from the snapshot). */
  id: string;
  ideaId: string;
  savedAt: number;
  result: GeneratedResult;
}

function hasStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function isSavedProject(value: unknown): value is SavedProject {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || record.id.length === 0) return false;
  if (typeof record.ideaId !== "string" || record.ideaId.length === 0) return false;
  if (typeof record.savedAt !== "number" || !Number.isFinite(record.savedAt)) return false;
  const result = record.result as Partial<GeneratedResult> | undefined;
  if (!result || typeof result !== "object" || !Array.isArray(result.ideas)) return false;
  if (!result.ideas.some((idea) => idea && typeof idea === "object" && (idea as { id?: unknown }).id === record.ideaId)) {
    return false;
  }
  return true;
}

/** Read every valid saved project, newest first. Malformed entries are ignored. */
export function readSavedProjects(): SavedProject[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(SAVED_PROJECTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isSavedProject)
      .sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

/** Persist the full list. Returns false when storage is unavailable or throws. */
export function writeSavedProjects(projects: SavedProject[]): boolean {
  if (!hasStorage()) return false;
  try {
    window.localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

/** Build a saved entry for one idea out of the current generated snapshot. */
export function createSavedProject(result: GeneratedResult, ideaId: string): SavedProject | null {
  if (!result.ideas.some((idea) => idea.id === ideaId)) return null;
  return {
    id: ideaId,
    ideaId,
    savedAt: Date.now(),
    // Snapshot by value so later generations cannot mutate a saved project.
    result: JSON.parse(JSON.stringify(result)) as GeneratedResult,
  };
}

export function formatSavedAt(savedAt: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(savedAt));
  } catch {
    return "just now";
  }
}
