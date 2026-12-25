import { createHash } from "node:crypto";
import {
  NVIDIA_BASE_URL,
  NVIDIA_DEFAULT_MODEL,
  clampNumber,
} from "../src/lib/models.ts";

const PROVIDER_TIMEOUT_MS = 45000;
// Nemotron Ultra reasons before answering; give NVIDIA room for a 16k-token reply.
const NVIDIA_TIMEOUT_MS = 240000;
const RATE_LIMIT_RETRIES = 3;
const RATE_LIMIT_BACKOFF_MS = 2000;
const MAX_BACKOFF_MS = 10000;
const COOLDOWN_RATE_LIMIT_MS = 60_000; // transient 429 -> skip provider for 1 min
const COOLDOWN_QUOTA_MS = 10 * 60_000; // account exhausted -> skip for 10 min

/** Engine settings supplied by the browser for one request (never persisted server-side). */
export interface EngineRequest {
  /** The visitor's own NVIDIA key, already format-checked by the server. */
  nvidiaApiKey?: string;
  /** Model requested for the visitor's key. Ignored for the managed key. */
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  thinking?: boolean;
  /** Legacy field kept for API compatibility; the engine is NVIDIA-only. */
  prefer?: string;
}

interface ProviderConfig {
  name: "nvidia";
  baseUrl: string;
  apiKey: string;
  model: string;
  maxOutput?: number;
  temperature?: number;
  topP?: number;
  thinking?: boolean;
  /** True when this provider was configured from the visitor's own key. */
  userKey?: boolean;
  timeoutMs?: number;
}

function nvidiaSampling(engine: EngineRequest) {
  return {
    temperature: clampNumber(engine.temperature, 0, 2, 1),
    topP: clampNumber(engine.topP, 0, 1, 0.95),
    thinking: engine.thinking !== false,
  };
}

/**
 * NVIDIA IS THE ONLY PROVIDER. The visitor's saved key goes first; the server's
 * managed NVIDIA key is the fallback. No Gemini, Groq, Zen or any other provider
 * is ever mixed in. If both keys are absent/fail, the deterministic template
 * engine answers (never a different model).
 */
function providers(engine: EngineRequest): ProviderConfig[] {
  const { temperature, topP, thinking } = nvidiaSampling(engine);
  const pool: ProviderConfig[] = [];

  const userKey = engine.nvidiaApiKey?.trim() ?? "";
  const managedKey = (process.env.NVIDIA_API_KEY ?? "").trim();

  if (userKey.length > 0) {
    pool.push({
      name: "nvidia",
      baseUrl: NVIDIA_BASE_URL,
      apiKey: userKey,
      model: engine.model?.trim() || NVIDIA_DEFAULT_MODEL,
      maxOutput: 16384,
      temperature,
      topP,
      thinking,
      userKey: true,
      timeoutMs: NVIDIA_TIMEOUT_MS,
    });
  }

  // Do not retry the same credential twice when the visitor pasted the managed key.
  if (managedKey.length > 0 && managedKey !== userKey) {
    pool.push({
      name: "nvidia",
      baseUrl: NVIDIA_BASE_URL,
      apiKey: managedKey,
      model: process.env.NVIDIA_MODEL?.trim() || NVIDIA_DEFAULT_MODEL,
      maxOutput: 16384,
      temperature,
      topP,
      thinking,
      timeoutMs: NVIDIA_TIMEOUT_MS,
    });
  }

  return pool;
}

// Bodies that say the account itself is exhausted — retrying can never succeed.
const QUOTA_PATTERNS = /free.?usage.?limit|quota|rate limit exceeded|insufficient balance|credits/i;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// Serialize LLM calls: a single key has per-minute limits, and parallel clicks
// (generate + research + files in quick succession) exhaust the window.
let tail: Promise<unknown> = Promise.resolve();
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = tail.then(fn, fn);
  tail = run.catch(() => undefined);
  return run;
}

// Per-credential cooldown memory: a key that just rate-limited is skipped
// instantly for the rest of its window instead of burning retry backoff.
const cooldownUntil = new Map<string, number>();

// A hash of the actual credential scopes a cooldown to the key that earned it —
// one visitor's rejected key must never throttle every other visitor's key.
function credentialId(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex").slice(0, 16);
}

function cooldownKey(p: ProviderConfig): string {
  return `${p.baseUrl}#${credentialId(p.apiKey)}`;
}

function providerOnCooldown(p: ProviderConfig): boolean {
  const until = cooldownUntil.get(cooldownKey(p));
  if (until === undefined) return false;
  if (Date.now() >= until) {
    cooldownUntil.delete(cooldownKey(p));
    return false;
  }
  return true;
}

interface ProviderReply {
  text: string;
  provider: string;
  model: string;
  elapsedMs: number;
  /** "user" when the visitor's key produced this reply, "managed" for the server key. */
  keySource: "user" | "managed";
}

