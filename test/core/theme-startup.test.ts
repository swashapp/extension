import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const root = resolve(__dirname, "../..");
const script = readFileSync(resolve(root, "public/theme-init.js"), "utf8");

describe("theme before the first render", () => {
  it.each([
    ["light", true, "light"],
    ["dark", false, "dark"],
    ["light", false, "light"],
    ["dark", true, "dark"],
    [null, true, "dark"],
    [null, false, "light"],
    ["invalid", true, "dark"],
  ])("uses saved %s with system dark=%s", (stored, dark, expected) => {
    const setAttribute = vi.fn();
    runInNewContext(script, {
      localStorage: { getItem: () => stored },
      window: { matchMedia: () => ({ matches: dark }) },
      document: { documentElement: { setAttribute } },
      console,
    });
    expect(setAttribute).toHaveBeenCalledWith("data-theme", expected);
  });

  it.each(["dashboard", "popup", "new-tab"])(
    "loads theme setup in the %s head",
    (page) => {
      const html = readFileSync(resolve(root, `src/ui/${page}.html`), "utf8");
      expect(html.indexOf('src="/theme-init.js"')).toBeGreaterThan(
        html.indexOf("<head>"),
      );
      expect(html.indexOf('src="/theme-init.js"')).toBeLessThan(
        html.indexOf("</head>"),
      );
      expect(html).toMatch(/<script src="\/theme-init\.js"><\/script>/);
    },
  );
});
