import { getSessionId } from "@/lib/session";import type {
  ClientIdea,
  MentorIntent,
  MentorMessage,
  ProjectFiles,
  ResearchDossier,
} from "@/lib/types";
import { DOC_PLAN, type DocKey, type DocSpec } from "@/lib/docs";
import type {
  EngineReceipt,
  EngineSettings,
  GeneratedResult,
  ModelCatalogue,
  Profile,
  Source,
} from "@/lib/workspace";

export class ApiError extends Error {
  readonly code: number;
  readonly retryable: boolean;

  constructor(code: number, message: string, retryable: boolean) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.retryable = retryable;
  }
}

export interface Failure {
  message: string;
  code: number;
  retryable: boolean;
}

export function toFailure(error: unknown): Failure {
  if (error instanceof ApiError) {
    return { message: error.message, code: error.code, retryable: error.retryable };
  }
  return {
    message: "Something went wrong while talking to the server. Try again.",
    code: 0,
    retryable: true,
  };
}

const REQUEST_FAILED = "The server could not complete the request.";
const VALIDATION_FAILED = "Some profile details were rejected. Check the fields and try again.";

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Could not reach the server. Check the connection and try again.", true);
  }
  let payload: { ok?: boolean; message?: string } | null = null;
  try {
    payload = (await response.json()) as { ok?: boolean; message?: string };
  } catch {
    payload = null;
  }
  if (!response.ok || payload === null || payload.ok !== true) {
    const message = payload?.message ?? (response.status === 422 ? VALIDATION_FAILED : REQUEST_FAILED);
    throw new ApiError(response.status, message, response.status === 429 || response.status >= 500);
  }
  return payload as T;
}

/**
 * Effective skills: the tools the visitor actually chose (deduped, order kept).
 * Languages and layers travel as their own fields — they must not be expanded
 * into unselected tool names (picking Python + React does not mean the student
 * knows Django, Flask, Pandas, Next.js or Redux).
 */
