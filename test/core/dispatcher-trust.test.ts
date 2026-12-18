/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, MockInstance, vi } from "vitest";

import { ModuleHandler } from "@/enums/handler.enum";

import {
  contentSender,
  deliverMessage,
  EXTENSION_ID,
  EXTENSION_ORIGIN,
  extensionSender,
} from "../fakes/browser";

import { activate, install } from "./helpers";

// Every helper method the background dispatcher answers, checked against
// every kind of sender. Any content script can message the dispatcher, so
// only extension pages may reach wallet, backup, restore, account, payment,
// privacy and settings helpers.

const source = readFileSync(
  resolve(__dirname, "../../src/core/events/messages.ts"),
  "utf8",
);

/** Reads `obj: new Set([...])` entries from a named allowlist in messages.ts. */
function allowlist(name: string): string[] {
  const start = source.indexOf(`const ${name}: Allowlist = {`);
  const block = source.slice(start, source.indexOf("\n};", start));
  const entries: string[] = [];
  for (const [, obj, list] of block.matchAll(/(\w+): new Set\(\[([^\]]*)\]/g))
    for (const [, func] of list.matchAll(/"(\w+)"/g))
      entries.push(`${obj}.${func}`);
  return entries.sort();
}

const EXTENSION_CALLS = allowlist("EXTENSION_ALLOWLIST");
const REPLY = "reached-the-handler";

/** Replaces every allowlisted method on the live helpers with a spy. */
async function stubAll(entries: string[]) {
  const { getHelpers } = await import("@/core/runtime");
  const helpers = (await getHelpers()) as unknown as Record<string, any>;
  const spies = new Map<string, MockInstance>();
  for (const entry of entries) {
    const [obj, func] = entry.split(".");
    spies.set(entry, vi.spyOn(helpers[obj], func).mockResolvedValue(REPLY));
  }
  return spies;
}

/** The allowlisted calls a sender reaches; refused ones never run a handler. */
async function reachedBy(sender: any): Promise<string[]> {
  await install();
  const spies = await stubAll(EXTENSION_CALLS);
  const reached: string[] = [];
  for (const entry of EXTENSION_CALLS) {
    const [obj, func] = entry.split(".");
    const message = { obj, func, params: ["synthetic"] };
    try {
      expect(await deliverMessage(message, sender)).toBe(REPLY);
      reached.push(entry);
    } catch (error) {
      expect(String(error), entry).toMatch(/Unauthorized message/);
      expect(spies.get(entry), entry).not.toHaveBeenCalled();
    }
  }
  return reached;
}

const ORDINARY = "https://shop.example.test/item";
const SWASH = "https://www.swashapp.io/earn";

// Calls a content script on any site needs.
const CONTENT_CALLS = ["preferences.addAdsFilter", "preferences.pauseAd"];
// Calls the Swash website SDK makes without a parameter check.
const SDK_CALLS = [
  "earn.getEarnHistory",
  "earn.getOfferUrl",
  "earn.getOfferWallUrl",
  "earn.getOffers",
  "user.getAccountDetails",
  "user.getAdditionalInfo",
];

describe("extension allowlist", () => {
  it("is read from the dispatcher source", () => {
    expect(EXTENSION_CALLS.length).toBeGreaterThan(80);
    expect(EXTENSION_CALLS).toContain("wallet.get");
    expect(EXTENSION_CALLS).toContain("payment.withdrawByCrypto");
  });

  it("names only methods the helpers have", async () => {
    await install();
    const { getHelpers } = await import("@/core/runtime");
    const helpers = (await getHelpers()) as unknown as Record<string, any>;
    const missing = EXTENSION_CALLS.filter((entry) => {
      const [obj, func] = entry.split(".");
      return typeof helpers[obj]?.[func] !== "function";
    });
    expect(missing).toEqual([]);
  });
});

describe("helpers each sender reaches", () => {
  it("extension pages reach every allowlisted call", async () => {
    expect(await reachedBy(extensionSender())).toEqual(EXTENSION_CALLS);
  });

  it("extension pages in a tab reach every allowlisted call", async () => {
    const sender = {
      ...extensionSender("ui/new-tab.html"),
      tab: { id: 4, url: `${EXTENSION_ORIGIN}ui/new-tab.html` },
    };
    expect(await reachedBy(sender)).toEqual(EXTENSION_CALLS);
  });

  it("content scripts on ordinary sites reach only ad preferences", async () => {
    expect(await reachedBy(contentSender(ORDINARY))).toEqual(CONTENT_CALLS);
  });

  it("content scripts on swashapp.io reach only content and SDK calls", async () => {
    expect(await reachedBy(contentSender(SWASH))).toEqual(
      [...CONTENT_CALLS, ...SDK_CALLS].sort(),
    );
  });

  it("a frame from another site inside a swashapp.io tab is an ordinary site", async () => {
    const sender = {
      id: EXTENSION_ID,
      url: "https://frame.example.test/ad",
      frameId: 3,
      tab: { id: 2, url: SWASH },
    };
    expect(await reachedBy(sender)).toEqual(CONTENT_CALLS);
  });

  it("a content script known only by its tab is an ordinary site", async () => {
    expect(
      await reachedBy({ id: EXTENSION_ID, tab: { id: 2, url: ORDINARY } }),
    ).toEqual(CONTENT_CALLS);
  });

  it("another extension reaches nothing, even with a Swash page URL", async () => {
    const sender = {
      id: "another-extension",
      url: `${EXTENSION_ORIGIN}ui/dashboard.html`,
    };
    expect(await reachedBy(sender)).toEqual([]);
  });

  it("a sender with no page, tab or URL reaches nothing", async () => {
    expect(await reachedBy({ id: EXTENSION_ID })).toEqual([]);
  });

  it("a lookalike extension origin is not an extension page", async () => {
    const sender = {
      id: EXTENSION_ID,
      url: `chrome-extension://${EXTENSION_ID}-evil/ui/dashboard.html`,
    };
    expect(await reachedBy(sender)).not.toContain("wallet.get");
  });
});

