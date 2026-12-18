import { describe, expect, it } from "vitest";

import { isSwashOrigin } from "@/core/events/messages";

import { deliverMessage, extensionSender } from "../fakes/browser";

import { activate, call, callFromPage, install } from "./helpers";

// Edge cases of the background message dispatcher, a trust boundary.

const SWASH = "https://www.swashapp.io/earn";

describe("malformed messages", () => {
  it("rejects a message that is not a helper call", async () => {
    await install();

    await expect(deliverMessage("hello", extensionSender())).rejects.toThrow();
    await expect(
      deliverMessage({ obj: "wallet" }, extensionSender()),
    ).rejects.toThrow();
  });

  it("rejects object prototype names as helpers", async () => {
    await install();

    for (const obj of ["__proto__", "constructor", "hasOwnProperty"]) {
      await expect(call(obj, "call"), obj).rejects.toThrow();
    }
  });

  it("rejects a helper's constructor as a method", async () => {
    await install();

    await expect(call("wallet", "constructor")).rejects.toThrow();
  });
});

describe("extension pages", () => {
  it("cannot call helper methods the dashboard never uses", async () => {
    await install();

    await expect(
      call("wallet", "signToken", { timestamp: 1 }),
    ).rejects.toThrow();
  });
});

describe("the Swash website", () => {
  it("can read the SDK version and whether Swash is on", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(SWASH, "page", "sdk", "getVersion"),
    ).resolves.toBeDefined();
    await expect(
      callFromPage(SWASH, "coordinator", "get", "isActive"),
    ).resolves.toBe(true);
  });

  it("cannot read other app state", async () => {
    await install();
    await activate();

    await expect(
      callFromPage(SWASH, "coordinator", "get", "stage"),
    ).rejects.toThrow();
  });

  it("is not matched by lookalike origins", async () => {
    await install();
    await activate();

    for (const url of [
      "https://swashapp.io.evil.test/",
      "http://swashapp.io/",
      "https://evilswashapp.io/",
    ]) {
      await expect(
        callFromPage(url, "page", "sdk", "getVersion"),
        url,
      ).rejects.toThrow();
    }
  });
});

describe("Swash origin check", () => {
  it.each([
    ["https://swashapp.io/", true],
    ["https://www.swashapp.io/earn", true],
    ["https://swashapp.io", true],
    ["http://swashapp.io/", false],
    ["https://swashapp.io.evil.test/", false],
    ["https://evilswashapp.io/", false],
    ["not a url", false],
    [undefined, false],
  ])("%s is %s", (url, expected) => {
    expect(isSwashOrigin(url)).toBe(expected);
  });
});