export function effectiveSkills(profile: Profile): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of profile.skills) {
    const trimmed = value.trim();
    const key = trimmed.toLowerCase();
    if (key.length === 0 || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function profileBody(profile: Profile): Record<string, unknown> {
  return {
    interests: profile.interests,
    skills: effectiveSkills(profile),
    languages: profile.languages,
    layers: profile.layers,
    difficulty: profile.difficulty,
    duration_weeks: profile.duration_weeks,
    count: 3,
    user_model: "nvidia",
    ...(profile.notes.trim().length > 0 ? { notes: profile.notes } : {}),
  };
}

function engineBody(engine: EngineSettings, apiKey: string | null): Record<string, unknown> {
  return {
    nvidia_model: engine.model,
    temperature: engine.temperature,
    top_p: engine.top_p,
    max_tokens: engine.max_tokens,
    enable_thinking: engine.enable_thinking,
    ...(apiKey && apiKey.length > 0 ? { nvidia_api_key: apiKey } : {}),
  };
}

interface GenerateResponse {
  source: Source;
  provider: string | null;
  requested_count: number;
  returned_count: number;
  discarded_count: number;
  engine: EngineReceipt;
  ideas: ClientIdea[];
}

function resultFromPayload(
  payload: GenerateResponse,
  profile: Profile,
  engine: EngineSettings,
): GeneratedResult {
  return {
    ideas: payload.ideas,
    source: payload.source,
    provider: payload.provider ?? null,
    requestedCount: payload.requested_count ?? 3,
    returnedCount: payload.returned_count ?? payload.ideas.length,
    discardedCount: payload.discarded_count ?? 0,
    profile,
    engine,
    receipt: payload.engine,
  };
}

export async function generateIdeas(
  profile: Profile,
  engine: EngineSettings,
  apiKey: string | null,
): Promise<GeneratedResult> {
  const payload = await postJson<GenerateResponse>("/api/generate", {
    ...profileBody(profile),
    ...engineBody(engine, apiKey),
    session_id: getSessionId(),
  });
  return resultFromPayload(payload, profile, engine);
}

/** SSE handlers for `/api/generate/stream`. */
export interface StreamHandlers {
  onPhase: (stage: string, label: string) => void;
  onReasoning: (text: string) => void;
  onContent: (text: string) => void;
  onSlot: (index: 0 | 1 | 2, state: "waiting" | "composing" | "ready") => void;
  onError: (message: string, code: number) => void;
  /** Real progress from the server: percent 0-100 plus answered character counts. */
  onProgress?: (progress: { percent: number; reasoningChars: number; contentChars: number }) => void;
}

/**
 * POST/SSE streaming generation. Parses the named SSE frames manually because
 * EventSource cannot POST. The caller owns the AbortController (Cancel).
 */
export async function streamIdeas(
  profile: Profile,
  engine: EngineSettings,
  apiKey: string | null,
  handlers: StreamHandlers,
  signal: AbortSignal,
): Promise<GeneratedResult> {
  let response: Response;
  try {
    response = await fetch("/api/generate/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({
        ...profileBody(profile),
        ...engineBody(engine, apiKey),
        session_id: getSessionId(),
      }),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Could not reach the server. Check the connection and try again.", true);
  }
  if (!response.ok) {
    let message = REQUEST_FAILED;
    try {
      const payload = (await response.json()) as { message?: string };
      if (typeof payload.message === "string") message = payload.message;
    } catch {
      /* keep generic message */
    }
    throw new ApiError(response.status, message, response.status === 429 || response.status >= 500);
  }
  if (!response.body) {
    throw new ApiError(0, "The stream could not be opened.", true);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done: GenerateResponse | null = null;
  let streamError: { message: string; code: number } | null = null;

  const dispatchBlock = (block: string): void => {
    const lines = block.split("\n");
    let event = "message";
    let data = "";
    for (const line of lines) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) data += line.slice(5).trim();
    }
    if (data.length === 0) return;
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(data) as Record<string, unknown>;
    } catch {
      return;
    }
    switch (event) {
      case "phase":
        handlers.onPhase(String(payload.stage ?? ""), String(payload.label ?? ""));
        break;
      case "reasoning":
        if (typeof payload.text === "string") handlers.onReasoning(payload.text);
        break;
      case "content":
        if (typeof payload.text === "string") handlers.onContent(payload.text);
        break;
      case "slot": {
        const index = Number(payload.index);
        const state = String(payload.state);
        if ((index === 0 || index === 1 || index === 2) && (state === "waiting" || state === "composing" || state === "ready")) {
          handlers.onSlot(index, state);
        }
        break;
      }
      case "progress": {
        const percent = Number(payload.percent);
        const reasoningChars = Number(payload.reasoning_chars);
        const contentChars = Number(payload.content_chars);
        if (Number.isFinite(percent)) {
          handlers.onProgress?.({
            percent: Math.max(0, Math.min(100, percent)),
            reasoningChars: Number.isFinite(reasoningChars) ? reasoningChars : 0,
            contentChars: Number.isFinite(contentChars) ? contentChars : 0,
          });
        }
        break;
      }
      case "done":
        done = payload as unknown as GenerateResponse;
        break;
      case "error": {
        const message = typeof payload.message === "string" ? payload.message : "Generation failed.";
        const code = typeof payload.code === "number" ? payload.code : 0;
        streamError = { message, code };
        handlers.onError(message, code);
        break;
      }
      default:
        break;
    }
  };

  while (true) {
    const { value, done: finished } = await reader.read();
    if (finished) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      if (part.trim().length > 0) dispatchBlock(part);
    }
  }
  buffer += decoder.decode();
  if (buffer.trim().length > 0) dispatchBlock(buffer);

  if (done !== null) return resultFromPayload(done, profile, engine);
  const failure = streamError as { message: string; code: number } | null;
  if (failure !== null) {
    throw new ApiError(failure.code, failure.message, false);
  }
  throw new ApiError(0, "The stream ended before a result arrived.", true);
}

export interface DocPlanItem {
  spec: DocSpec;
  siblingContextLimit: number;
}

/** `GET /api/project-files/plan` — the server's ordered document contract. */
export async function getDocPlan(): Promise<DocPlanItem[]> {
  let response: Response;
  try {
    response = await fetch("/api/project-files/plan");
  } catch {
    throw new ApiError(0, "Could not load the document plan.", true);
  }
  if (!response.ok) throw new ApiError(response.status, "Could not load the document plan.", true);
  const payload = (await response.json()) as {
    ok?: boolean;
    documents?: DocSpec[];
    sibling_context_limit?: number;
  };
  if (payload.ok !== true || !Array.isArray(payload.documents)) {
    throw new ApiError(response.status, "The document plan was not valid.", false);
  }
  const limit = typeof payload.sibling_context_limit === "number" ? payload.sibling_context_limit : 6000;
  return payload.documents.map((document) => ({ spec: document, siblingContextLimit: limit }));
}

export interface DocRequestInput {
  key: DocKey;
  idea: ClientIdea;
  profile: Profile;
  research: ResearchDossier | undefined;
  contextDocs: Partial<Record<DocKey, string>>;
  engine: EngineSettings;
  apiKey: string | null;
}

