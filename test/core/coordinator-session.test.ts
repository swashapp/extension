/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import {
  getSessionValue,
  setSessionValue,
  updateSessionValue,
} from "@/core/storage/session-store";

import { EXTENSION_ORIGIN, storage, tabs } from "../fakes/browser";
import { restartWorker } from "../fakes/worker";

import { call, finishOnboarding, install, settle } from "./helpers";

async function openedUrls(): Promise<string[]> {
  return (await tabs.query()).map((tab: any) => tab.url);
}

describe("app coordinator", () => {
  it("opens the upgrade page when the stage moves to migrating", async () => {
    await install();
    await settle();

    await call("coordinator", "set", "stage", "migrating");
    await settle();

    expect(await openedUrls()).toContain(
      `${EXTENSION_ORIGIN}ui/dashboard.html#/upgrade-to-v3`,
    );
  });

  it("opens no page when the stage moves to ready", async () => {
    await install();
    await settle();
    const before = await openedUrls();

    await finishOnboarding();

    expect(await openedUrls()).toEqual(before);
  });

  it("keeps the stored state when a change is refused before onboarding ends", async () => {
    await install();

    await expect(call("coordinator", "set", "isActive", true)).rejects.toThrow(
      /not ready/i,
    );

    const stored = (await storage.local.get("appcoordinator")).appcoordinator;
    expect(stored).toMatchObject({ stage: "onboarding", isActive: false });
  });

  it("keeps both changes when two settings change at once", async () => {
    await install();
    await finishOnboarding();

    await Promise.all([
      call("coordinator", "set", "isActive", true),
      call("coordinator", "set", "isOutOfDate", true),
    ]);

    expect(await call("coordinator", "get", "isActive")).toBe(true);
    expect(await call("coordinator", "get", "isOutOfDate")).toBe(true);
    await restartWorker();
    const stored = (await storage.local.get("appcoordinator")).appcoordinator;
    expect(stored).toMatchObject({ isActive: true, isOutOfDate: true });
  });

  it("ignores an empty value instead of clearing the setting", async () => {
    await install();
    await finishOnboarding();
    await call("coordinator", "set", "isActive", true);

    await call("coordinator", "set", "isActive", null);

    expect(await call("coordinator", "get", "isActive")).toBe(true);
  });

  it("loads the stored state after a worker restart", async () => {
    await install();
    await finishOnboarding();
    await call("coordinator", "set", "isActive", true);

    await restartWorker();

    expect(await call("coordinator", "get", "stage")).toBe("ready");
    expect(await call("coordinator", "get", "isActive")).toBe(true);
    expect(await call("coordinator", "isReady")).toBe(true);
  });
});

describe("session values", () => {
  it("return the fallback for a key never written", async () => {
    expect(await getSessionValue("swash_missing", { empty: true })).toEqual({
      empty: true,
    });
  });

  it.each([0, false, "", null])(
    "return a stored %j instead of the fallback",
    async (value) => {
      await setSessionValue("swash_falsy", value);
      expect(await getSessionValue("swash_falsy", "fallback")).toBe(value);
    },
  );

  it("keep keys apart", async () => {
    await updateSessionValue("swash_a", 0, (n) => n + 1);
    await updateSessionValue("swash_b", 10, (n) => n + 1);

    expect(await getSessionValue("swash_a", 0)).toBe(1);
    expect(await getSessionValue("swash_b", 0)).toBe(11);
  });

  it("start each update from the latest value", async () => {
    await Promise.all(
      Array.from({ length: 10 }, () =>
        updateSessionValue("swash_count", 0, (n) => n + 1),
      ),
    );
    expect(await getSessionValue("swash_count", 0)).toBe(10);
  });

  it("survive a worker restart", async () => {
    await setSessionValue("swash_kept", { tab: 3 });
    await restartWorker();
    const store = await import("@/core/storage/session-store");
    expect(await store.getSessionValue("swash_kept", {})).toEqual({ tab: 3 });
  });

  describe("without session storage", () => {
    async function withoutSession(run: () => Promise<void>) {
      const area = storage.session;
      (storage as any).session = undefined;
      try {
        await run();
      } finally {
        (storage as any).session = area;
      }
    }

    it("keep values in memory", async () => {
      await withoutSession(async () => {
        expect(await getSessionValue("swash_memory", 5)).toBe(5);
        await setSessionValue("swash_memory", 0);
        expect(await getSessionValue("swash_memory", 5)).toBe(0);
        await Promise.all(
          Array.from({ length: 5 }, () =>
            updateSessionValue("swash_memory", 0, (n) => n + 1),
          ),
        );
        expect(await getSessionValue("swash_memory", 0)).toBe(5);
      });
    });
  });
});
