import { describe, expect, it } from "vitest";

import { deliverMessage } from "../fakes/browser";

import { activate, call, callFromPage, install } from "./helpers";

// The background dispatcher is a trust boundary: any web page's content
// script can message it. Tests marked `it.fails` describe the rule the old
// dispatcher breaks; the allowlisted message router in PR #188 makes them
// pass, and that commit turns them into plain `it`.

const PAGE = "https://example.com/article";

describe("content scripts on ordinary sites", () => {
  it.fails("cannot read the wallet private key", async () => {
    await install();
    await activate();

    await expect(callFromPage(PAGE, "wallet", "get")).rejects.toThrow();
  });

  it.fails("cannot replace the wallet", async () => {
    await install();

    await expect(
      callFromPage(PAGE, "restore", "withPrivateKey", "0x" + "11".repeat(32)),
    ).rejects.toThrow();
  });

  it.fails("cannot change privacy filters", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(PAGE, "privacy", "removeFilter", "https://bank.test/"),
    ).rejects.toThrow();
  });

  it.fails("cannot turn Swash off", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(PAGE, "coordinator", "set", "isActive", false),
    ).rejects.toThrow();
    expect(await call("coordinator", "get", "isActive")).toBe(true);
  });

  it.fails("cannot use the Swash website SDK bridge", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(PAGE, "page", "sdk", "openProfilePage"),
    ).rejects.toThrow();
  });
});

describe("other senders", () => {
  it.fails("rejects messages from another extension", async () => {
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

  it.fails("rejects a call to an unknown helper", async () => {
    await install();

    await expect(call("nothing", "here")).rejects.toThrow();
  });
});
