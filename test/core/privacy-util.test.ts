/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it } from "vitest";

import { InitialFilters } from "@/core/data/initial-filters";
import { MatchType } from "@/enums/pattern.enum";
import { match } from "@/utils/filter.util";
import { anonymiseIdentity, enforcePolicy } from "@/utils/privacy.util";

/** Runs one collected value of `type` through the privacy policy. */
function anonymise(
  type: string,
  value: unknown,
  privacyLevel: number,
  masks: string[] = [],
) {
  const message: any = {
    header: {
      id: "message-1",
      function: "content",
      collector: "probe",
      module: "general_probe",
      category: "general",
      privacyLevel,
      anonymityLevel: 0,
      createdAt: 0,
    },
    data: { out: { value }, schems: [{ jpath: "$.value", type }] },
  };
  return enforcePolicy(message, masks).data.value;
}

function header(overrides: Record<string, unknown>): any {
  return {
    header: {
      id: "message-1",
      module: "general_probe",
      category: "general",
      anonymityLevel: 0,
      ...overrides,
    },
  };
}

describe("text masking", () => {
  it("replaces a protected word with stars of the same length at level 0", () => {
    expect(
      anonymise("text", "Synthetic note synthetic SYNTHETIC", 0, ["synthetic"]),
    ).toBe("********* note ********* *********");
  });

  it("does not mask a protected word inside a longer word", () => {
    expect(anonymise("text", "synthetics", 0, ["synthetic"])).toBe(
      "synthetics",
    );
  });

  it("removes a protected word at levels 1 and 2", () => {
    expect(anonymise("text", "a synthetic note", 1, ["synthetic"])).toBe(
      "a  note",
    );
    expect(anonymise("text", "a synthetic note", 2, ["synthetic"])).toBe(
      "a  note",
    );
  });

  it("drops the whole text at level 3 only when it holds a protected word", () => {
    expect(anonymise("text", "a synthetic note", 3, ["synthetic"])).toBe("");
    expect(anonymise("text", "a plain note", 3, ["synthetic"])).toBe(
      "a plain note",
    );
  });

  it("keeps text unchanged without protected words", () => {
    expect(anonymise("text", "a synthetic note", 0, [])).toBe(
      "a synthetic note",
    );
  });

  it("keeps quotes and backslashes intact around a masked word", () => {
    expect(anonymise("text", 'say "synthetic" \\ now', 0, ["synthetic"])).toBe(
      'say "*********" \\ now',
    );
  });

  it("masks a protected word with non-ASCII letters", () => {
    expect(anonymise("text", "meet at café today", 0, ["café"])).toBe(
      "meet at **** today",
    );
  });

  it("masks a protected word that starts with a symbol", () => {
    expect(anonymise("text", "ping @synthetic now", 0, ["@synthetic"])).toBe(
      "ping ********** now",
    );
  });
});

describe("URL privacy levels", () => {
  const URL_IN = "https://shop.example.test/orders/12345?token=secret#part";

  it("keeps the URL at level 0", () => {
    expect(anonymise("url", URL_IN, 0)).toBe(URL_IN);
  });

  it("keeps the origin, hides each path segment and drops query and fragment at level 2", () => {
    const out = new URL(anonymise("url", URL_IN, 2));
    expect(out.origin).toBe("https://shop.example.test");
    const segments = out.pathname.split("/").filter(Boolean);
    expect(segments.map((s) => s.length)).toEqual([6, 5]);
    expect(segments).not.toContain("orders");
    expect(segments).not.toContain("12345");
    expect(out.search).toBe("");
    expect(out.hash).toBe("");
  });

  it("keeps only the origin at level 3", () => {
    expect(anonymise("url", URL_IN, 3)).toBe("https://shop.example.test");
  });
});