async function callProvider(
  p: ProviderConfig,
  system: string,
  user: string,
  engineMaxTokens: number,
): Promise<ProviderReply | { error: string }> {
  if (providerOnCooldown(p)) return { error: "rate_limited" };
  const startedAt = Date.now();
  for (let attempt = 0; attempt <= RATE_LIMIT_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), p.timeoutMs ?? PROVIDER_TIMEOUT_MS);
    try {
      const tokenLimit = Math.max(1, Math.min(engineMaxTokens, p.maxOutput ?? 16384));
      const body: Record<string, unknown> = {
        model: p.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: p.temperature ?? 1,
        max_tokens: tokenLimit,
        top_p: p.topP ?? 0.95,
        stream: false,
      };
      // NVIDIA Nemotron reasoning: the REST API rejects OpenAI's SDK-only `extra_body`
      // envelope ("Unsupported parameter(s): extra_body"); chat_template_kwargs must be
      // sent at the top level of the JSON body. The reply then carries reasoning_content.
      if (p.thinking !== false) {
        body.chat_template_kwargs = { enable_thinking: true };
      }
      const res = await fetch(`${p.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${p.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (res.status === 429 || res.status === 401 || res.status === 403 || (res.status >= 500 && res.status <= 504)) {
        const errBody = await res.text().catch(() => "");
        if (QUOTA_PATTERNS.test(errBody)) {
          // Account-level exhaustion (free usage cap, empty credits) — skip
          // retries, remember it, and let the next credential take over.
          cooldownUntil.set(cooldownKey(p), Date.now() + COOLDOWN_QUOTA_MS);
          return { error: res.status === 429 ? "http_429_quota" : "http_unauthorized" };
        }
        if (attempt < RATE_LIMIT_RETRIES && res.status !== 401 && res.status !== 403) {
          const retryAfter = Number(res.headers.get("retry-after"));
          const base = retryAfter > 0 ? retryAfter * 1000 : RATE_LIMIT_BACKOFF_MS * 2 ** attempt;
          await sleep(Math.min(MAX_BACKOFF_MS, base) + Math.random() * 400);
          continue;
        }
        // Only transient rate/server limits earn an account cooldown — a rejected
        // or malformed key must not poison the next corrected attempt.
        if (res.status === 429 || (res.status >= 500 && res.status <= 504)) {
          cooldownUntil.set(cooldownKey(p), Date.now() + COOLDOWN_RATE_LIMIT_MS);
        }
        return { error: `http_${res.status}` };
      }
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.log(`[llm] NVIDIA http_${res.status}: ${detail.slice(0, 300)}`);
        return { error: `http_${res.status}` };
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string; reasoning_content?: string } }[];
      };
      const msg = data.choices?.[0]?.message;
      let text = typeof msg?.content === "string" && msg.content.length > 0 ? msg.content : "";
      if (!text && typeof msg?.reasoning_content === "string" && msg.reasoning_content.length > 0) {
        // Thinking-only reply (non-streaming): reasoning is all we have.
        text = msg.reasoning_content;
      }
      if (text.length === 0) return { error: "empty_response" };
      return {
        text,
        provider: p.name,
        model: p.model,
        elapsedMs: Date.now() - startedAt,
        keySource: p.userKey ? "user" : "managed",
      };
    } catch (err) {
      if (controller.signal.aborted) return { error: "timeout" };
      return { error: "network" };
    } finally {
      clearTimeout(timer);
    }
  }
  return { error: "http_429" };
}


// ───────────────────────────────────────────────────────────── streaming (SSE)
export interface StreamHandlers {
  onReasoning?: (chunk: string) => void;
  onContent?: (chunk: string) => void;
}

/**
 * Streaming variant of callLlm for the Atelier's live generation view.
 *
 * Reads NVIDIA's OpenAI-compatible SSE stream, forwarding reasoning_content and
 * content deltas as they arrive, and still returns the fully assembled reply so
 * the caller can run the same JSON guard/rank pipeline as the non-streaming route.
 */
async function streamProvider(
  p: ProviderConfig,
  system: string,
  user: string,
  engineMaxTokens: number,
  handlers: StreamHandlers,
  externalSignal?: AbortSignal,
): Promise<ProviderReply | { error: string }> {
  if (providerOnCooldown(p)) return { error: "rate_limited" };
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), p.timeoutMs ?? PROVIDER_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", forwardAbort, { once: true });
  try {
    const tokenLimit = Math.max(1, Math.min(engineMaxTokens, p.maxOutput ?? 16384));
    const body: Record<string, unknown> = {
      model: p.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: p.temperature ?? 1,
      max_tokens: tokenLimit,
      top_p: p.topP ?? 0.95,
      stream: true,
    };
    if (p.thinking !== false) {
      body.chat_template_kwargs = { enable_thinking: true };
    }
    let res: Response | null = null;
    for (let attempt = 0; attempt <= RATE_LIMIT_RETRIES; attempt += 1) {
      if (externalSignal?.aborted) return { error: "cancelled" };
      res = await fetch(`${p.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${p.apiKey}`,
          Accept: "text/event-stream",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (res.ok && res.body) break;
      const detail = await res.text().catch(() => "");
      const quota = QUOTA_PATTERNS.test(detail);
      if (quota) {
        // Account-level exhaustion — retrying can never succeed.
        cooldownUntil.set(cooldownKey(p), Date.now() + COOLDOWN_QUOTA_MS);
        console.log(`[llm] NVIDIA stream http_${res.status}: quota/usage limit`);
        return { error: res.status === 429 ? "http_429_quota" : `http_${res.status}` };
      }
      const retryable = res.status === 429 || (res.status >= 500 && res.status <= 504);
      if (retryable && attempt < RATE_LIMIT_RETRIES) {
        const retryAfter = Number(res.headers.get("retry-after"));
        const base = retryAfter > 0 ? retryAfter * 1000 : RATE_LIMIT_BACKOFF_MS * 2 ** attempt;
        await sleep(Math.min(MAX_BACKOFF_MS, base) + Math.random() * 400);
        continue;
      }
      if (retryable) {
        cooldownUntil.set(cooldownKey(p), Date.now() + COOLDOWN_RATE_LIMIT_MS);
      }
      console.log(`[llm] NVIDIA stream http_${res.status}: ${detail.slice(0, 200)}`);
      return { error: `http_${res.status}${retryable ? "_retryable" : ""}` };
    }
    if (!res || !res.ok || !res.body) {
      return { error: res ? `http_${res.status}` : "network" };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let content = "";
    let reasoning = "";

    const consumeLine = (rawLine: string) => {
      const line = rawLine.replace(/\r$/, "");
      if (!line.startsWith("data:")) return;
      const payload = line.slice(5).trim();
      if (payload.length === 0 || payload === "[DONE]") return;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: { delta?: { content?: string | null; reasoning_content?: string | null } }[];
        };
        const delta = parsed.choices?.[0]?.delta;
        if (!delta) return;
        if (typeof delta.reasoning_content === "string" && delta.reasoning_content.length > 0) {
          reasoning += delta.reasoning_content;
          handlers.onReasoning?.(delta.reasoning_content);
        }
        if (typeof delta.content === "string" && delta.content.length > 0) {
          content += delta.content;
          handlers.onContent?.(delta.content);
        }
      } catch {
        /* ignore malformed keep-alive frames */
      }
    };

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        consumeLine(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }
    }
    if (buffer.length > 0) consumeLine(buffer);

    const text = content.length > 0 ? content : reasoning;
    if (text.length === 0) return { error: "empty_response" };
    return {
      text,
      provider: p.name,
      model: p.model,
      elapsedMs: Date.now() - startedAt,
      keySource: p.userKey ? "user" : "managed",
    };
  } catch (err) {
    if (externalSignal?.aborted) return { error: "cancelled" };
    if (controller.signal.aborted) return { error: "timeout" };
    return { error: "network" };
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", forwardAbort);
  }
}

export async function callLlmStream(
  system: string,
  user: string,
  engine: EngineRequest,
  handlers: StreamHandlers = {},
  defaultMaxTokens = 16384,
  externalSignal?: AbortSignal,
): Promise<LlmResult> {
  const available = providers(engine);
  if (available.length === 0) return { error: "not_configured" };
  const wantedTokens = Math.max(
    1,
    Math.min(clampNumber(engine.maxTokens, 256, 16384, defaultMaxTokens), 16384),
  );

  return serialized(async () => {
    for (const p of available) {
      if (externalSignal?.aborted) return { error: "cancelled" };
      const result = await streamProvider(p, system, user, wantedTokens, handlers, externalSignal);
      if ("text" in result) return result;
      console.log(`[llm] NVIDIA stream ${p.userKey ? "user" : "managed"} key failed: ${result.error} — trying next`);
      if (externalSignal?.aborted) return { error: "cancelled" };
    }
    return { error: "all_providers_failed" };
  });
}

export type LlmResult = ProviderReply | { error: string };

/**
 * Call the NVIDIA engine: the visitor's saved key first, then the server's managed
 * NVIDIA key, then give up so the caller can serve the deterministic fallback.
 */
export async function callLlm(
  system: string,
  user: string,
  engine: EngineRequest = {},
  defaultMaxTokens = 4096,
): Promise<LlmResult> {
  const available = providers(engine);
  if (available.length === 0) return { error: "not_configured" };

  const wantedTokens = Math.max(
    1,
    Math.min(clampNumber(engine.maxTokens, 256, 16384, defaultMaxTokens), 16384),
  );

  return serialized(async () => {
    for (const p of available) {
      const result = await callProvider(p, system, user, wantedTokens);
      if ("text" in result) return result;
      console.log(`[llm] NVIDIA ${p.userKey ? "user" : "managed"} key failed: ${result.error} — trying next`);
    }
    return { error: "all_providers_failed" };
  });
}
