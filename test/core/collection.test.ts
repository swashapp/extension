/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from "vitest";

import { alarms, bookmarks, putTab, webRequest } from "../fakes/browser";
import { restartWorker } from "../fakes/worker";

import {
  activate,
  call,
  callFromPage,
  deactivate,
  fakeSwashApi,
  install,
  passTime,
  queuedRows,
  settle,
} from "./helpers";

const SEARCH = "https://www.google.com/search?q=hello+world";

/** Fires the request Chrome reports when the user runs a Google search. */
async function search(url = SEARCH) {
  putTab({ id: 7, url });
  await webRequest.onBeforeRequest.dispatch({
    url,
    method: "GET",
    type: "main_frame",
    tabId: 7,
    requestId: "1",
    timeStamp: Date.now(),
  });
  await settle(50);
}

async function readyToCollect(delay: number) {
  const api = fakeSwashApi();
  await install();
  await activate();
  await call("preferences", "set", "delay", delay);
  return api;
}

describe("collection", () => {
  it("publishes a Google search to the search stream when delay is 0", async () => {
    const { published } = await readyToCollect(0);
    await search();

    expect(published).toHaveLength(1);
    expect(published[0].category).toBe("search");
    const { header, data, identity } = published[0].body;
    expect(header).toMatchObject({
      collector: "googleQuery",
      module: "search_google",
      version: "3.2.0",
    });
    expect(data).toMatchObject({ query: "hello world", category: "web" });
    expect(identity.publisherId).toBe(await call("wallet", "getAddress"));
    expect(published[0].body).not.toHaveProperty("origin");
  });

  it("collects nothing while Swash is off", async () => {
    const { published } = await readyToCollect(0);
    await deactivate();
    await search();

    expect(published).toHaveLength(0);
  });

  it("collects nothing from a filtered domain", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addFilter", "https://www.google.com/");
    await search();

    expect(published).toHaveLength(0);
  });

  it("masks a protected word before it leaves the browser", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addMask", "hello");
    await search();

    expect(published).toHaveLength(1);
    expect(published[0].body.data.query).toBe("***** world");
  });

  it("collects again after a worker restart", async () => {
    const { published } = await readyToCollect(0);
    await restartWorker();
    await call("coordinator", "get", "isActive");
    await settle();
    await search();

    expect(published).toHaveLength(1);
  });

  it("masks a new bookmark with an encoded URL and no parent ID", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addMask", "café");
    await bookmarks.onCreated.dispatch("b1", {
      id: "b1",
      title: "Café picks",
      url: "https://example.test/caf%C3%A9?q=caf%C3%A9",
      dateAdded: 0,
    });
    await settle(50);

    expect(published).toHaveLength(1);
    expect(published[0].body.header.collector).toBe("New Bookmark");
    expect(published[0].body.data).toEqual({
      bookmark: {
        id: "b1",
        title: "**** picks",
        url: "https://example.test/****?q=****",
        dateAdded: 0,
      },
    });
  });

  it("filters out a new bookmark folder without a web URL", async () => {
    const { attempts } = await readyToCollect(0);
    await bookmarks.onCreated.dispatch("folder", {
      id: "folder",
      title: "Café picks",
    });
    await settle(50);

    expect(attempts).toHaveLength(0);
    expect(await queuedRows()).toHaveLength(0);
  });
});

