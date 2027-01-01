/* eslint-disable @typescript-eslint/no-explicit-any */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { vi } from "vitest";

import {
  contentSender,
  deliverMessage,
  extensionSender,
  fireDueAlarms,
  putTab,
  runtime,
  webRequest,
} from "../fakes/browser";
import { databaseName } from "../fakes/database";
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
 * `vi.useFakeTimers({ toFake: ["Date", "setTimeout", "setInterval", "clearInterval"] })`.
 * Fake `setTimeout` too: JsStore closes an idle database on a real 100 ms
 * timer, and a close in the middle of a run delays its queries past the
 * time the test allows.
 */
export async function passTime(ms: number): Promise<void> {
  // Step one second at a time so each tick's IndexedDB work finishes, as it
  // does in a browser, before the next tick starts.
  for (let left = ms; left > 0; left -= 1000) {
    await vi.advanceTimersByTimeAsync(Math.min(left, 1000));
    // Chrome does not wait for alarm listeners. Awaiting one here would
    // deadlock on a retry that sleeps on the faked setTimeout.
    void fireDueAlarms();
    await settle();
  }
  await settle(50);
}

/** A published stream message, as the Swash stream endpoint received it. */
export type Published = { category: string; body: any };

/**
 * Serves the Swash API calls collection needs and records every message
 * published to a stream. `publishStatus` sets the stream endpoint's reply
 * for each message; `attempts` records every publish call it answered.
 */
export function fakeSwashApi(publishStatus: (body: any) => number = () => 200) {
  const published: Published[] = [];
  const attempts: Published[] = [];
  const ok = (data: unknown) => json({ status: "success", data });
  route("/sync/v1/public/timestamp", () => ok({ timestamp: Date.now() }));
  route("/user/v3/auth/info/additional", () => ok({}));
  route(/\/extension\/v1\/auth\/publish\/(\w+)$/, (url, init) => {
    const sent = {
      category: url.split("/").pop()!,
      body: JSON.parse(String(init.body)),
    };
    attempts.push(sent);
    const status = publishStatus(sent.body);
    if (status === 200) published.push(sent);
    return new Response(null, { status });
  });
  return { published, attempts };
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

/**
 * Fires the request Chrome reports for a Google search for `query` in its
 * own tab. Not awaited: a refused publish may sleep on a faked setTimeout.
 */
export async function googleSearch(query: string, tabId = 7): Promise<void> {
  const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  putTab({ id: tabId, url });
  void webRequest.onBeforeRequest.dispatch({
    url,
    method: "GET",
    type: "main_frame",
    tabId,
    requestId: `${tabId}`,
    timeStamp: Date.now(),
  });
  await settle(50);
}

/**
 * Rows waiting in the delayed queue, read straight from IndexedDB so the
 * check does not depend on the core's own message path.
 */
export function queuedRows(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(databaseName("SwashCollectedDataDB"));
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const read = db.transaction("messages").objectStore("messages").getAll();
      read.onerror = () => reject(read.error);
      read.onsuccess = () => {
        db.close();
        resolve(read.result);
      };
    };
  });
}
