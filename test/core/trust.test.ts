import { describe, expect, it } from "vitest";

import { deliverMessage } from "../fakes/browser";

import { activate, call, callFromPage, install } from "./helpers";

// The background dispatcher is a trust boundary: any web page's content
// script can message it, so it answers only the calls each sender needs.

const PAGE = "https://example.com/article";

describe("content scripts on ordinary sites", () => {
  it("cannot read the wallet private key", async () => {
    await install();
    await activate();

    await expect(callFromPage(PAGE, "wallet", "get")).rejects.toThrow();
  });

  it("cannot replace the wallet", async () => {
    await install();

    await expect(
      callFromPage(PAGE, "restore", "withPrivateKey", "0x" + "11".repeat(32)),
    ).rejects.toThrow();
  });

  it("cannot change privacy filters", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(PAGE, "privacy", "removeFilter", "https://bank.test/"),
    ).rejects.toThrow();
  });

  it("cannot turn Swash off", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(PAGE, "coordinator", "set", "isActive", false),
    ).rejects.toThrow();
    expect(await call("coordinator", "get", "isActive")).toBe(true);
  });

  it("cannot use the Swash website SDK bridge", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(PAGE, "page", "sdk", "openProfilePage"),
    ).rejects.toThrow();
  });
});

describe("other senders", () => {
  it("rejects messages from another extension", async () => {
    await install();
    await activate();

    const sender = {
      id: "another-extension",
      url: "chrome-extension://another-extension/page.html",
    };
    await expect(
      deliverMessage(
        { obj: "privacy", func: "getFilters", params: [] },
        sender,
      ),
    ).rejects.toThrow();
  });

  it("rejects a call to an unknown helper", async () => {
    await install();

    await expect(call("nothing", "here")).rejects.toThrow();
  });
});
