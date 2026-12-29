const KEY = "minely-pending-idea";

export function normalizeIdea(value: string | null | undefined): string | null {
  const text = value?.trim().slice(0, 80) ?? "";
  return text || null;
}

export function savePendingIdea(idea: string): void {
  const next = normalizeIdea(idea);
  if (!next || typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(KEY, next);
}

export function readPendingIdea(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  return normalizeIdea(sessionStorage.getItem(KEY));
}

export function clearPendingIdea(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(KEY);
}

export function resolvePendingIdea(urlIdea?: string | null): string | null {
  const fromUrl = normalizeIdea(urlIdea);
  if (fromUrl) {
    savePendingIdea(fromUrl);
    return fromUrl;
  }
  return readPendingIdea();
}

/** App search that opens Nova busca with the saved idea, without starting a job. */
export function buscaSearchForIdea(idea: string): { aba: "busca"; nicho: string } {
  return { aba: "busca", nicho: idea };
}
