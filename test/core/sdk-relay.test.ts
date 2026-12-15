/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

// The SDK content script relays window messages from swashapp.io pages to the
// background. Any script on those pages can post them, so the relay must
// forward only the calls the Swash SDK needs.

const relayed = vi.hoisted(() => [] as unknown[]);
vi.mock("@/helper", () => ({
  sendMessage: async (message: unknown) => {
    relayed.push(message);
    return "ok";
  },
}));

const ORIGIN = "https://swashapp.io";
let onMessage: (event: any) => Promise<void>;
let page: any;

beforeEach(async () => {
  relayed.length = 0;
  page = {
    location: { origin: ORIGIN },
    addEventListener: (_type: string, listener: any) => (onMessage = listener),
    postMessage: vi.fn(),
  };
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", {
    createElement: () => ({ setAttribute() {} }),
    documentElement: { appendChild() {} },
  });
  await import("@/core/scripts/sdk.script");
});

const post = (data: unknown) =>
  onMessage({ source: page, origin: ORIGIN, data });

describe("SDK relay on swashapp.io", () => {
  it("forwards the calls the SDK needs", async () => {
    await post({ obj: "page", func: "sdk", params: ["getVersion"] });
    await post({ obj: "coordinator", func: "get", params: ["isActive"] });

    expect(relayed).toHaveLength(2);
  });

  it("refuses content-script calls from page scripts", async () => {
    await post({ obj: "data", func: "collect", params: [{}] });
    await post({ obj: "preferences", func: "pauseAd", params: [] });
    await post({ obj: "page", func: "ajax", params: ["record", 1] });

    expect(relayed).toHaveLength(0);
    expect(page.postMessage).toHaveBeenCalledTimes(3);
    expect(page.postMessage.mock.calls[0][0].response).toHaveProperty("error");
  });

  it("ignores messages from a different window or untrusted origin", async () => {
    const data = { obj: "page", func: "sdk", params: ["getVersion"] };
    await onMessage({ source: {}, origin: ORIGIN, data });
    await onMessage({
      source: page,
      origin: "https://swashapp.io.evil.test",
      data,
    });
    expect(relayed).toHaveLength(0);
    expect(page.postMessage).not.toHaveBeenCalled();
  });

  it("ignores malformed and self-generated messages", async () => {
    await post({ obj: "page", func: "sdk", params: "getVersion" });
    await post({
      obj: "page",
      func: "sdk",
      params: ["getVersion"],
      __fromCS: true,
    });
    await post(null);
    expect(relayed).toHaveLength(0);
    expect(page.postMessage).not.toHaveBeenCalled();
  });
});
