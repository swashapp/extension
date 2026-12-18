import { describe, expect, it, vi } from "vitest";

import { notificationCalls, runtime, storage, tabs } from "../fakes/browser";
import { restartWorker, startWorker } from "../fakes/worker";

import { call, finishOnboarding, install, settle } from "./helpers";

describe("install", () => {
  it("creates storage under the key names existing users have", async () => {
    await install();
    expect(Object.keys(await storage.local.get()).sort()).toEqual([
      "appcoordinator",
      "cache",
      "configuration",
      "preference",
      "privacy",
      "wallet",
    ]);
  });

  it("starts onboarding, opens it and welcomes the user", async () => {
    await install();
    await settle();
    expect(await call("coordinator", "get", "stage")).toBe("onboarding");
    expect((await tabs.query()).map((t) => t.url)).toContainEqual(
      expect.stringContaining("onboarding"),
    );
    expect(notificationCalls).toHaveLength(1);
  });

  it("refuses setting changes until onboarding is finished", async () => {
    await install();
    await expect(call("coordinator", "set", "isActive", true)).rejects.toThrow(
      /not ready/i,
    );
    await finishOnboarding();
    await call("coordinator", "set", "isActive", true);
    expect(await call("coordinator", "get", "isActive")).toBe(true);
  });

  it("starts with Swash off", async () => {
    await install();
    expect(await call("coordinator", "get", "isActive")).toBe(false);
  });
});

describe("wallet", () => {
  it("keeps the same wallet across worker restarts and browser starts", async () => {
    await install();
    const address = await call("wallet", "getAddress");
    const stored = (await storage.local.get("wallet")).wallet;
    expect(address).toMatch(/^0x[0-9a-fA-F]{40}$/);

    await restartWorker();
    await runtime.onStartup.dispatch();
    expect(await call("wallet", "getAddress")).toBe(address);
    expect((await storage.local.get("wallet")).wallet).toEqual(stored);
  });

  it("never replaces a stored wallet with a new one", async () => {
    await install();
    const address = await call("wallet", "getAddress");
    await restartWorker();
    await runtime.onInstalled.dispatch({
      reason: "update",
      previousVersion: "3.1.6",
    });
    expect(await call("wallet", "getAddress")).toBe(address);
  });

  it("does not replace a wallet after onboarding is complete", async () => {
    await install();
    await finishOnboarding();
    const address = await call("wallet", "getAddress");
    await expect(
      call("wallet", "assign", { privateKey: `0x${"1".repeat(64)}` }),
    ).rejects.toThrow();
    expect((await call("wallet", "getAddress")) === address).toBe(true);
  });

  it("keeps the active wallet unchanged if saving its replacement fails", async () => {
    await install();
    const app = await (await import("@/core/runtime")).getHelpers();
    const originalAddress = app.wallet.getAddress();
    const originalKey = app.wallet.get();
    const set = storage.local.set.bind(storage.local);
    vi.spyOn(storage.local, "set").mockImplementation(async (items) => {
      if ("wallet" in items) throw new Error("storage failed");
      await set(items);
    });
    await expect(
      app.wallet.assign({ privateKey: `0x${"1".repeat(64)}` }),
    ).rejects.toThrow("storage failed");
    expect(
      app.wallet.get() === originalKey &&
        app.wallet.getAddress() === originalAddress,
    ).toBe(true);
  });
});

describe("update", () => {
  async function installWithDelay(delay: number) {
    await install();
    await finishOnboarding();
    await call("preferences", "set", "delay", delay);
    await restartWorker();
  }

  it("caps a send delay above one hour when updating from before 3.1.5", async () => {
    await installWithDelay(7200000);
    await runtime.onInstalled.dispatch({
      reason: "update",
      previousVersion: "3.1.4",
    });
    expect(await call("preferences", "get", "delay")).toBe(3600000);
  });

  it("keeps the send delay when updating from 3.1.5 or later", async () => {
    await installWithDelay(7200000);
    await runtime.onInstalled.dispatch({
      reason: "update",
      previousVersion: "3.1.5",
    });
    expect(await call("preferences", "get", "delay")).toBe(7200000);
  });

  it("keeps settings and stage across an update", async () => {
    await installWithDelay(60000);
    await runtime.onInstalled.dispatch({
      reason: "update",
      previousVersion: "3.1.6",
    });
    expect(await call("coordinator", "get", "stage")).toBe("ready");
    expect(await call("preferences", "get", "delay")).toBe(60000);
    expect(notificationCalls.length).toBeGreaterThan(0);
  });

  it("boots on a browser update without changing state", async () => {
    await installWithDelay(60000);
    await runtime.onInstalled.dispatch({ reason: "browser_update" });
    expect(await call("coordinator", "get", "stage")).toBe("ready");
  });
});

describe("worker restart", () => {
  it("answers the dashboard after the worker was stopped", async () => {
    await install();
    await finishOnboarding();
    await restartWorker();
    expect(await call("coordinator", "get", "stage")).toBe("ready");
  });

  it("loads with an empty profile on first message", async () => {
    await startWorker();
    expect(await call("coordinator", "get", "stage")).toBe("initial");
  });
});
