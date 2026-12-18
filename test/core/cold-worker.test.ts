import { afterEach, describe, expect, it, vi } from "vitest";

import {
  iconCalls,
  putTab,
  runtime,
  storage,
  tabs,
  webRequest,
} from "../fakes/browser";
import { json, requests, route } from "../fakes/network";
import { restartWorker } from "../fakes/worker";

import {
  activate,
  call,
  deactivate,
  fakeSwashApi,
  finishOnboarding,
  googleSearch,
  install,
  passTime,
  queuedRows,
  settle,
} from "./helpers";

// Chrome restarts a stopped service worker for the next event, and that event
// may be the first thing the new worker sees.

const NEW_TAB = "chrome-extension://swash-test-extension/ui/new-tab.html";
const FULLSCREEN = { fullscreen: true, notification: false, integrated: false };

afterEach(() => vi.useRealTimers());

describe("startup", () => {
  it("answers calls that arrive together on a cold worker", async () => {
    await install();
    const address = await call("wallet", "getAddress");
    await restartWorker();

    const replies = await Promise.all(
      Array.from({ length: 5 }, () => call("wallet", "getAddress")),
    );
    expect(replies).toEqual(Array(5).fill(address));
  });

  it("recovers when a start fails", async () => {
    await install();
    const address = await call("wallet", "getAddress");
    await restartWorker();

    vi.spyOn(storage.local, "get").mockRejectedValueOnce(new Error("busy"));
    await call("wallet", "getAddress").catch(() => undefined);
    expect(await call("wallet", "getAddress")).toBe(address);
  });

  it("sends a delayed row once after a failed start", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    const api = fakeSwashApi();
    await install();
    await activate();
    await call("preferences", "set", "delay", 10_000);
    await googleSearch("once");
    await restartWorker();

    // The start fails after the services have subscribed to the coordinator.
    vi.spyOn(runtime, "getPlatformInfo").mockRejectedValueOnce(new Error("x"));
    await call("wallet", "getAddress").catch(() => undefined);
    await call("wallet", "getAddress");

    await deactivate();
    vi.setSystemTime(Date.now() + 20_000);
    await activate();
    await passTime(1000);

    expect(api.published.map((p) => p.body.data.query)).toEqual(["once"]);
    expect(await queuedRows()).toHaveLength(0);
  });
});

describe("first event after a restart", () => {
  it("redirects a new tab", async () => {
    await install();
    await activate();
    await call("preferences", "setAdsStatus", FULLSCREEN);
    await restartWorker();

    putTab({ id: 9, url: "chrome://newtab/" });
    await tabs.onCreated.dispatch({ id: 9, url: "chrome://newtab/" });
    await settle();
    expect((await tabs.get(9)).url).toBe(NEW_TAB);
  });

  it("updates the toolbar icon", async () => {
    await install();
    await activate();
    await restartWorker();
    const before = iconCalls.length;

    const url = "https://example.com/";
    putTab({ id: 3, url, active: true });
    await tabs.onUpdated.dispatch(3, { url }, { id: 3, url, active: true });
    await settle();
    expect(iconCalls.length).toBeGreaterThan(before);
    expect(iconCalls.at(-1).path["16"]).toMatch(/\/active-16\.png$/);
  });

  it("keeps the browser new tab while Swash is off", async () => {
    await install();
    await activate();
    await call("preferences", "setAdsStatus", FULLSCREEN);
    await deactivate();
    await restartWorker();

    putTab({ id: 9, url: "chrome://newtab/" });
    await tabs.onCreated.dispatch({ id: 9, url: "chrome://newtab/" });
    await settle();
    expect((await tabs.get(9)).url).toBe("chrome://newtab/");
  });
});

describe("Swash turned off and on", () => {
  it("collects again after it is turned back on", async () => {
    const { published } = fakeSwashApi();
    await install();
    await activate();
    await call("preferences", "set", "delay", 0);
    await deactivate();
    await activate();
    await googleSearch("again");

    expect(published.map((p) => p.body.data.query)).toEqual(["again"]);
  });

  it("keeps no webRequest listener after a restart while off", async () => {
    await install();
    await activate();
    await deactivate();
    await restartWorker();
    await settle();

    expect(webRequest.onBeforeRequest.size).toBe(0);
  });
});

describe("webRequest listeners", () => {
  it("follow the on state stored by another extension page", async () => {
    await install();
    await activate();
    await deactivate();
    await restartWorker();
    await settle();

    const { appcoordinator } = await storage.local.get("appcoordinator");
    await storage.local.set({
      appcoordinator: { ...appcoordinator, isActive: true },
    });
    await settle();
    expect(webRequest.onBeforeRequest.size).toBeGreaterThan(0);
  });
});

describe("timers after a restart", { timeout: 60_000 }, () => {
  it("still refreshes the configuration", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    fakeSwashApi();
    route("/user/v3/public/app/config", () =>
      json({ status: "success", data: {} }),
    );
    await install();
    await finishOnboarding();
    await restartWorker();
    const before = requests.filter((r) => r.url.includes("/app/config")).length;

    await passTime(5 * 60_000 + 60_000);
    expect(
      requests.filter((r) => r.url.includes("/app/config")).length,
    ).toBeGreaterThan(before);
  });
});
