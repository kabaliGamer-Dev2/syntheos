/**
 * NVIDIA key vault helpers — the only place the browser key is stored.
 *
 * SECURITY CONTRACT (Atelier v2):
 * - Typing never writes storage; only an explicit Save does.
 * - The single documented key is `syntheos.nvidia.key`; nothing else persists it
 *   (no sessionStorage, URL, cookie, console, DOM attribute, toast or title).
 * - A malformed stored value is treated as "no key" and is never rewritten until
 *   an explicit Save.
 * - The raw key exists in memory for the generation payload only; the UI only
 *   ever renders a mask (`nvapi-••••••abcd`).
 */
import { isValidNvidiaKey } from "@/lib/models";

export const NVIDIA_KEY_STORAGE = "syntheos.nvidia.key";

export interface StoredNvidiaKey {
  key: string;
  savedAt: number;
}

function hasStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    // Accessing localStorage itself throws SecurityError when cookies/storage are blocked.
    return typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

/** Read the saved key once. Malformed JSON/shape is "no key" and stays untouched. */
export function readStoredKey(): StoredNvidiaKey | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(NVIDIA_KEY_STORAGE);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.key !== "string" || !isValidNvidiaKey(record.key)) return null;
    if (typeof record.savedAt !== "number" || !Number.isFinite(record.savedAt)) return null;
    return { key: record.key, savedAt: record.savedAt };
  } catch {
    return null;
  }
}

/**
 * Persist a key. Returns the stored record, or null when browser storage is
 * unavailable/throws (the caller shows an honest alert; generation still works).
 */
export function writeStoredKey(key: string): StoredNvidiaKey | null {
  if (!hasStorage()) return null;
  const record: StoredNvidiaKey = { key: key.trim(), savedAt: Date.now() };
  try {
    window.localStorage.setItem(NVIDIA_KEY_STORAGE, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

/** Remove the saved key. Never throws. */
export function clearStoredKey(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(NVIDIA_KEY_STORAGE);
  } catch {
    /* storage unavailable: nothing was persisted in this session anyway */
  }
}

/** The only key representation allowed in the UI: prefix + six dots + last 4. */
export function maskKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length === 0) return "";
  const tail = trimmed.slice(-4);
  const head = trimmed.startsWith("nvapi-") ? "nvapi-" : trimmed.slice(0, Math.min(6, trimmed.length));
  return `${head}••••••${tail}`;
}

export function keyTail(key: string): string {
  return key.trim().slice(-4);
}

/** The saved-at timestamp in the product's short human form ("2 Dec, 03:51"). */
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

export type KeyTestStatus = "idle" | "testing" | "valid" | "invalid" | "unreachable" | "forbidden";

/** Result of the real completion probe. Only ever set from a verify response. */
export interface KeyTestState {
  status: KeyTestStatus;
  message: string | null;
  modelsCount: number | null;
  modelListed: boolean | null;
  rateLimited: boolean;
  /** The exact key and model this result belongs to (memory only, never rendered raw). */
  testedKey: string | null;
  testedModel: string | null;
  testedTail: string | null;
}

export const INITIAL_KEY_TEST: KeyTestState = {
  status: "idle",
  message: null,
  modelsCount: null,
  modelListed: null,
  rateLimited: false,
  testedKey: null,
  testedModel: null,
  testedTail: null,
};
