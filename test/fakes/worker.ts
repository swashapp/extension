import { vi } from "vitest";

import { clearListeners } from "./browser";

/** Loads the background entry point, as the browser does when it starts the worker. */
export async function startWorker(): Promise<void> {
  await import("@/core/main");
}

/**
 * Simulates the browser stopping and later restarting the service worker:
 * listeners and every module's in-memory state are lost, while storage,
 * alarms, tabs and registered content scripts survive.
 */
export async function restartWorker(): Promise<void> {
  clearListeners();
  vi.resetModules();
  await startWorker();
}
