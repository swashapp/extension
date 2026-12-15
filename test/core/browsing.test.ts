/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import { BrowsingHandler } from "@/core/handlers/browsing.handler";
import { MatchType } from "@/enums/pattern.enum";
import { PlatformOS } from "@/enums/platform.enum";
import { enforcePolicy } from "@/utils/privacy.util";
import { siteUrlTransformer } from "@/utils/transformer.util";

import { bookmarks, putTab, webRequest } from "../fakes/browser";

import { activate, call, fakeSwashApi, install, settle } from "./helpers";

const SITE = "*://www.example.test/*";

/** A browsing handler with one module, recording what it collects. */
function handlerFor(items: any[], moduleOverrides: Record<string, any> = {}) {
  const collected: any[] = [];
  const module = {
    description: "synthetic",
    is_enabled: true,
    anonymity_level: 0,
    privacy_level: 0,
    browsing: { filter: { urls: [SITE] }, extra_info_spec: [], items },
    ...moduleOverrides,
  };
  const handler = new BrowsingHandler(
    { general: { probe: module } } as any,
    PlatformOS.MAC,
    { collect: async (message: any) => collected.push(message) } as any,
  );
  return { handler, collected };
}

function request(details: Record<string, any> = {}): any {
  return {
    url: "https://www.example.test/item/1",
    method: "GET",
    type: "main_frame",
    tabId: 7,
    requestId: "1",
    timeStamp: Date.now(),
    ...details,
  };
}

const visitItem = {
  name: "Page Visit",
  is_enabled: true,
  hook: "webRequest",
  target_listener: "inspectVisit",
};

describe("page visits", () => {
  it("collects the URL of a main-frame visit inside the module filter", async () => {
    const { handler, collected } = handlerFor([visitItem]);
    await handler.onBeforeRequest(request());

    expect(collected).toHaveLength(1);
    expect(collected[0].origin).toBe("https://www.example.test/item/1");
    expect(collected[0].data.out).toEqual({
      url: "https://www.example.test/item/1",
    });
    expect(collected[0].header).toMatchObject({
      collector: "Page Visit",
      module: "general_probe",
    });
  });

  it.each([
    ["a sub-resource request", { type: "xmlhttprequest" }],
    ["a request outside any tab", { tabId: -1 }],
    ["a page outside the module filter", { url: "https://other.test/" }],
  ])("ignores %s", async (_name, details) => {
    const { handler, collected } = handlerFor([visitItem]);
    await handler.onBeforeRequest(request(details));

    expect(collected).toHaveLength(0);
  });

  it("ignores a disabled item and a disabled module", async () => {
    const off = handlerFor([{ ...visitItem, is_enabled: false }]);
    await off.handler.onBeforeRequest(request());
    const offModule = handlerFor([visitItem], { is_enabled: false });
    await offModule.handler.onBeforeRequest(request());

    expect(off.collected).toHaveLength(0);
    expect(offModule.collected).toHaveLength(0);
  });
});

describe("navigation graph", () => {
  const referrerItem = {
    name: "Visiting Graph",
    is_enabled: true,
    hook: "webRequest",
    target_listener: "inspectReferrer",
  };

  it("collects the visited and referring URLs of a main-frame navigation", async () => {
    putTab({ id: 7, url: "https://www.example.test/start" });
    const { handler, collected } = handlerFor([referrerItem]);
    await handler.onBeforeRequest(
      request({ initiator: "https://www.example.test" }),
    );

    expect(collected).toHaveLength(1);
    expect(collected[0].data.out).toEqual({
      url: "https://www.example.test/item/1",
      originUrl: "https://www.example.test",
    });
  });

  it("ignores a navigation without a referrer", async () => {
    putTab({ id: 7, url: "https://www.example.test/start" });
    const { handler, collected } = handlerFor([referrerItem]);
    await handler.onBeforeRequest(request());

    expect(collected).toHaveLength(0);
  });
});

