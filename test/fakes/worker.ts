import { vi } from "vitest";

import { clearListeners } from "./browser";
import { clearWorkerTimers } from "./timers";

/** Loads the background entry point, as the browser does when it starts the worker. */
export async function startWorker(): Promise<void> {
  await import("@/core/main");
}

/**
 * Simulates the browser stopping and later restarting the service worker:
 * listeners, timers and every module's in-memory state are lost, while storage,
 * alarms, tabs and registered content scripts survive.
 */
export async function restartWorker(): Promise<void> {
  clearListeners();
  clearWorkerTimers();
  vi.resetModules();
  await startWorker();
}
