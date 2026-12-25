import type { Difficulty } from "@/lib/types";

export interface ScopePreset {
  id: string;
  label: string;
  weeks: number;
  difficulty: Difficulty;
  note: string;
}

/** The three scopes the Atelier offers. They write real fields only. */
export const SCOPE_PRESETS: readonly ScopePreset[] = [
  {
    id: "solo",
    label: "Solo capstone",
    weeks: 16,
    difficulty: "medium",
    note: "I want a project I can finish alone, with a clear weekly build order.",
  },
  {
    id: "hackathon",
    label: "Hackathon sprint",
    weeks: 4,
    difficulty: "high",
    note: "I need a tight, demoable build with the sharpest scope in four weeks.",
  },
  {
    id: "research",
    label: "Research prototype",
    weeks: 24,
    difficulty: "advanced",
    note: "I want a technically deep prototype with room for evaluation and a write-up.",
  },
] as const;

export function scopePresetOf(weeks: number, difficulty: Difficulty): ScopePreset | null {
  return (
    SCOPE_PRESETS.find((preset) => preset.weeks === weeks && preset.difficulty === difficulty) ?? null
  );
}

export function isPresetNote(note: string): boolean {
  const trimmed = note.trim();
  return SCOPE_PRESETS.some((preset) => preset.note === trimmed);
}
