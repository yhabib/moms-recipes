/**
 * The user's chosen unit system, kept in the browser's localStorage.
 * Every function is safe to call when localStorage is missing or fails.
 */

export const UNIT_SYSTEM_STORAGE_KEY = "moms-recipes:unit-system";

/** Returns localStorage, or null when it is missing or access throws. */
function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Returns the stored unit system, or "metric" when nothing valid is stored. */
export function loadUnitSystem(): "metric" | "us" {
  try {
    const value = storage()?.getItem(UNIT_SYSTEM_STORAGE_KEY);
    return value === "us" ? "us" : "metric";
  } catch {
    return "metric";
  }
}

/** Stores the unit system; silently does nothing when storage is unavailable. */
export function saveUnitSystem(system: "metric" | "us"): void {
  try {
    storage()?.setItem(UNIT_SYSTEM_STORAGE_KEY, system);
  } catch {
    // Storage is full or blocked; the choice just won't be remembered.
  }
}
