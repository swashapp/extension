/* eslint-disable @typescript-eslint/no-explicit-any */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { vi } from "vitest";

import {
  contentSender,
  deliverMessage,
  extensionSender,
  fireDueAlarms,
  runtime,
} from "../fakes/browser";
import { json, route } from "../fakes/network";
import { startWorker } from "../fakes/worker";

/** Starts the worker and runs the first-install flow. */
export async function install(): Promise<void> {
  await startWorker();
  await runtime.onInstalled.dispatch({ reason: "install" });
}

/** Calls a background helper the way the dashboard, popup and new tab do. */
export function call(obj: string, func: string, ...params: any[]) {
  return deliverMessage({ obj, func, params }, extensionSender());
}

/** Calls a background helper the way a content script on `url` does. */
export function callFromPage(
  url: string,
  obj: string,
  func: string,
  ...params: any[]
) {
  return deliverMessage({ obj, func, params }, contentSender(url));
}

/** Finishes onboarding: until then the core refuses every setting change. */
export async function finishOnboarding(): Promise<void> {
  await call("coordinator", "set", "stage", "ready");
  await settle();
}

/** Finishes onboarding and turns Swash on, as the dashboard switch does. */
export async function activate(): Promise<void> {
  await finishOnboarding();
  await call("coordinator", "set", "isActive", true);
  await settle();
}

export async function deactivate(): Promise<void> {
  await call("coordinator", "set", "isActive", false);
  await settle();
}

/** Lets fire-and-forget work started by listeners finish. */
export async function settle(rounds = 20): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    // setImmediate, so tests that fake setTimeout can still settle.
    await new Promise((r) => setImmediate(r));
  }
}

/**
 * Lets `ms` pass and gives the core every chance to flush its queue: the old
 * core uses a 1-second interval, an MV3 core uses alarms. Use with
 * `vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] })`.
 */
export async function passTime(ms: number): Promise<void> {
  // Step one second at a time so each tick's IndexedDB work finishes, as it
  // does in a browser, before the next tick starts.
  for (let left = ms; left > 0; left -= 1000) {
    await vi.advanceTimersByTimeAsync(Math.min(left, 1000));
    await fireDueAlarms();
    await settle();
  }
}

/** A published stream message, as the Swash stream endpoint received it. */
export type Published = { category: string; body: any };

/**
 * Serves the Swash API calls collection needs and records every message
 * published to a stream. `publishStatus` sets the stream endpoint's reply.
 */
export function fakeSwashApi(publishStatus: () => number = () => 200) {
  const published: Published[] = [];
  const ok = (data: unknown) => json({ status: "success", data });
  route("/sync/v1/public/timestamp", () => ok({ timestamp: Date.now() }));
  route("/user/v3/auth/info/additional", () => ok({}));
  route(/\/extension\/v1\/auth\/publish\/(\w+)$/, (url, init) => {
    const status = publishStatus();
    if (status === 200) {
      published.push({
        category: url.split("/").pop()!,
        body: JSON.parse(String(init.body)),
      });
    }
    return new Response(null, { status });
  });
  return { published };
}

const root = resolve(__dirname, "../..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** Every `helper("obj").func` call the extension pages make, read from src/ui. */
export function uiHelperCalls(): [string, string][] {
  const calls = new Set<string>();
  const pattern = /helper\(\s*"([a-z]+)"\s*\)\s*\)?\s*\.\s*([A-Za-z]+)/g;
  const alias = /const (\w+) = helper\(\s*"([a-z]+)"\s*\)/g;
  for (const file of sourceFiles(join(root, "src/ui"))) {
    const text = readFileSync(file, "utf8");
    for (const [, obj, func] of text.matchAll(pattern))
      calls.add(`${obj}.${func}`);
    for (const [, name, obj] of text.matchAll(alias)) {
      const use = new RegExp(`\\b${name}\\s*\\.\\s*([A-Za-z]+)\\(`, "g");
      for (const [, func] of text.matchAll(use)) calls.add(`${obj}.${func}`);
    }
  }
  return [...calls].sort().map((c) => c.split(".") as [string, string]);
}