/** One file = one request. Later documents carry the earlier ones as context. */
export async function generateDocDocument(
  input: DocRequestInput,
): Promise<{ content: string; source: Source; provider: string | null }> {
  const payload = await postJson<{
    doc: string;
    content: string;
    source: Source;
    provider: string | null;
    engine: EngineReceipt;
  }>(`/api/project-files/${input.key}`, {
    idea: input.idea,
    interests: input.profile.interests,
    skills: effectiveSkills(input.profile),
    languages: input.profile.languages,
    layers: input.profile.layers,
    difficulty: input.profile.difficulty,
    duration_weeks: input.profile.duration_weeks,
    ...(input.profile.notes.trim().length > 0 ? { notes: input.profile.notes } : {}),
    ...(input.research ? { research: input.research } : {}),
    // The server keys sibling documents by canonical file name (`PRD.md`, …).
    context: {
      docs: Object.fromEntries(
        DOC_PLAN.flatMap((spec) => {
          const content = input.contextDocs[spec.key];
          return typeof content === "string" && content.trim().length > 0 ? [[spec.file, content]] : [];
        }),
      ),
    },
    ...engineBody(input.engine, input.apiKey),
  });
  if (typeof payload.content !== "string") {
    throw new ApiError(0, "The document request returned no content.", true);
  }
  return {
    content: payload.content,
    source: payload.source,
    provider: payload.provider ?? null,
  };
}

export async function saveIdea(idea: ClientIdea): Promise<{ id: string }> {
  const payload = await postJson<{ id: string }>("/api/ideas", {
    session_id: getSessionId(),
    idea,
  });
  return { id: payload.id };
}

export async function researchIdea(
  idea: ClientIdea,
  profile: Profile,
  engine: EngineSettings,
  apiKey: string | null,
): Promise<{ dossier: ResearchDossier; source: Source; provider: string | null }> {
  const payload = await postJson<{
    source: Source;
    provider: string | null;
    engine: EngineReceipt;
    dossier: ResearchDossier;
  }>("/api/research", {
    ...profileBody(profile),
    ...engineBody(engine, apiKey),
    idea,
  });
  return { dossier: payload.dossier, source: payload.source, provider: payload.provider ?? null };
}

export async function askMentor(input: {
  ideaId: string;
  message: string;
  history: MentorMessage[];
  engine: EngineSettings;
  apiKey: string | null;
}): Promise<{ reply: string; source: Source; intent: MentorIntent }> {
  const payload = await postJson<{ reply: string; source: Source; intent: MentorIntent }>(
    "/api/mentor",
    {
      idea_id: input.ideaId,
      session_id: getSessionId(),
      message: input.message,
      history: input.history,
      ...engineBody(input.engine, input.apiKey),
    },
  );
  return { reply: payload.reply, source: payload.source, intent: payload.intent };
}

export async function getModels(signal?: AbortSignal): Promise<ModelCatalogue> {
  let response: Response;
  try {
    response = await fetch("/api/models", { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Could not load the model catalogue.", true);
  }
  if (!response.ok) throw new ApiError(response.status, "Could not load the model catalogue.", true);
  const payload = (await response.json()) as {
    ok?: boolean;
    base_url?: string;
    default_model?: string;
    models?: ModelCatalogue["models"];
  };
  if (payload.ok !== true || !Array.isArray(payload.models) || typeof payload.default_model !== "string") {
    throw new ApiError(response.status, "The model catalogue was not valid.", false);
  }
  return {
    base_url: payload.base_url ?? "",
    default_model: payload.default_model,
    models: payload.models,
  };
}

export type VerifyResult =
  | { kind: "valid"; modelsCount: number | null; modelListed: boolean | null; rateLimited: boolean }
  | { kind: "invalid_key" | "model_unavailable" | "unreachable" | "invalid_request"; message: string };

export async function verifyKey(apiKey: string, model: string): Promise<VerifyResult> {
  let response: Response;
  try {
    response = await fetch("/api/nvidia/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: apiKey, model }),
    });
  } catch {
    return { kind: "unreachable", message: "Could not reach the server. Check the connection." };
  }
  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }
  if (payload === null) return { kind: "unreachable", message: "The verification endpoint did not answer." };
  if (payload.ok === true) {
    return {
      kind: "valid",
      modelsCount: typeof payload.models_count === "number" ? payload.models_count : null,
      modelListed: typeof payload.model_listed === "boolean" ? payload.model_listed : null,
      rateLimited: payload.rate_limited === true,
    };
  }
  const error = typeof payload.error === "string" ? payload.error : "unreachable";
  const message =
    typeof payload.message === "string" ? payload.message : "The key could not be verified. Try again.";
  if (error === "invalid_key" || error === "model_unavailable" || error === "invalid_request") {
    return { kind: error, message };
  }
  return { kind: "unreachable", message };
}

export interface Health {
  ok: boolean;
  service: string;
  version: string;
  time: string;
  llm_configured: boolean;
  db_configured: boolean;
  provider_policy?: string;
  nvidia_default_model?: string;
  nvidia_key_present?: boolean;
}

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  let response: Response;
  try {
    response = await fetch("/api/health", { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Status unavailable. The server did not answer.", true);
  }
  if (!response.ok) throw new ApiError(response.status, "Status unavailable.", true);
  return (await response.json()) as Health;
}

export type { ProjectFiles };