describe("hidden words in addresses", () => {
  const url =
    "https://shop.example.test/synthetic-secret/item?q=synthetic-secret&page=2";

  it("hides a hidden word in the path and query at level 0", () => {
    const out = anonymise("url", url, 0, ["synthetic-secret"]);
    expect(out).not.toContain("synthetic-secret");
    expect(new URL(out).searchParams.get("page")).toBe("2");
  });

  it("hides an encoded hidden word in the path", () => {
    const out = anonymise("url", "https://example.test/caf%C3%A9/menu", 0, [
      "café",
    ]);
    expect(decodeURIComponent(new URL(out).pathname)).toBe("/****/menu");
  });

  it("keeps an address without hidden words unchanged", () => {
    expect(anonymise("url", url, 0, ["absent"])).toBe(url);
  });

  it("hides a hidden word in the path before hashing it at level 2", () => {
    const plain = anonymise("url", "https://example.test/synthetic-secret", 2);
    const masked = anonymise(
      "url",
      "https://example.test/synthetic-secret",
      2,
      ["synthetic-secret"],
    );
    expect(masked).not.toBe(plain);
  });
});

describe("unusual hidden words", () => {
  it("masks a word with brackets without throwing", () => {
    expect(anonymise("text", "see (synthetic] here", 0, ["(synthetic]"])).toBe(
      "see *********** here",
    );
  });

  it("ignores an empty hidden word", () => {
    expect(anonymise("text", "a synthetic note", 3, [""])).toBe(
      "a synthetic note",
    );
  });
});

describe("time privacy levels", () => {
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  // 15 April 2026, 13:45 local time.
  const local = () => new Date(2026, 3, 15, 13, 45, 30).getTime();

  it("keeps the exact time at level 0", () => {
    expect(anonymise("time", local(), 0)).toBe(local());
  });

  it("keeps only the day at level 1", () => {
    expect(anonymise("time", local(), 1)).toBe(new Date(2026, 3, 15).getTime());
  });

  it.each(["UTC", "Asia/Tehran", "America/New_York"])(
    "keeps only the year and month at level 2 in %s",
    (tz) => {
      process.env.TZ = tz;
      const out = new Date(anonymise("time", local(), 2));
      expect([out.getFullYear(), out.getMonth()]).toEqual([2026, 3]);
    },
  );

  it.each(["UTC", "America/New_York"])(
    "keeps only the year at level 3 in %s",
    (tz) => {
      process.env.TZ = tz;
      const out = new Date(anonymise("time", local(), 3));
      expect(out.getFullYear()).toBe(2026);
      expect(out.getTime()).not.toBe(local());
    },
  );
});

describe("identifier privacy levels", () => {
  it.each(["id", "userInfo", "userAttr"])(
    "keeps, hashes, salts or drops a %s by level",
    (type) => {
      expect(anonymise(type, "synthetic-user", 0)).toBe("synthetic-user");

      const hashed = anonymise(type, "synthetic-user", 1);
      expect(hashed).not.toBe("synthetic-user");
      expect(anonymise(type, "synthetic-user", 1)).toBe(hashed);

      const salted = anonymise(type, "synthetic-user", 2);
      expect(salted).not.toContain("synthetic-user");
      expect(anonymise(type, "synthetic-user", 2)).not.toBe(salted);

      expect(anonymise(type, "synthetic-user", 3)).toBe("");
    },
  );
});

