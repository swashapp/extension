import { describe, expect, it, vi } from "vitest";

import {
  getSessionValue,
  updateSessionValue,
} from "@/core/storage/session-store";

import { storage } from "../fakes/browser";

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

  it("allows a later update after a session write fails", async () => {
    vi.spyOn(storage.session, "set").mockRejectedValueOnce(
      new Error("storage failed"),
    );
    await expect(updateSessionValue("swash_retry", 0, () => 1)).rejects.toThrow(
      "storage failed",
    );
    await expect(
      updateSessionValue("swash_retry", 0, (value) => value + 1),
    ).resolves.toBe(1);
    expect(await getSessionValue("swash_retry", 0)).toBe(1);
  });

  it("allows a later update after the updater throws", async () => {
    await expect(
      updateSessionValue("swash_throw", 0, () => {
        throw new Error("invalid update");
      }),
    ).rejects.toThrow("invalid update");
    await expect(updateSessionValue("swash_throw", 0, () => 2)).resolves.toBe(
      2,
    );
  });
});
