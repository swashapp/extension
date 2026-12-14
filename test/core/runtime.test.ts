import { describe, expect, it, vi } from "vitest";

import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";

import { scripting } from "../fakes/browser";
import { restartWorker } from "../fakes/worker";

import { activate, call, install } from "./helpers";

describe("storage keys", () => {
  // Earlier versions derived these from class names, which a minifier may
  // rename. Changing one loses every installed user's data.
  it("keep the names installed users already have", () => {
    expect(LOCAL_STORAGE_KEYS).toEqual({
      COORDINATOR: "appcoordinator",
      CONFIGURATION: "configuration",
      CACHE: "cache",
      WALLET: "wallet",
      PRIVACY: "privacy",
      PREFERENCES: "preference",
    });
  });
});

describe("content scripts", () => {
  it("are not registered again when the worker restarts", async () => {
    await install();
    await activate();
    const before = await scripting.getRegisteredContentScripts();
    await restartWorker();
    const register = vi.spyOn(scripting, "registerContentScripts");

    await call("coordinator", "get", "isActive");
    expect(register).not.toHaveBeenCalled();
    expect(await scripting.getRegisteredContentScripts()).toEqual(before);
  });
});
