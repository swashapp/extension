import { describe, expect, it, vi } from "vitest";

import {
  alarms,
  contentSender,
  deliverMessage,
  fireDueAlarms,
  putTab,
  runtime,
  storage,
  tabs,
  urlMatchesPattern,
  webRequest,
} from "./browser";
import { fakeFetch, json, requests, route } from "./network";
import { restartWorker } from "./worker";

describe("fake browser", () => {
  it("copies stored values and reports changes", async () => {
    const changes = vi.fn();
    storage.onChanged.addListener(changes);
    const value = { nested: { n: 1 } };
    await storage.local.set({ key: value });
    value.nested.n = 2;
    expect(await storage.local.get("key")).toEqual({
      key: { nested: { n: 1 } },
    });
    expect(changes).toHaveBeenCalledWith(
      { key: { oldValue: undefined, newValue: { nested: { n: 1 } } } },
      "local",
    );
  });

  it("delivers webRequest events only through a matching filter", async () => {
    const google = vi.fn();
    const frames = vi.fn();
    webRequest.onBeforeRequest.addListener(google, {
      urls: ["*://*.google.com/*"],
    });
    webRequest.onBeforeRequest.addListener(frames, {
      urls: ["<all_urls>"],
      types: ["main_frame"],
    });
    await webRequest.onBeforeRequest.dispatch({
      url: "https://www.google.com/search?q=a",
      type: "xmlhttprequest",
    });
    await webRequest.onBeforeRequest.dispatch({
      url: "https://example.com/",
      type: "main_frame",
    });
    expect(google).toHaveBeenCalledTimes(1);
    expect(frames).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["https://google.com/", "*://*.google.com/*", true],
    ["https://evil-google.com/", "*://*.google.com/*", false],
    ["https://search.aol.com/aol/x?q=1", "*://search.aol.com/aol/*", true],
    ["https://search.aol.com/other", "*://search.aol.com/aol/*", false],
    ["ftp://a.com/f", "*://*/*", false],
    ["ftp://a.com/f", "<all_urls>", true],
  ])("matches %s against %s: %s", (url, pattern, expected) => {
    expect(urlMatchesPattern(url, pattern)).toBe(expected);
  });

  it("fires due alarms and reschedules periodic ones", async () => {
    vi.useFakeTimers({ now: 0 });
    const fired = vi.fn();
    alarms.onAlarm.addListener(fired);
    await alarms.create("once", { when: 1000 });
    await alarms.create("every", { periodInMinutes: 1 });
    expect(await fireDueAlarms(1000)).toEqual(["once"]);
    expect(await fireDueAlarms(60000)).toEqual(["every"]);
    expect(await alarms.get("once")).toBeUndefined();
    expect((await alarms.get("every"))?.scheduledTime).toBe(120000);
  });

  it("returns the first reply to a message", async () => {
    runtime.onMessage.addListener(() => undefined);
    runtime.onMessage.addListener(
      async (message: { n: number }) => message.n + 1,
    );
    expect(
      await deliverMessage({ n: 1 }, contentSender("https://a.com/")),
    ).toBe(2);
  });

  it("keeps storage but drops listeners when the worker restarts", async () => {
    await storage.local.set({ kept: true });
    const listener = vi.fn();
    webRequest.onCompleted.addListener(listener);
    await restartWorker();
    expect(webRequest.onCompleted.hasListener(listener)).toBe(false);
    expect(await storage.local.get("kept")).toEqual({ kept: true });
  });

  it("keeps one active tab per window", async () => {
    const first = await tabs.create({ url: "https://a.test/" });
    putTab({ id: 50, url: "https://b.test/" });

    expect((await tabs.get(first.id)).active).toBe(false);
    expect((await tabs.query({ active: true })).map((t) => t.id)).toEqual([50]);
  });
});

describe("fake network", () => {
  it("refuses calls without a route", async () => {
    await expect(fakeFetch("https://api.swashapp.io/x")).rejects.toThrow(
      "Unexpected network call in test",
    );
  });

  it("replies through a route and records the request", async () => {
    route("/status", () => json({ ok: true }));
    const response = await fetch("https://example.test/status", {
      method: "POST",
      body: JSON.stringify({ a: 1 }),
    });
    expect(await response.json()).toEqual({ ok: true });
    expect(requests).toEqual([
      { url: "https://example.test/status", method: "POST", body: { a: 1 } },
    ]);
  });
});
