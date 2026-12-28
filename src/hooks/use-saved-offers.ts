import { useSyncExternalStore } from "react";

const STORAGE_KEY = "minely:saved-offers:v1";

let savedIds: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();

function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
  } catch {
    return [];
  }
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  savedIds = readSaved();
  loaded = true;
}

function emit() {
  for (const listener of listeners) listener();
}

function writeSaved(next: string[]) {
  savedIds = next;
  loaded = true;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  emit();
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  ensureLoaded();
  return savedIds;
}

function getServerSnapshot() {
  return savedIds;
}

export function useSavedOffers() {
  const ids = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    ids,
    count: ids.length,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => {
      ensureLoaded();
      writeSaved(
        savedIds.includes(id) ? savedIds.filter((value) => value !== id) : [...savedIds, id],
      );
    },
  };
}