describe("content-script calls", () => {
  async function fromPage(url: string, obj: string, func: string, params: any) {
    return deliverMessage({ obj, func, params }, contentSender(url));
  }

  /** The live page handler a `page.<handler>` call is forwarded to. */
  async function handlerFor(handler: string): Promise<any> {
    const { getHelpers } = await import("@/core/runtime");
    return ((await getHelpers()).page as any).getHandler(handler);
  }

  it.each([
    [ModuleHandler.ADS, "getModules"],
    [ModuleHandler.AJAX, "getModules"],
    [ModuleHandler.AJAX, "record"],
    [ModuleHandler.CONTENT, "getModules"],
  ])("reach the %s handler's %s", async (handler, method) => {
    await install();
    await activate();
    const spy = vi
      .spyOn(await handlerFor(handler), method)
      .mockResolvedValue(REPLY);
    await expect(
      fromPage(ORDINARY, "page", handler, [method, 1]),
    ).resolves.toBe(REPLY);
    // The dispatcher appends the browser-reported page to an ajax recording.
    const page = method === "record" ? [{ id: 1, url: ORDINARY }] : [];
    expect(spy).toHaveBeenCalledWith(1, ...page);
  });

  // ads.script.ts asks `page.ads("getAdSlot", width, height)` for each ad
  // placement and shows nothing when no slot comes back.
  it("get an ad slot for an in-page ad placement", async () => {
    await install();
    await activate();
    const { getHelpers } = await import("@/core/runtime");
    const ads = (await getHelpers()).ads as any;
    vi.spyOn(ads, "getAdSlot").mockResolvedValue({ uuid: "synthetic-slot" });
    await expect(
      fromPage(ORDINARY, "page", ModuleHandler.ADS, ["getAdSlot", 300, 250]),
    ).resolves.toEqual({ uuid: "synthetic-slot" });
  });

  it.each([
    [ModuleHandler.CONTENT, ["record"]],
    [ModuleHandler.CONTENT, ["getAdSlot"]],
    [ModuleHandler.ADS, ["record"]],
    [ModuleHandler.AJAX, []],
    [ModuleHandler.AJAX, [42]],
    [ModuleHandler.AJAX, [["getModules"]]],
    [ModuleHandler.AJAX, ["constructor"]],
    [ModuleHandler.AJAX, ["__proto__"]],
    ["sdk", ["getVersion"]],
    ["browsing", ["getModules"]],
  ])("refuse the %s handler with %j", async (handler, params) => {
    await install();
    await activate();
    const target = await handlerFor(handler);
    const method = typeof params[0] === "string" ? params[0] : "getModules";
    const spy =
      typeof target?.[method] === "function"
        ? vi.spyOn(target, method).mockResolvedValue(REPLY)
        : undefined;
    await expect(fromPage(ORDINARY, "page", handler, params)).rejects.toThrow(
      /Unauthorized message/,
    );
    if (spy) expect(spy).not.toHaveBeenCalled();
  });

  it("reach data collection", async () => {
    await install();
    const { getHelpers } = await import("@/core/runtime");
    const data = (await getHelpers()).data as any;
    const spy = vi.spyOn(data, "collect").mockResolvedValue(REPLY);
    await expect(fromPage(ORDINARY, "data", "collect", [{}])).resolves.toBe(
      REPLY,
    );
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe("message shapes", () => {
  it.each([
    ["null", null],
    ["a number", 7],
    ["an array", ["wallet", "get", []]],
    ["a numeric helper name", { obj: 1, func: "get", params: [] }],
    ["a null method name", { obj: "wallet", func: null, params: [] }],
    ["an object method name", { obj: "wallet", func: {}, params: [] }],
    ["params as an object", { obj: "wallet", func: "get", params: { 0: 1 } }],
    ["params as a string", { obj: "wallet", func: "get", params: "x" }],
    ["missing params", { obj: "wallet", func: "get" }],
  ])("refuses %s before running a handler", async (_, message) => {
    await install();
    const spies = await stubAll(["wallet.get"]);
    await expect(deliverMessage(message, extensionSender())).rejects.toThrow(
      /Invalid message format/,
    );
    expect(spies.get("wallet.get")).not.toHaveBeenCalled();
  });

  it.each([
    "__proto__",
    "toString",
    "hasOwnProperty",
    "valueOf",
    "__defineGetter__",
    "isPrototypeOf",
  ])("refuses the inherited method %s on a helper", async (func) => {
    await install();
    for (const sender of [extensionSender(), contentSender(SWASH)]) {
      for (const obj of ["wallet", "data", "page", "user"]) {
        await expect(
          deliverMessage({ obj, func, params: [] }, sender),
          `${obj}.${func}`,
        ).rejects.toThrow(/Unauthorized message/);
      }
    }
  });

  it("answers the next call after refusing a malformed one", async () => {
    await install();
    await expect(deliverMessage(null, extensionSender())).rejects.toThrow();
    await expect(
      deliverMessage(
        { obj: "coordinator", func: "get", params: ["stage"] },
        extensionSender(),
      ),
    ).resolves.toBe("onboarding");
  });
});
