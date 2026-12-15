import { describe, expect, it, vi } from "vitest";

import { downloads } from "../fakes/browser";

import { install } from "./helpers";

const KEY = `0x${"1".repeat(64)}`;

async function helpers() {
  await install();
  return (await import("@/core/runtime")).getHelpers();
}

describe("backup and recovery", () => {
  it("downloads a backup that restores the wallet and settings", async () => {
    const app = await helpers();
    await app.restore.withPrivateKey(KEY);
    const privacy = await app.privacy.getAll();
    const preferences = await app.preferences.getAll();
    let file: Blob | undefined;
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      file = blob as Blob;
      return "blob:synthetic";
    });
    const download = vi.spyOn(downloads, "download");
    await app.backup.download();
    expect(download).toHaveBeenCalledWith(
      expect.objectContaining({ url: "blob:synthetic", saveAs: true }),
    );
    const backup = await file!.text();
    await app.restore.withPrivateKey(`0x${"2".repeat(64)}`);
    await app.privacy.setAll({ ...privacy, masks: ["synthetic"] });
    await app.preferences.setAll({ ...preferences, delay: 12345 });
    await app.restore.fromBackup(backup);
    expect(app.wallet.get()).toBe(KEY);
    expect(app.privacy.getAll()).toEqual(privacy);
    expect(app.preferences.getAll()).toEqual(preferences);
  });

  it.each(["not json", JSON.stringify({ version: 1, wallet: "invalid" })])(
    "rejects malformed backup without changing the wallet",
    async (backup) => {
      const app = await helpers();
      const original = app.wallet.get();
      await expect(app.restore.fromBackup(backup)).rejects.toThrow();
      expect(app.wallet.get()).toBe(original);
    },
  );

  it.each([
    {
      configs: { version: "1.0.8", salt: "synthetic", encryptedWallet: "old" },
    },
    {
      configs: { version: "1.0.9", salt: "synthetic" },
      profile: { encryptedWallet: "new" },
    },
  ])("passes legacy backup fields to wallet recovery", async (backup) => {
    const app = await helpers();
    const assign = vi.spyOn(app.wallet, "assign").mockResolvedValue();
    await app.restore.fromBackup(JSON.stringify(backup));
    expect(assign).toHaveBeenCalledWith({
      encrypted: {
        data: "profile" in backup ? "new" : "old",
        password: "synthetic",
      },
    });
  });

  it("preserves the wallet when restoring privacy settings fails", async () => {
    const app = await helpers();
    const original = app.wallet.get();
    vi.spyOn(app.privacy, "setAll").mockRejectedValue(
      new Error("storage failed"),
    );
    await expect(
      app.restore.fromBackup(
        JSON.stringify({
          version: 1,
          wallet: KEY,
          privacy: app.privacy.getAll(),
        }),
      ),
    ).rejects.toThrow("storage failed");
    expect(app.wallet.get() === original).toBe(true);
  });

  it("preserves wallet and privacy settings when restoring preferences fails", async () => {
    const app = await helpers();
    const original = app.wallet.get();
    const privacy = await app.privacy.getAll();
    vi.spyOn(app.preferences, "setAll").mockRejectedValue(
      new Error("storage failed"),
    );
    await expect(
      app.restore.fromBackup(
        JSON.stringify({
          version: 1,
          wallet: KEY,
          privacy: { ...privacy, masks: ["synthetic"] },
          preferences: { extension: app.preferences.getAll() },
        }),
      ),
    ).rejects.toThrow("storage failed");
    expect(
      app.wallet.get() === original &&
        JSON.stringify(app.privacy.getAll()) === JSON.stringify(privacy),
    ).toBe(true);
  });
});
