/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  contentSender,
  deliverMessage,
  putTab,
  tabs,
  webRequest,
} from "../fakes/browser";

import {
  activate,
  call,
  deactivate,
  fakeSwashApi,
  install,
  Published,
  settle,
} from "./helpers";

// The built-in Walmart module records background requests for 3 seconds after
// a click on a Walmart page.
const PAGE = "https://www.walmart.com/ip/synthetic-item/1";
const TIMEFRAME = 3000;
const COLLECTOR = "background_requests";

async function ready() {
  const api = fakeSwashApi();
  await install();
  await activate();
  await call("preferences", "set", "delay", 0);
  return api;
}

/** What the Walmart page's ajax script sends after the user clicks. */
async function clickOnPage(tabId = 7, url = PAGE) {
  putTab({ id: tabId, url });
  // The page's own tab sends the message, as in the browser.
  await deliverMessage(
    { obj: "page", func: "ajax", params: ["record", TIMEFRAME] },
    contentSender(url, tabId),
  );
  await settle();
}

/** The request Chrome reports as completed in `tabId`. */
async function completed(url: string, tabId = 7, type = "xmlhttprequest") {
  await webRequest.onCompleted.dispatch({
    url,
    method: "GET",
    type,
    tabId,
    frameId: 0,
    parentFrameId: -1,
    requestId: `${Math.random()}`,
    statusCode: 200,
    statusLine: "HTTP/1.1 200",
    fromCache: false,
    initiator: new URL(PAGE).origin,
    timeStamp: Date.now(),
  });
  await settle(50);
}

function ajaxMessages(published: Published[]) {
  return published.filter((p) => p.body.header.collector === COLLECTOR);
}

describe("background requests after a click", () => {
  afterEach(() => vi.useRealTimers());

  it("collects a request completed in the recording tab", async () => {
    const { published } = await ready();
    await clickOnPage();
    await completed("https://www.walmart.com/api/cart?item=1");

    const [message] = ajaxMessages(published);
    expect(message.category).toBe("shopping");
    expect(message.body.header.module).toBe("shopping_walmart");
    expect(message.body.data).toMatchObject({
      url: "https://www.walmart.com/api/cart?item=1",
      method: "GET",
      type: "xmlhttprequest",
      statusCode: 200,
    });
    expect(message.body).not.toHaveProperty("origin");
  });

  it("collects nothing from a tab that did not ask to record", async () => {
    const { published } = await ready();
    putTab({ id: 7, url: PAGE });
    await completed("https://www.walmart.com/api/cart?item=1");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("collects nothing from another tab while one tab records", async () => {
    const { published } = await ready();
    await clickOnPage(7);
    putTab({ id: 8, url: PAGE, active: false });
    await completed("https://www.walmart.com/api/cart?item=1", 8);

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("stops collecting when the recording time ends", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { published } = await ready();
    await clickOnPage();
    vi.setSystemTime(Date.now() + TIMEFRAME + 1);
    await completed("https://www.walmart.com/api/cart?item=1");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("stops collecting when the recording tab leaves the site", async () => {
    const { published } = await ready();
    await clickOnPage();
    const elsewhere = "https://www.example.test/";
    putTab({ id: 7, url: elsewhere });
    await tabs.onUpdated.dispatch(
      7,
      { url: elsewhere },
      { id: 7, url: elsewhere, active: true },
    );
    await settle();
    await completed("https://www.example.test/api/private");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("forgets the recording when the tab closes", async () => {
    const { published } = await ready();
    await clickOnPage();
    await tabs.onRemoved.dispatch(7, { windowId: 1, isWindowClosing: false });
    await settle();
    await completed("https://www.walmart.com/api/cart?item=1");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("collects nothing while Swash is off", async () => {
    const { published } = await ready();
    await clickOnPage();
    await deactivate();
    await completed("https://www.walmart.com/api/cart?item=1");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("collects nothing for a request type outside the module filter", async () => {
    const { published } = await ready();
    await clickOnPage();
    // The Walmart filter lists every request type except this one.
    await completed("https://www.walmart.com/bundle.wbn", 7, "webbundle");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("records the tab whose page asked, not another active tab", async () => {
    const { published } = await ready();
    putTab({ id: 8, url: "https://www.walmart.com/cart", active: true });
    putTab({ id: 7, url: PAGE, active: false });
    // An event on the page in background tab 7 starts the recording.
    await deliverMessage(
      { obj: "page", func: "ajax", params: ["record", TIMEFRAME] },
      contentSender(PAGE, 7),
    );
    await settle();
    await completed("https://www.walmart.com/api/cart?tab=7", 7);
    await completed("https://www.walmart.com/api/cart?tab=8", 8);

    expect(ajaxMessages(published).map((p) => p.body.data.url)).toEqual([
      "https://www.walmart.com/api/cart?tab=7",
    ]);
  });
});

describe("background request privacy", () => {
  it("collects nothing from the tab of an excluded site, even for other hosts", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", "https://www.walmart.com/");
    await clickOnPage();
    await completed(
      "https://beacon.example.test/collect?page=%2Fip%2Fsynthetic-item",
    );

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("collects nothing for a request to an excluded site", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", "https://cdn.example.test/");
    await clickOnPage();
    await completed("https://cdn.example.test/asset.js", 7, "script");

    expect(ajaxMessages(published)).toEqual([]);
  });

  it("masks a hidden word in a captured request address", async () => {
    const { published } = await ready();
    await call("privacy", "addMask", "synthetic-secret");
    await clickOnPage();
    await completed("https://www.walmart.com/search?q=synthetic-secret");

    expect(ajaxMessages(published)).toHaveLength(1);
    expect(JSON.stringify(published)).not.toContain("synthetic-secret");
  });
});
