import { describe, expect, it, vi } from "vitest";

import { CloudServices } from "@/enums/cloud.enum";

import { putTab, tabs } from "../fakes/browser";
import { restartWorker } from "../fakes/worker";

import { install, settle } from "./helpers";

// Cloud backup opens a sign-in tab and waits for the provider to redirect it
// to a URL that carries the access token.
const REDIRECT = "https://swashapp.io/oauth#access_token=tok-1";
const ENTRY = {
  name: CloudServices.GOOGLE_DRIVE,
  ttl: 60_000,
  redirect: "https://swashapp.io/oauth",
};

async function oauth() {
  await install();
  // Import after the worker starts so the test shares its module state.
  return import("@/core/events/oauth");
}

describe("cloud sign-in tab", () => {
  it("gets the token when the tab finishes loading at once", async () => {
    const { waitForOAuthToken } = await oauth();
    putTab({ id: 41, url: REDIRECT });

    const token = waitForOAuthToken(41, ENTRY);
    // The provider redirects before the pending tab reaches session storage.
    await tabs.onUpdated.dispatch(41, { status: "complete" }, { id: 41 });

    await expect(token).resolves.toBe("tok-1");
  });

  it("rejects when the user closes the sign-in tab", async () => {
    const { waitForOAuthToken, handleOAuthTabRemoved } = await oauth();
    putTab({ id: 41, url: "https://example.test/" });
    const token = waitForOAuthToken(41, ENTRY);
    const rejection = expect(token).rejects.toThrow();
    await settle();
    await handleOAuthTabRemoved(41);
    await rejection;
  });

  it("rejects when sign-in times out", async () => {
    const { waitForOAuthToken } = await oauth();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const token = waitForOAuthToken(41, ENTRY, 1000);
    const rejection = expect(token).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(1000);
    await rejection;
  });

  it("does not accept a token from an unrelated redirect origin", async () => {
    const { waitForOAuthToken, handleOAuthTabUpdated, handleOAuthTabRemoved } =
      await oauth();
    const app = await (await import("@/core/runtime")).getHelpers();
    putTab({ id: 41, url: "https://example.test/#access_token=synthetic" });
    const token = waitForOAuthToken(41, ENTRY);
    void token.catch(() => undefined);
    await settle();
    await handleOAuthTabUpdated(41, { status: "complete" });
    const accepted = Boolean(app.cache.getSession(ENTRY.name));
    await handleOAuthTabRemoved(41);
    expect(accepted).toBe(false);
  });

  it("does not accept a token from another path on the redirect origin", async () => {
    const { waitForOAuthToken, handleOAuthTabUpdated, handleOAuthTabRemoved } =
      await oauth();
    const app = await (await import("@/core/runtime")).getHelpers();
    putTab({ id: 41, url: "https://swashapp.io/other#access_token=synthetic" });
    const token = waitForOAuthToken(41, ENTRY);
    void token.catch(() => undefined);
    await settle();
    await handleOAuthTabUpdated(41, { status: "complete" });
    const accepted = Boolean(app.cache.getSession(ENTRY.name));
    await handleOAuthTabRemoved(41);
    expect(accepted).toBe(false);
  });

  it("stores the token if the worker restarts while sign-in is pending", async () => {
    const { waitForOAuthToken } = await oauth();
    putTab({ id: 41, url: REDIRECT });
    void waitForOAuthToken(41, ENTRY).catch(() => undefined);
    await settle();
    await restartWorker();
    await tabs.onUpdated.dispatch(41, { status: "complete" }, { id: 41 });
    const app = await (await import("@/core/runtime")).getHelpers();
    expect(app.cache.getSession(ENTRY.name)).toBe("tok-1");
  });
});
