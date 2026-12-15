import { describe, expect, it } from "vitest";

import { getSessionValue, setSessionValue } from "@/core/storage/session-store";
import { matchesWebRequestFilter } from "@/utils/pattern.util";

import { restartWorker } from "../fakes/worker";

// The top-level webRequest listener filters in code, so it must follow
// Chrome's match-pattern rules the way the browser's own filter did.
const cases: [pattern: string, url: string, matches: boolean][] = [
  ["<all_urls>", "https://a.test/", true],
  ["<all_urls>", "ftp://a.test/f", true],
  ["<all_urls>", "file:///etc/x", true],
  ["<all_urls>", "chrome-extension://x/page.html", false],
  ["<all_urls>", "not a url", false],
  ["*://*.yahoo.com/*", "https://www.yahoo.com/a?b=1", true],
  ["*://*.yahoo.com/*", "http://yahoo.com/", true],
  ["*://*.yahoo.com/*", "https://evil-yahoo.com/", false],
  ["*://*.yahoo.com/*", "ftp://www.yahoo.com/", false],
  ["*://search.aol.com/aol/*", "https://search.aol.com/aol/search?q=x", true],
  ["*://search.aol.com/aol/*", "https://search.aol.com/other", false],
  ["*://www.ask.com/*", "HTTPS://WWW.ASK.COM/web?q=1", true],
  ["https://*/*", "http://a.test/", false],
  ["https://a.test/p", "https://a.test:8080/p#frag", true],
  ["*://www.google.com/search?*", "https://www.google.com/search?q=x", true],
  ["*://www.google.com/search?*", "https://www.google.com/maps?q=x", false],
];

describe("webRequest filter matching", () => {
  it.each(cases)("%s against %s is %s", (pattern, url, matches) => {
    expect(
      matchesWebRequestFilter(url, "main_frame", { urls: [pattern] }),
    ).toBe(matches);
  });

  it("applies the resource type filter", () => {
    const filter = { urls: ["*://*/*"], types: ["main_frame"] };
    expect(
      matchesWebRequestFilter("https://a.test/", "main_frame", filter),
    ).toBe(true);
    expect(
      matchesWebRequestFilter("https://a.test/", "xmlhttprequest", filter),
    ).toBe(false);
  });

  it("matches everything without a filter or URL list", () => {
    expect(matchesWebRequestFilter("https://a.test/", "image")).toBe(true);
    expect(
      matchesWebRequestFilter("https://a.test/", "image", { urls: [] }),
    ).toBe(true);
  });
});

describe("webRequest filter matching across requests", () => {
  // The last parsed URL is reused, so results must not depend on what was
  // matched before.
  it("gives the same answer in any order", () => {
    const fresh = cases.map(([pattern, url]) =>
      matchesWebRequestFilter(url, "main_frame", { urls: [pattern] }),
    );
    for (const order of [[...cases].reverse(), [...cases, ...cases]]) {
      for (const [pattern, url, matches] of order) {
        expect(
          matchesWebRequestFilter(url, "main_frame", { urls: [pattern] }),
          `${pattern} ${url}`,
        ).toBe(matches);
      }
    }
    expect(fresh).toEqual(cases.map(([, , matches]) => matches));
  });
});

describe("session state", () => {
  it("survives a worker restart", async () => {
    await setSessionValue("swash_test", { tab: 7 });
    await restartWorker();

    const fresh = await import("@/core/storage/session-store");
    expect(await fresh.getSessionValue("swash_test", null)).toEqual({ tab: 7 });
    expect(await getSessionValue("missing", "fallback")).toBe("fallback");
  });
});
