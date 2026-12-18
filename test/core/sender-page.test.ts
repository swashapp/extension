/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import {
  contentSender,
  deliverMessage,
  putTab,
  webRequest,
} from "../fakes/browser";

import { activate, call, fakeSwashApi, install, settle } from "./helpers";

// Content scripts get their page from the browser-provided sender; anything
// they add to a message must not change which page or tab is checked.

const SHOP = "https://www.walmart.com/ip/synthetic-item/1";
const OTHER = "https://other.example/";

async function ready() {
  const api = fakeSwashApi();
  await install();
  await activate();
  await call("preferences", "set", "delay", 0);
  return api;
}

function pageMessage(origin: string) {
  return {
    origin,
    header: {
      id: "msg-1",
      function: "content",
      collector: "consoleLog",
      module: "general_surfing",
      category: "General",
      privacyLevel: 0,
      anonymityLevel: 1,
      createdAt: Date.now(),
    },
    data: {
      out: { method: "log", arguments: "synthetic" },
      schems: [
        { jpath: "$.arguments", type: "text" },
        { jpath: "$.method", type: "text" },
      ],
    },
  };
}

describe("the sender's page", () => {
  it("drops data from an excluded page even when the script names another page", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", SHOP);
    await deliverMessage(
      { obj: "data", func: "collect", params: [pageMessage(OTHER), OTHER] },
      contentSender(SHOP, 7),
    ).catch(() => undefined);
    await settle();

    expect(published).toHaveLength(0);
  });

  it("collects from an allowed page even when the script names an excluded page", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", OTHER);
    await deliverMessage(
      { obj: "data", func: "collect", params: [pageMessage(SHOP), OTHER] },
      contentSender(SHOP, 7),
    );
    await settle();

    expect(published).toHaveLength(1);
  });

  it("records the sender's tab, not a tab the script names", async () => {
    const { published } = await ready();
    putTab({ id: 7, url: SHOP });
    putTab({ id: 8, url: SHOP });
    await deliverMessage(
      {
        obj: "page",
        func: "ajax",
        params: ["record", 3000, { id: 8, url: SHOP }],
      },
      contentSender(SHOP, 7),
    );
    await settle();
    for (const tabId of [7, 8]) {
      await webRequest.onCompleted.dispatch({
        url: `https://www.walmart.com/api/cart?tab=${tabId}`,
        method: "GET",
        type: "xmlhttprequest",
        tabId,
        frameId: 0,
        parentFrameId: -1,
        requestId: `${tabId}`,
        statusCode: 200,
        statusLine: "HTTP/1.1 200",
        fromCache: false,
        initiator: "https://www.walmart.com",
        timeStamp: Date.now(),
      });
    }
    await settle(50);

    expect(
      published
        .filter((p) => p.body.header.collector === "background_requests")
        .map((p) => p.body.data.url),
    ).toEqual(["https://www.walmart.com/api/cart?tab=7"]);
  });

  it("does not put an excluded referring page in the visiting graph", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", "https://www.example.test/");
    putTab({ id: 7, url: "https://www.example.test/links" });
    await webRequest.onBeforeRequest.dispatch({
      url: "https://www.amazon.com/dp/B0SYNTHETIC",
      method: "GET",
      type: "main_frame",
      tabId: 7,
      requestId: "1",
      initiator: "https://www.example.test",
      timeStamp: Date.now(),
    });
    await settle(50);

    expect(
      published.filter((p) => JSON.stringify(p.body).includes("example.test")),
    ).toEqual([]);
  });
});
