import { afterEach, describe, expect, it, vi } from "vitest";

import { InitialConfiguration } from "@/core/data/initial-configuration";

import { putTab, runtime, storage, webRequest } from "../fakes/browser";
import { json, requests, route } from "../fakes/network";
import { restartWorker } from "../fakes/worker";

import {
  activate,
  call,
  fakeSwashApi,
  finishOnboarding,
  install,
  passTime,
  settle,
} from "./helpers";

const SEARCH = "https://www.google.com/search?q=hello";

async function search() {
  putTab({ id: 7, url: SEARCH });
  // Not awaited: a refused publish sleeps on the faked setTimeout.
  void webRequest.onBeforeRequest.dispatch({
    url: SEARCH,
    method: "GET",
    type: "main_frame",
    tabId: 7,
    requestId: "1",
    timeStamp: Date.now(),
  });
  await settle(50);
}

const calls = (path: string) =>
  requests.filter((r) => r.url.includes(path)).length;

afterEach(() => vi.useRealTimers());

describe("configuration refresh", { timeout: 60_000 }, () => {
  it("asks for a new configuration every five minutes", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    fakeSwashApi();
    route("/user/v3/public/app/config", () =>
      json({ status: "success", data: {} }),
    );
    await install();
    await finishOnboarding();
    const before = calls("/user/v3/public/app/config");

    await passTime(5 * 60_000 + 1_000);
    expect(calls("/user/v3/public/app/config")).toBeGreaterThan(before);
  });

  it("applies a configuration that arrived during onboarding later", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    fakeSwashApi();
    const config = structuredClone(InitialConfiguration);
    config.version = "9";
    route("/user/v3/public/app/config", () =>
      json({ status: "success", data: { config, version: "10" } }),
    );
    await install();
    // The core refuses config changes until onboarding ends.
    await passTime(5 * 60_000 + 1_000);
    await finishOnboarding();
    await passTime(5 * 60_000 + 1_000);

    const stored = await storage.local.get("configuration");
    expect(stored.configuration.version).toBe("9");
    expect(stored.configuration.update.last_revision).toBe("10");
  });
});

describe("browser startup", () => {
  it("drops volatile cached data such as the balance", async () => {
    fakeSwashApi();
    route("/payment/v1/auth/balance/balance", () =>
      json({
        status: "success",
        data: { swashAmount: "1.5", usdtAmount: "0.1" },
      }),
    );
    await install();
    await finishOnboarding();

    await call("payment", "getBalance");
    await call("payment", "getBalance");
    expect(calls("/balance/balance")).toBe(1);

    await restartWorker();
    await runtime.onStartup.dispatch();
    await settle();
    await call("payment", "getBalance");
    expect(calls("/balance/balance")).toBe(2);
  });
});

describe("stream outages", { timeout: 60_000 }, () => {
  // A message the stream refuses stays queued and goes out once the stream
  // recovers.
  function flakyStream() {
    let healthy = false;
    const api = fakeSwashApi(() => (healthy ? 200 : 503));
    return { ...api, recover: () => (healthy = true) };
  }

  it("keeps an immediate message the stream refused", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    const stream = flakyStream();
    await install();
    await activate();
    await call("preferences", "set", "delay", 0);
    await search();

    await passTime(60_000);
    stream.recover();
    await passTime(10 * 60_000);
    expect(stream.published).toHaveLength(1);
  });

  it("keeps a delayed message the stream refused", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    const stream = flakyStream();
    await install();
    await activate();
    await call("preferences", "set", "delay", 10_000);
    await search();

    await passTime(60_000);
    stream.recover();
    await passTime(10 * 60_000);
    expect(stream.published).toHaveLength(1);
  });
});
