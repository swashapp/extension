import { describe, expect, it } from "vitest";

import {
  getSessionValue,
  updateSessionValue,
} from "@/core/storage/session-store";

describe("session updates", () => {
  // Listeners for different tabs update the same session map at once.
  it("do not lose concurrent writes to one key", async () => {
    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        updateSessionValue<Record<string, number>>("swash_map", {}, (map) => ({
          ...map,
          [i]: i,
        })),
      ),
    );

    const map = await getSessionValue<Record<string, number>>("swash_map", {});
    expect(Object.keys(map)).toHaveLength(20);
  });

  it("leave the value alone when the updater returns nothing", async () => {
    await updateSessionValue("swash_keep", 1, () => 2);
    await updateSessionValue("swash_keep", 0, () => undefined);

    expect(await getSessionValue("swash_keep", 0)).toBe(2);
  });
});
