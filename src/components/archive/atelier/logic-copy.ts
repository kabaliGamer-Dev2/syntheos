import { difficultyLabel, weeksLabel } from "@/lib/format";
import type { EngineSettings, Profile } from "@/lib/workspace";

/** The exact copy for the five pipeline steps and the live profile line. */
export function logicCopy(profile: Profile, engine: EngineSettings) {
  const notes = profile.notes.trim().length;
  return {
    profile: `${profile.interests.length} interests · ${profile.skills.length} technologies · ${notes} notes chars · ${difficultyLabel(
      profile.difficulty,
    )} · ${weeksLabel(profile.duration_weeks)}`,
    prompt: "One system contract · one JSON object · notes passed verbatim",
    steps: [
      "Your brief is read: interests, skills, notes, difficulty and horizon. Exactly three ideas are requested — never more.",
      "One system contract asks for a single JSON object with `ideas[]` and fixed keys; your brief is the user block. Notes are passed verbatim.",
      `Your saved key and model come first (thinking ${engine.enable_thinking ? "on" : "off"}, temperature ${engine.temperature.toFixed(
        2,
      )}, top-p ${engine.top_p.toFixed(2)}, max tokens ${engine.max_tokens.toLocaleString("en-US")}). Then the server's managed pool. 45 s per attempt, 3 attempts, provider cooldowns; if all fail the deterministic fallback answers — and the UI says so.`,
      "The reply is extracted (direct JSON → fenced → balanced braces), then sanitised: title required, difficulty normalised, lists coerced, title capped at 255. Unusable ideas are discarded and counted honestly.",
      "Each idea is scored from model fit plus matched interests and skills; ties go to the higher model score.",
    ],
  };
}
