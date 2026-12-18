import { describe, expect, it } from "vitest";

import { INTERNAL_PATHS } from "@/paths";

import {
  notificationCalls,
  putTab,
  runtime,
  storage,
  tabs,
} from "../fakes/browser";
import { requests } from "../fakes/network";
import { restartWorker, startWorker } from "../fakes/worker";

import {
  activate,
  call,
  fakeSwashApi,
  finishOnboarding,
  install,
  settle,
} from "./helpers";

const ONBOARDING = runtime.getURL(INTERNAL_PATHS.onboarding);
const UPGRADE = runtime.getURL(INTERNAL_PATHS.upgrade);

async function openUrls() {
  return (await tabs.query()).map((tab) => tab.url);
}

/** A finished 3.x install, restarted so the next event reaches a new worker. */
async function installedAndReady() {
  fakeSwashApi();
  await install();
  await finishOnboarding();
  await restartWorker();
  await settle();
}

describe("first install", () => {
  it("opens the onboarding route once", async () => {
    await install();
    await settle();
    expect(await openUrls()).toEqual([ONBOARDING]);
  });

  it("focuses an onboarding tab that is already open instead of opening another", async () => {
    await startWorker();
    putTab({ id: 4, url: ONBOARDING, active: false });
    await runtime.onInstalled.dispatch({ reason: "install" });
    await settle();
    expect(await openUrls()).toEqual([ONBOARDING]);
    expect((await tabs.get(4)).active).toBe(true);
  });
});

describe("update from 3.x", () => {
  it.each(["3.0.0", "3.1.6"])(
    "keeps storage in place and asks no migration status when updating from %s",
    async (previousVersion) => {
      await installedAndReady();
      const before = Object.keys(await storage.local.get()).sort();
      const opened = (await openUrls()).length;

      await runtime.onInstalled.dispatch({ reason: "update", previousVersion });
      await settle();

      expect(Object.keys(await storage.local.get()).sort()).toEqual(before);
      expect(await storage.local.get("_backup")).toEqual({});
      expect(requests.some((r) => r.url.includes("/migration"))).toBe(false);
      expect(await call("coordinator", "get", "stage")).toBe("ready");
      expect(await openUrls()).toHaveLength(opened);
    },
  );

  it("opens neither onboarding nor the upgrade page", async () => {
    await installedAndReady();
    await tabs.remove((await tabs.query())[0].id);

    await runtime.onInstalled.dispatch({
      reason: "update",
      previousVersion: "3.1.6",
    });
    await settle();

    expect(await openUrls()).not.toContain(ONBOARDING);
    expect(await openUrls()).not.toContain(UPGRADE);
  });

  it("keeps Swash on and the wallet unchanged", async () => {
    fakeSwashApi();
    await install();
    await activate();
    const wallet = await call("wallet", "getAddress");
    await restartWorker();

    await runtime.onInstalled.dispatch({
      reason: "update",
      previousVersion: "3.1.6",
    });
    await settle();

    expect(await call("coordinator", "get", "isActive")).toBe(true);
    expect(await call("wallet", "getAddress")).toBe(wallet);
  });
});

describe("browser update", () => {
  it.each(["chrome_update", "browser_update", "shared_module_update"])(
    "keeps state, opens no page and shows no notification on %s",
    async (reason) => {
      await installedAndReady();
      const opened = (await openUrls()).length;
      notificationCalls.length = 0;

      await runtime.onInstalled.dispatch({ reason });
      await settle();

      expect(await call("coordinator", "get", "stage")).toBe("ready");
      expect(await openUrls()).toHaveLength(opened);
      expect(notificationCalls).toHaveLength(0);
    },
  );
});

describe("browser start", () => {
  it("does not reopen onboarding for a member still onboarding", async () => {
    await install();
    await settle();
    await tabs.remove((await tabs.query())[0].id);
    await restartWorker();

    await runtime.onStartup.dispatch();
    await settle();

    expect(await call("coordinator", "get", "stage")).toBe("onboarding");
    expect(await openUrls()).toEqual([]);
  });
});

describe("pages the worker opens", () => {
  it("replaces the browser new tab with the new-tab route", async () => {
    await install();
    await activate();
    await call("preferences", "setAdsStatus", {
      fullscreen: true,
      notification: false,
      integrated: false,
    });

    putTab({ id: 9, url: "chrome://newtab/" });
    await tabs.onCreated.dispatch({ id: 9, url: "chrome://newtab/" });
    await settle();

    expect((await tabs.get(9)).url).toBe(runtime.getURL(INTERNAL_PATHS.newTab));
  });
});