describe("request patterns", () => {
  function patternItem(param: any[], extra: Record<string, any> = {}) {
    return {
      name: "Request",
      is_enabled: true,
      hook: "webRequest",
      patterns: [
        {
          method: "GET",
          pattern_type: MatchType.Regex,
          url_pattern: "^https://www\\.example\\.test/search/([^?]+)",
          param,
          schems: [{ jpath: "$.query", type: "text" }],
          ...extra,
        },
      ],
    };
  }

  it("reads a query parameter", async () => {
    const { handler, collected } = handlerFor([
      patternItem([{ type: "query", key: "q", name: "query" }]),
    ]);
    await handler.onBeforeRequest(
      request({ url: "https://www.example.test/search/x?q=synthetic+words" }),
    );

    expect(collected[0].data.out).toEqual({ query: "synthetic words" });
  });

  it("reads a query parameter that contains a percent sign", async () => {
    const { handler, collected } = handlerFor([
      patternItem([{ type: "query", key: "q", name: "query" }]),
    ]);
    await handler.onBeforeRequest(
      request({ url: "https://www.example.test/search/x?q=100%25+synthetic" }),
    );

    expect(collected[0]?.data.out).toEqual({ query: "100% synthetic" });
  });

  it("reads a regex group and falls back to a default", async () => {
    const { handler, collected } = handlerFor([
      patternItem([
        { type: "regex", group: 1, name: "query" },
        { type: "query", key: "missing", name: "page", default: "1" },
      ]),
    ]);
    await handler.onBeforeRequest(
      request({ url: "https://www.example.test/search/synthetic%20term" }),
    );

    expect(collected[0].data.out).toEqual({
      query: "synthetic term",
      page: "1",
    });
  });

  it("reads a form field", async () => {
    const { handler, collected } = handlerFor([
      patternItem([{ type: "form", key: "q", name: "query" }], {
        method: "POST",
      }),
    ]);
    await handler.onBeforeRequest(
      request({
        method: "POST",
        url: "https://www.example.test/search/x",
        requestBody: { formData: { q: ["synthetic"] } },
      }),
    );

    expect(collected[0].data.out).toEqual({ query: "synthetic" });
  });

  it("ignores another method and a match without values", async () => {
    const { handler, collected } = handlerFor([
      patternItem([{ type: "query", key: "q", name: "query" }]),
    ]);
    await handler.onBeforeRequest(
      request({
        method: "POST",
        url: "https://www.example.test/search/x?q=synthetic",
      }),
    );
    await handler.onBeforeRequest(
      request({ url: "https://www.example.test/search/x" }),
    );

    expect(collected).toHaveLength(0);
  });
});

describe("responses", () => {
  it("collects the status of a matching response only", async () => {
    const { handler, collected } = handlerFor([
      {
        name: "Not Found",
        is_enabled: true,
        hook: "response",
        patterns: [{ status_code: 404 }],
      },
    ]);
    const response = (statusCode: number) =>
      ({ ...request(), statusCode }) as any;
    await handler.onHeadersReceived(response(200));
    await handler.onHeadersReceived(response(404));

    expect(collected).toHaveLength(1);
    expect(collected[0].data.out).toEqual({
      statusCode: 404,
      url: "https://www.example.test/item/1",
    });
  });
});

describe("bookmarks", () => {
  const bookmarkItem = {
    name: "New Bookmark",
    is_enabled: true,
    hook: "bookmarks",
  };
  const BOOKMARK = {
    id: "b1",
    parentId: "p1",
    title: "Synthetic title",
    url: "https://www.example.test/saved",
    dateAdded: new Date(2026, 3, 15, 13, 45).getTime(),
  };

  it("collects a new bookmark with its page as the origin", async () => {
    const { handler, collected } = handlerFor([bookmarkItem]);
    await handler.onBookmarkCreated("b1", BOOKMARK);

    expect(collected).toHaveLength(1);
    expect(collected[0].origin).toBe(BOOKMARK.url);
    expect(collected[0].data.out.bookmark).toEqual(BOOKMARK);
  });

  it("hides the bookmark creation time at privacy level 3", async () => {
    const { handler, collected } = handlerFor([bookmarkItem], {
      privacy_level: 3,
    });
    await handler.onBookmarkCreated("b1", BOOKMARK);
    const message: any = { ...collected[0], identity: {} };
    const { bookmark } = enforcePolicy(message, []).data;

    expect(bookmark.url).toBe("https://www.example.test");
    expect(bookmark.title).toBe("Synthetic title");
    expect(bookmark.dateAdded).not.toBe(BOOKMARK.dateAdded);
  });
});

describe("browsing collection in the worker", () => {
  const PRODUCT = "https://www.amazon.com/dp/B0SYNTHETIC";

  async function ready() {
    const api = fakeSwashApi();
    await install();
    await activate();
    await call("preferences", "set", "delay", 0);
    return api;
  }

  async function navigate(url: string, from?: string) {
    putTab({ id: 7, url: from ?? url });
    await webRequest.onBeforeRequest.dispatch(
      request({ url, ...(from ? { initiator: new URL(from).origin } : {}) }),
    );
    await settle(50);
  }

  it("publishes a shopping page visit", async () => {
    const { published } = await ready();
    await navigate(PRODUCT);

    const visit = published.find(
      (p) => p.body.header.collector === "Page Visit",
    );
    expect(visit?.body.data.url).toBe(PRODUCT);
  });

  it("collects nothing from a site excluded by its typed address", async () => {
    const { published } = await ready();
    // The dashboard turns a typed "amazon.com" into this URL.
    await call("privacy", "addFilter", siteUrlTransformer("amazon.com"));
    await navigate(PRODUCT);

    expect(published).toHaveLength(0);
  });

  it("collects nothing about an excluded site reached from another site", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", "https://www.amazon.com/");
    await navigate(PRODUCT, "https://www.example.test/links");

    expect(
      published.filter((p) => JSON.stringify(p.body).includes("amazon.com")),
    ).toEqual([]);
  });

  it("collects nothing for a bookmark on an excluded site", async () => {
    const { published } = await ready();
    await call("privacy", "addFilter", "https://www.example.test/");
    await bookmarks.onCreated.dispatch("b1", {
      id: "b1",
      title: "Synthetic",
      url: "https://www.example.test/saved",
    });
    await settle(50);

    expect(published).toHaveLength(0);
  });
});
