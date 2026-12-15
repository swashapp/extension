/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import { InitialConfiguration } from "@/core/data/initial-configuration";
import { ContentHandler } from "@/core/handlers/content.handler";
import { ObjectType } from "@/enums/object.enum";
import { MatchType } from "@/enums/pattern.enum";
import { PlatformOS } from "@/enums/platform.enum";
import { matchesWebRequestFilter, wildcard } from "@/utils/pattern.util";

// Every module the extension ships, flattened as `category/name`.
const modules = Object.entries(InitialConfiguration.modules).flatMap(
  ([category, list]) =>
    Object.entries(list as Record<string, any>).map(
      ([name, module]) => [`${category}/${name}`, module] as [string, any],
    ),
);

// Item lists of a handler section: direct `items`, or every platform list.
function itemsOf(section: any): any[] {
  if (!section) return [];
  if (section.items) return section.items;
  return [...(section.desktop ?? []), ...(section.mobile ?? [])];
}

function each(handler: string) {
  return modules.flatMap(([name, module]) =>
    itemsOf(module[handler]).map((item) => [name, item] as [string, any]),
  );
}

// Chrome's match-pattern grammar for webRequest filters.
const MATCH_PATTERN =
  /^(<all_urls>|(\*|https?|wss?|ftp|file):\/\/(\*|(\*\.)?[^/*]+)\/.*)$/;

// Schema types the privacy policy knows; others pass through unchanged.
const PRIVACY_TYPES = new Set<string>([
  ...Object.values(ObjectType),
  "number",
  "boolean",
]);

const swashPages = [
  "https://swashapp.io/",
  "https://app.swashapp.io/user/wallet",
  "chrome-extension://synthetic-id/ui/dashboard.html",
];

describe("module definitions", () => {
  it("ship at least one module in every category", () => {
    expect(modules.length).toBeGreaterThan(0);
    for (const list of Object.values(InitialConfiguration.modules))
      expect(Object.keys(list as object).length).toBeGreaterThan(0);
  });

  it.each(modules)(
    "%s has a description and privacy and anonymity levels from 0 to 3",
    (_, module) => {
      expect(module.description).toEqual(expect.any(String));
      expect(typeof module.is_enabled).toBe("boolean");
      for (const level of [module.privacy_level, module.anonymity_level]) {
        expect(Number.isInteger(level)).toBe(true);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(3);
      }
    },
  );

  it.each(modules.filter(([, m]) => m.content?.mapping || m.ads?.mapping))(
    "%s maps every platform to desktop or mobile items",
    (_, module) => {
      for (const section of [module.content, module.ads]) {
        if (!section?.mapping) continue;
        for (const os of Object.values(PlatformOS))
          expect(["desktop", "mobile"], os).toContain(section.mapping[os]);
        expect(
          Array.isArray(section.desktop) || Array.isArray(section.mobile),
        ).toBe(true);
      }
    },
  );

  it.each(modules)(
    "%s names each collector once per handler, so messages identify it",
    (_, module) => {
      // Content items share a name across page variants on purpose.
      for (const handler of ["browsing", "ajax"]) {
        const section = module[handler];
        if (!section) continue;
        const lists = section.items
          ? [section.items]
          : [section.desktop ?? [], section.mobile ?? []];
        for (const list of lists) {
          const names = list.map((item: any) => item.name);
          expect(names, handler).toEqual([...new Set(names)]);
        }
      }
    },
  );

  it.each(modules)(
    "%s uses valid Chrome match patterns in its request filters",
    (_, module) => {
      const filters = [
        module.browsing?.filter,
        module.ajax?.filter,
        ...itemsOf(module.browsing).map((item) => item.filter),
        ...itemsOf(module.ajax).map((item) => item.filter),
      ];
      for (const filter of filters)
        for (const url of filter?.urls ?? [])
          expect(url, "filter url").toMatch(MATCH_PATTERN);
    },
  );
});

describe("browsing collectors", () => {
  const patterns = each("browsing").flatMap(([name, item]) =>
    (item.patterns ?? [])
      .filter((p: any) => p.url_pattern !== undefined)
      .map((p: any) => [`${name}/${item.name}`, p] as [string, any]),
  );

  it("define request patterns to check", () => {
    expect(patterns.length).toBeGreaterThan(0);
  });

  it.each(patterns)(
    "%s has a known match type and a usable URL pattern",
    (_, pattern) => {
      expect(Object.values(MatchType)).toContain(pattern.pattern_type);
      expect(pattern.url_pattern).not.toBe("");
      if (pattern.pattern_type === MatchType.Regex)
        expect(() => new RegExp(pattern.url_pattern)).not.toThrow();
    },
  );

  it.each(patterns)(
    "%s reads each parameter from a source it can reach",
    (_, pattern) => {
      for (const param of pattern.param) {
        expect(["regex", "form", "query", "link", "referrer"]).toContain(
          param.type,
        );
        expect(param.name).toEqual(expect.any(String));
        if (param.type === "query" || param.type === "form")
          expect(param.key, `${param.name} key`).toEqual(expect.any(String));
        if (param.type === "link")
          expect(["href", "origin", "hostname"]).toContain(param.key);
        // A regex group exists only when the pattern itself is a regex.
        if (param.type === "regex")
          expect(pattern.pattern_type, param.name).toBe(MatchType.Regex);
      }
    },
  );

  it.each(patterns)(
    "%s gives every collected value a schema the privacy policy knows",
    (_, pattern) => {
      const names = new Set(pattern.param.map((p: any) => p.name));
      for (const name of names)
        expect(
          pattern.schems.map((s: any) => s.jpath),
          `schema for ${String(name)}`,
        ).toContain(`$.${String(name)}`);
      for (const schem of pattern.schems)
        expect(PRIVACY_TYPES.has(schem.type), schem.jpath).toBe(true);
    },
  );
});

describe("content collectors", () => {
  const items = each("content").filter(([, item]) => item.type === "event");

  it("define page collectors to check", () => {
    expect(items.length).toBeGreaterThan(0);
  });

  it.each(items)(
    "%s listens to named events and reads typed properties",
    (name, item) => {
      expect(item.events.length, name).toBeGreaterThan(0);
      for (const event of item.events) {
        expect(event.event_name).toEqual(expect.any(String));
        expect(event.selector).toEqual(expect.any(String));
      }
      for (const object of item.objects) {
        expect(typeof object.selector).toBe("string");
        expect(object.properties.length).toBeGreaterThan(0);
        for (const prop of object.properties) {
          expect(prop.name).toEqual(expect.any(String));
          expect(PRIVACY_TYPES.has(prop.type), prop.name).toBe(true);
          expect(
            prop.property !== undefined || prop.function !== undefined,
            `${prop.name} reads a property or calls a function`,
          ).toBe(true);
        }
      }
    },
  );

  // `wildcard` escapes everything but `*`, so regex syntax never matches.
  it.each(modules)(
    "%s writes page patterns as wildcards, without regex syntax",
    (_, module) => {
      const patterns = ["content", "ads", "ajax"].flatMap((handler) => [
        ...(module[handler]?.url_matches ?? []),
        ...itemsOf(module[handler]).map((item) => item.url_match),
      ]);
      for (const pattern of patterns.filter(Boolean))
        expect(pattern).not.toMatch(/[\^$()[\]|+]/);
    },
  );
});

describe("module matching on real addresses", () => {
  const content = () =>
    new ContentHandler(
      structuredClone(InitialConfiguration.modules),
      PlatformOS.MAC,
    );

  it.each([
    ["https://www.google.com/search?q=synthetic", "google"],
    ["https://www.amazon.com/s?k=synthetic", "amazon"],
    ["https://www.bing.com/search?q=synthetic", "bing"],
    ["https://www.youtube.com/watch?v=synthetic", "youtube"],
  ])("runs the %s page collectors of %s once", async (url, name) => {
    const found = await content().getModules(url);
    const named = found.filter((module) => module.name === name);
    expect(named).toHaveLength(1);
    expect(named[0].items.length).toBeGreaterThan(0);
    for (const item of named[0].items)
      expect(wildcard(url, item.url_match)).toBe(true);
  });

  it("returns each module at most once for any page", async () => {
    const handler = content();
    const urls = modules.flatMap(([, module]) =>
      (module.content?.url_matches ?? []).map((match: string) =>
        match.replace(/^\*/, "https").replace(/\*/g, "synthetic"),
      ),
    );
    for (const url of urls) {
      const names = (await handler.getModules(url)).map(
        (m) => `${m.category}/${m.name}`,
      );
      expect(names, url).toEqual([...new Set(names)]);
    }
  });

  it("collects Google searches only for the Google search module", () => {
    const url = "https://www.google.de/search?q=synthetic";
    const matched = each("browsing")
      .filter(([, item]) => item.hook === "webRequest" && item.patterns)
      .filter(([name, item]) => {
        const module = modules.find(([n]) => n === name)![1];
        return (
          matchesWebRequestFilter(
            url,
            "main_frame",
            item.filter ?? module.browsing.filter,
          ) &&
          item.patterns.some((p: any) =>
            p.pattern_type === MatchType.Regex
              ? new RegExp(p.url_pattern).test(url)
              : wildcard(url, p.url_pattern),
          )
        );
      })
      .map(([name]) => name);
    expect(matched).toContain("Search/google");
    expect(matched.filter((n) => n.startsWith("Search/"))).toEqual([
      "Search/google",
    ]);
  });

  it("runs the BBC sport collector on a BBC sport article", async () => {
    const url = "https://www.bbc.com/sport/football/articles/synthetic";
    const bbc = (await content().getModules(url)).find(
      (module) => module.name === "bbc",
    );
    expect(bbc?.items.map((item) => item.name)).toContain("bbcsportdetail");
  });

  it.each(swashPages)(
    "no browsing filter outside general surfing matches %s",
    (url) => {
      for (const [name, module] of modules) {
        if (name.startsWith("General/")) continue;
        // Ajax filters apply only to a recording tab of the module's site.
        for (const filter of [module.browsing?.filter])
          expect(
            filter?.urls?.length
              ? matchesWebRequestFilter(url, "main_frame", filter)
              : false,
            name,
          ).toBe(false);
      }
    },
  );
});
