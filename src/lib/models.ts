/**
 * NVIDIA engine catalogue shared by the browser and the server.
 *
 * This file is imported by BOTH sides (`src/` through the `@/` alias and
 * `lib/llm.ts` / `server/index.mjs` through a relative .ts import), so it must
 * stay dependency-free and side-effect-free.
 */

export const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";

/** Default model: NVIDIA Nemotron 3.5 Super VL 120B. */
export const NVIDIA_DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b";

export interface NvidiaModelSpec {
  /** Exact model id sent to the OpenAI-compatible endpoint. */
  id: string;
  label: string;
  /** Total parameter scale, e.g. "550B". */
  totalParams: string;
  /** Active parameter scale (MoE), e.g. "55B". */
  activeParams: string;
  /** Whether the model is served with reasoning ("thinking") output. */
  thinking: boolean;
  /** One sentence the UI can show under the model name. */
  blurb: string;
}

/** NVIDIA is the only provider, and this is the only model it may use. */
export const NVIDIA_MODELS: readonly NvidiaModelSpec[] = [
  {
    id: NVIDIA_DEFAULT_MODEL,
    label: "Nemotron 3.5 Super VL 120B",
    totalParams: "120B",
    activeParams: "12B",
    thinking: true,
    blurb: "The engine: 3.5-generation vision-language reasoning over text, diagrams and screenshots.",
  },
];

export const DEFAULT_ENGINE_PARAMS = {
  temperature: 1,
  topP: 0.95,
  maxTokens: 16384,
  thinking: true,
} as const;

export const ENGINE_LIMITS = {
  temperature: { min: 0, max: 2, step: 0.05 },
  topP: { min: 0, max: 1, step: 0.01 },
  maxTokens: { min: 256, max: 16384, step: 256 },
} as const;

const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/i;
const API_KEY_PATTERN = /^[A-Za-z0-9._-]{20,200}$/;

/** `vendor/model` model ids, e.g. `nvidia/nemotron-3.5-super-vl-120b-a12b`. */
export function isValidModelId(value: string): boolean {
  return MODEL_ID_PATTERN.test(value.trim());
}

/** NVIDIA API keys are opaque tokens: 20–200 url-safe characters, no whitespace. */
export function isValidNvidiaKey(value: string): boolean {
  return API_KEY_PATTERN.test(value.trim());
}

export function modelLabel(id: string | null | undefined): string {
  if (!id) return "Server engine";
  return NVIDIA_MODELS.find((model) => model.id === id)?.label ?? id;
}

/** Short display for the GenerateBar ("Ultra 550B", "Super 120B", or a custom id). */
export function displayModelShort(id: string | null | undefined): string {
  if (!id) return "Server engine";
  const known = NVIDIA_MODELS.find((model) => model.id === id);
  if (known) return known.label.replace(/^Nemotron\s+[\d.]+\s+/, "") || known.label;
  return id;
}

/** The model-id tail shown after the ellipsis in the engine plate (`…550b-a55b`). */
export function modelIdTail(id: string | null | undefined): string {
  const trimmed = (id ?? "").trim();
  if (trimmed.length === 0) return "—";
  const segments = trimmed.split("-").filter((segment) => segment.length > 0);
  if (segments.length < 2) return trimmed;
  return segments.slice(-2).join("-");
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