describe("collection from a page", () => {
  const PAGE = "https://shop.example.com/item";

  /** What the content script sends after a collector fires on `PAGE`. */
  function pageMessage(text: string) {
    return {
      origin: PAGE,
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
        out: { method: "log", arguments: text },
        schems: [
          { jpath: "$.arguments", type: "text" },
          { jpath: "$.method", type: "text" },
        ],
      },
    };
  }

  it("publishes what a content script collected", async () => {
    const { published } = await readyToCollect(0);
    await callFromPage(PAGE, "data", "collect", pageMessage("hello page"));
    await settle();

    expect(published).toHaveLength(1);
    expect(published[0].category).toBe("general");
    expect(published[0].body.data).toEqual({
      method: "log",
      arguments: "hello page",
    });
    expect(published[0].body).not.toHaveProperty("origin");
  });

  it("drops what a content script collected on a filtered domain", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addFilter", PAGE);
    await callFromPage(PAGE, "data", "collect", pageMessage("hello page"));
    await settle();

    expect(published).toHaveLength(0);
  });

  it("does not collect on an excluded domain when the message claims a different origin", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addFilter", PAGE);
    const message = pageMessage("synthetic");
    message.origin = "https://other.example/";
    await callFromPage(PAGE, "data", "collect", message).catch(() => undefined);
    await settle();
    expect(published).toHaveLength(0);
  });

  it("masks what a content script collected", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addMask", "secret");
    await callFromPage(PAGE, "data", "collect", pageMessage("my secret"));
    await settle();

    expect(published[0].body.data.arguments).toBe("my ******");
  });

  it("masks nested collection fields and skips missing matches", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addMask", "sample");
    const message = {
      ...pageMessage("unused"),
      data: {
        out: {
          items: [{ title: "sample one" }, { title: "sample two" }, { id: 3 }],
          metadata: { title: "sample list", category: "sample" },
        },
        schems: [
          { jpath: "$.items[*].title", type: "text" },
          { jpath: "$.metadata.title", type: "text" },
          { jpath: "$.missing.title", type: "text" },
        ],
      },
    };

    await callFromPage(PAGE, "data", "collect", message);

    expect(published).toHaveLength(1);
    expect(published[0].body.data).toEqual({
      items: [{ title: "****** one" }, { title: "****** two" }, { id: 3 }],
      metadata: { title: "****** list", category: "sample" },
    });
  });

  it.each([0, 10_000])(
    "rejects a JSONPath filter before sending or queueing (delay %i)",
    async (delay) => {
      const { published } = await readyToCollect(delay);
      const message = {
        ...pageMessage("unused"),
        data: {
          out: { items: [{ title: "sample", selected: true }] },
          schems: [{ jpath: "$.items[?(@.selected)].title", type: "text" }],
        },
      };

      await expect(
        callFromPage(PAGE, "data", "collect", message),
      ).rejects.toThrow(/prevented in JSONPath expression/);
      expect(published).toHaveLength(0);
      expect(await queuedRows()).toHaveLength(0);
    },
  );

  it("removes query values from URLs at privacy level 1", async () => {
    const { published } = await readyToCollect(0);
    const original = pageMessage("synthetic");
    const message = {
      ...original,
      header: { ...original.header, privacyLevel: 1 },
      data: {
        out: {
          url: "https://example.test/search?query=synthetic-value&sort=new",
        },
        schems: [{ jpath: "$.url", type: "url" }],
      },
    };
    await callFromPage(PAGE, "data", "collect", message);
    await settle();
    const url = new URL(published[0].body.data.url);
    expect(url.searchParams.get("query")).toBe("");
    expect(url.searchParams.get("sort")).toBe("");
  });

  it("masks a literal protected word containing regex characters", async () => {
    const { published } = await readyToCollect(0);
    await call("privacy", "addMask", "user+tag");
    await callFromPage(PAGE, "data", "collect", pageMessage("user+tag"));
    await settle();
    expect(published[0].body.data.arguments).toBe("********");
  });

  it("drops what a page sends while Swash is off", async () => {
    const { published } = await readyToCollect(10_000);
    await deactivate();
    // A content script injected before Swash was turned off still runs.
    await callFromPage(PAGE, "data", "collect", pageMessage("late"));
    await settle();

    expect(await queuedRows()).toHaveLength(0);
    expect(await alarms.get("swash:flush-delayed-queue")).toBeUndefined();

    await activate();
    await settle();
    expect(published).toHaveLength(0);
  });
});

describe("delayed queue", { timeout: 60_000 }, () => {
  afterEach(() => vi.useRealTimers());

  const DELAY = 10_000;
  // An MV3 core flushes on an alarm; Chrome's shortest period is one minute.
  const FLUSH = 60_000;

  async function queued() {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    const api = await readyToCollect(DELAY);
    await search();
    return api;
  }

  it("holds a message until the delay passes, then sends it once", async () => {
    const { published } = await queued();
    expect(published).toHaveLength(0);

    await passTime(DELAY - 5_000);
    expect(published).toHaveLength(0);

    await passTime(5_000 + FLUSH);
    expect(published).toHaveLength(1);
    expect(published[0].body.data.query).toBe("hello world");

    await passTime(FLUSH * 3);
    expect(published).toHaveLength(1);
  });

  it("masks queued messages before they are stored", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    const { published } = await readyToCollect(DELAY);
    await call("privacy", "addMask", "hello");
    await search();
    await call("privacy", "removeMask", "hello");

    await passTime(DELAY + FLUSH);
    expect(published).toHaveLength(1);
    expect(published[0].body.data.query).toBe("***** world");
  });

  it("does not send queued messages while Swash is off", async () => {
    const { published } = await queued();
    await deactivate();

    await passTime(DELAY + FLUSH * 2);
    expect(published).toHaveLength(0);
  });
});
