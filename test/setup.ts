import "fake-indexeddb/auto";

import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, vi } from "vitest";

import { resetBrowser } from "./fakes/browser";
import { fakeFetch, resetNetwork } from "./fakes/network";
import { clearWorkerTimers, trackIntervals } from "./fakes/timers";

// The background runs in a service worker, where `self` is the global scope.
// JsStore checks for ServiceWorkerGlobalScope to run queries in-thread.
const scope = globalThis as {
  self?: unknown;
  ServiceWorkerGlobalScope?: unknown;
};
scope.self ??= globalThis;
scope.ServiceWorkerGlobalScope ??= class ServiceWorkerGlobalScope {};

// A core loaded by an earlier test keeps its intervals after the modules are
// reset, so each test ends them and starts clean.
trackIntervals();

beforeEach(() => {
  resetBrowser();
  resetNetwork();
  // A fresh database per test; module singletons are reloaded below.
  globalThis.indexedDB = new IDBFactory();
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
  if (!process.env.TEST_LOGS) {
    for (const level of ["debug", "info", "warn", "error", "log"] as const) {
      vi.spyOn(console, level).mockImplementation(() => {});
    }
  }
});

afterEach(() => {
  clearWorkerTimers();
  vi.useRealTimers();
});
