/**
 * Session-scoped workspace identity. The only value that survives a reload;
 * everything else is in-memory by design (documented in the Guide/Settings).
 */
const KEY = "syntheos_session";

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = "s_" + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

export function clearSessionId(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable — nothing to clear */
  }
}