describe("publisher identity", () => {
  const ID = "0xsynthetic";

  it("never returns the raw publisher id", () => {
    for (const level of [0, 1, 2, 3])
      expect(anonymiseIdentity(ID, header({ anonymityLevel: level }))).not.toBe(
        ID,
      );
  });

  it("is stable across every message at level 0", () => {
    expect(
      anonymiseIdentity(ID, header({ anonymityLevel: 0, category: "search" })),
    ).toBe(
      anonymiseIdentity(ID, header({ anonymityLevel: 0, category: "news" })),
    );
  });

  it("links messages only within a category at level 1", () => {
    const a = anonymiseIdentity(
      ID,
      header({ anonymityLevel: 1, category: "search", id: "m1" }),
    );
    expect(
      anonymiseIdentity(
        ID,
        header({ anonymityLevel: 1, category: "search", id: "m2" }),
      ),
    ).toBe(a);
    expect(
      anonymiseIdentity(ID, header({ anonymityLevel: 1, category: "news" })),
    ).not.toBe(a);
  });

  it("links messages only within a module at level 2", () => {
    const a = anonymiseIdentity(
      ID,
      header({ anonymityLevel: 2, module: "search_google" }),
    );
    expect(
      anonymiseIdentity(
        ID,
        header({ anonymityLevel: 2, module: "search_google", id: "m2" }),
      ),
    ).toBe(a);
    expect(
      anonymiseIdentity(
        ID,
        header({ anonymityLevel: 2, module: "search_bing" }),
      ),
    ).not.toBe(a);
  });

  it("differs for every message at level 3", () => {
    expect(
      anonymiseIdentity(ID, header({ anonymityLevel: 3, id: "m1" })),
    ).not.toBe(anonymiseIdentity(ID, header({ anonymityLevel: 3, id: "m2" })));
  });
});

describe("excluded site matching", () => {
  // What the privacy manager stores for a site the user excludes.
  const excluded = [
    { type: MatchType.Wildcard, value: "*://example.test/*", immutable: false },
  ];

  it("matches the site over http and https on any path", () => {
    expect(match("https://example.test/", excluded)).toBe(true);
    expect(match("http://example.test/a/b?c=d", excluded)).toBe(true);
  });

  it("does not match lookalike domains", () => {
    expect(match("https://example.test.evil.test/", excluded)).toBe(false);
    expect(match("https://evilexample.test/", excluded)).toBe(false);
  });

  // ADR 0050: only the www subdomain is covered.
  it("matches the www subdomain of an excluded site", () => {
    expect(match("https://www.example.test/", excluded)).toBe(true);
    expect(match("https://WWW.example.test/a", excluded)).toBe(true);
  });

  it("matches the bare site when its www address was excluded", () => {
    const www = [
      {
        type: MatchType.Wildcard,
        value: "*://www.example.test/*",
        immutable: false,
      },
    ];
    expect(match("https://example.test/", www)).toBe(true);
  });

  it("does not match other subdomains or www lookalikes", () => {
    expect(match("https://mail.example.test/", excluded)).toBe(false);
    expect(match("https://www.example.test.evil.test/", excluded)).toBe(false);
    expect(match("https://wwwexample.test/", excluded)).toBe(false);
    expect(match("https://www.www.example.test/", excluded)).toBe(false);
  });

  it("matches nothing without filters", () => {
    expect(match("https://example.test/", [])).toBe(false);
  });

  it("matches exact and regex filters", () => {
    expect(
      match("https://example.test/a", [
        {
          type: MatchType.Exact,
          value: "https://example.test/a",
          immutable: true,
        },
      ]),
    ).toBe(true);
    expect(
      match("https://example.test/b", [
        {
          type: MatchType.Exact,
          value: "https://example.test/a",
          immutable: true,
        },
      ]),
    ).toBe(false);
    expect(
      match("https://example.test/a", [
        {
          type: MatchType.Regex,
          value: "^https://example\\.test/",
          immutable: true,
        },
      ]),
    ).toBe(true);
  });
});

describe("built-in excluded addresses", () => {
  it.each([
    "chrome://settings/",
    "file:///synthetic/file.txt",
    "http://localhost:3000/",
    "http://127.0.0.1/",
    "https://192.168.0.10/admin",
    "https://login.yahoo.com/account",
  ])("excludes %s", (url) => {
    expect(match(url, InitialFilters)).toBe(true);
  });

  it("excludes an IPv6 address", () => {
    expect(match(new URL("http://[::1]:8080/").href, InitialFilters)).toBe(
      true,
    );
  });

  it("does not exclude an ordinary site", () => {
    expect(match("https://shop.example.test/item", InitialFilters)).toBe(false);
  });
});
