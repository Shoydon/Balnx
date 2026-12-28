const PREFIX = "balnx.v1";

export const STORAGE_KEYS = {
  selectedChains: `${PREFIX}.selected-chains`,
  theme: `${PREFIX}.theme`,
  manualTokens: `${PREFIX}.manual-tokens`,
  customChains: `${PREFIX}.custom-chains`,
} as const;

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

export function readStorage<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable (private mode, quota). Persisting is best-effort.
  }
}

export function removeStorage(key: string): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}
