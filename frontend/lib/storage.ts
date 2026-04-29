import type { ApplicationResult } from "./types";

export const STORAGE_KEY = "rental_application_result";

export function saveResult(result: ApplicationResult) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
}

export function loadResult(): ApplicationResult | null {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as ApplicationResult;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearResult() {
  window.localStorage.removeItem(STORAGE_KEY);
}
