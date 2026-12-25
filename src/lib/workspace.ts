import type { ClientIdea } from "@/lib/types";
import { DEFAULT_ENGINE_PARAMS, NVIDIA_DEFAULT_MODEL, type NvidiaModelSpec } from "@/lib/models";

/**
 * Shared workspace contracts used by the API client, the app store and the
 * document handoff. This module is intentionally side-effect free (no storage
 * access, no legacy reducer state): importing it must never touch the browser.
 */

export type Source = "llm" | "fallback";

export interface Profile {
  interests: string[];
  /** Explicitly chosen tools from the Configure stack (plus learning toggles). */
  skills: string[];
  /** Languages chosen in the Configure stack. */
  languages: string[];
  /** Full-stack layers implied by the chosen stack (ordered). */
  layers: string[];
  difficulty: "low" | "beginner" | "medium" | "high" | "advanced";
  duration_weeks: number;
  /** Project description, passed verbatim into every prompt (max 1,000 chars). */
  notes: string;
}

export interface EngineSettings {
  model: string;
  temperature: number;
  top_p: number;
  max_tokens: number;
  enable_thinking: boolean;
}

export interface EngineReceipt {
  provider: string | null;
  model: string | null;
  key_source: string | null;
  requested_model: string | null;
  thinking: boolean;
  temperature: number;
  top_p: number;
  max_tokens: number;
  elapsed_ms: number;
}

export interface ModelCatalogue {
  base_url: string;
  default_model: string;
  models: NvidiaModelSpec[];
}

export const DEFAULT_ENGINE: EngineSettings = {
  model: NVIDIA_DEFAULT_MODEL,
  temperature: DEFAULT_ENGINE_PARAMS.temperature,
  top_p: DEFAULT_ENGINE_PARAMS.topP,
  max_tokens: DEFAULT_ENGINE_PARAMS.maxTokens,
  enable_thinking: DEFAULT_ENGINE_PARAMS.thinking,
};

export interface GeneratedResult {
  ideas: ClientIdea[];
  source: Source;
  provider: string | null;
  requestedCount: number;
  returnedCount: number;
  discardedCount: number;
  profile: Profile;
  engine: EngineSettings;
  receipt: EngineReceipt;
}
