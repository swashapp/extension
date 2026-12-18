import { describe, expect, it } from "vitest";
import { storage } from "webextension-polyfill";

import { InitialFilters } from "@/core/data/initial-filters";
import { MatchType } from "@/enums/pattern.enum";

import { restartWorker } from "../fakes/worker";

import { call, install } from "./helpers";

describe("built-in excluded addresses", () => {
  it("replaces outdated built-in filters on start and keeps the member's sites", async () => {
    await install();
    await call("privacy", "addFilter", "https://example.test/");
    const { privacy } = await storage.local.get("privacy");
    const outdated = {
      type: MatchType.Regex,
      value: "^outdated$",
      immutable: true,
    };
    await storage.local.set({
      privacy: {
        ...privacy,
        filters: [
          outdated,
          ...privacy.filters.filter(
            (filter: { immutable: boolean }) => !filter.immutable,
          ),
        ],
      },
    });

    await restartWorker();
    // Managers start on the first call after a restart.
    await call("privacy", "getFilters");

    const filters = (await storage.local.get("privacy")).privacy.filters;
    expect(filters.filter((f: { immutable: boolean }) => f.immutable)).toEqual(
      InitialFilters,
    );
    expect(filters).toContainEqual({
      type: MatchType.Wildcard,
      value: "*://example.test/*",
      immutable: false,
    });
  });
});

describe("concurrent preference changes", () => {
  it("keeps both favourite charities when they are added together", async () => {
    await install();
    await Promise.all([
      call("preferences", "addCharityToFavorite", "charity-one"),
      call("preferences", "addCharityToFavorite", "charity-two"),
    ]);
    expect(await call("preferences", "getFavoriteCharities")).toEqual([
      "charity-one",
      "charity-two",
    ]);
  });

  it("keeps both excluded sites when they are added together", async () => {
    await install();
    await Promise.all([
      call("privacy", "addFilter", "https://one.example.test/"),
      call("privacy", "addFilter", "https://two.example.test/"),
    ]);
    expect(await call("privacy", "getFilters")).toEqual(
      expect.arrayContaining([
        "*://one.example.test/*",
        "*://two.example.test/*",
      ]),
    );
  });
});
