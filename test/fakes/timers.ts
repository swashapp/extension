import { vi } from "vitest";

// Real intervals the core starts. Module reloads do not stop them, so a
// stopped worker or a finished test must clear them itself.
const intervals = new Set<ReturnType<typeof setInterval>>();

/** Records every real interval so `clearWorkerTimers` can stop it. */
export function trackIntervals(): void {
  const realSetInterval = globalThis.setInterval;
  globalThis.setInterval = ((...args: Parameters<typeof setInterval>) => {
    const id = realSetInterval(...args);
    intervals.add(id);
    return id;
  }) as typeof setInterval;
}

/** Stops every timer the core started, as stopping the worker does. */
export function clearWorkerTimers(): void {
  for (const id of intervals) clearInterval(id);
  intervals.clear();
  if (vi.isFakeTimers()) vi.clearAllTimers();
}
