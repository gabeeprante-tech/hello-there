export const DEMO_STEP_COUNT = 8;

export function demoStepLabel(step: number, total = DEMO_STEP_COUNT): string {
  const safeTotal = Math.max(1, Math.floor(total));
  const safeStep = Math.min(safeTotal, Math.max(0, Math.floor(step)));
  return `${String(safeStep).padStart(2, "0")}/${String(safeTotal).padStart(2, "0")}`;
}

export function demoStepTime(step: number, snaps: readonly number[]): number {
  if (step <= 0) return 0;
  const index = Math.min(snaps.length, Math.floor(step)) - 1;
  return snaps[index] ?? 0;
}
