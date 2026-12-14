/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from "vitest";

import { putTab, scripting, webRequest } from "../fakes/browser";
import { restartWorker } from "../fakes/worker";

import {
  activate,
  call,
  deactivate,
  fakeSwashApi,
  install,
  passTime,
  settle,
} from "./helpers";

// Chrome stops an idle MV3 service worker and starts it again for the next
// event. These tests describe what must survive that. Tests marked
// `it.fails` break on the MV3-unaware core; the PR #188 commit that fixes
// each one turns it into plain `it`.

const SEARCH = "https://www.google.com/search?q=hello";

async function search() {
  putTab({ id: 7, url: SEARCH });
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

async function readyToCollect(delay: number) {
  const api = fakeSwashApi();
  await install();
  await activate();
  await call("preferences", "set", "delay", delay);
  return api;
}

afterEach(() => vi.useRealTimers());

describe("after the worker restarts", { timeout: 60_000 }, () => {
  it("collects a search that is the first event it gets", async () => {
    const { published } = await readyToCollect(0);
    await restartWorker();
    await search();

    expect(published).toHaveLength(1);
  });

  it.fails("still sends the delayed queue", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    const { published } = await readyToCollect(10_000);
    await search();
    await restartWorker();

    await passTime(10_000 + 60_000);
    expect(published).toHaveLength(1);
  });
});

describe("while Swash is off", () => {
  // Top-level listeners stay attached while off until the commit that
  // detaches them again.
  it.fails("keeps no webRequest listener", async () => {
    await install();
    await activate();
    expect(webRequest.onBeforeRequest.size).toBeGreaterThan(0);

    await deactivate();
    expect(webRequest.onBeforeRequest.size).toBe(0);
  });
});

describe("Swash website SDK script", () => {
  it.fails("runs only on swashapp.io", async () => {
    await install();
    await activate();

    const scripts = await scripting.getRegisteredContentScripts();
    const sdk = scripts.find((s: any) => s.id === "SdkHandler");
    expect(sdk.matches).toEqual([
      "https://swashapp.io/*",
      "https://*.swashapp.io/*",
    ]);
  });
});
