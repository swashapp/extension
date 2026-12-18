import { describe, expect, it } from "vitest";

import { CloudServices } from "@/enums/cloud.enum";

import { route } from "../fakes/network";

import { install } from "./helpers";

const providers = [
  [CloudServices.GOOGLE_DRIVE, "/drive/v3/files/synthetic"],
  [CloudServices.DROPBOX, "/2/files/download"],
] as const;

const uploads = [
  [CloudServices.GOOGLE_DRIVE, "/upload/drive/v3/files"],
  [CloudServices.DROPBOX, "/2/files/upload"],
] as const;

describe("cloud backup downloads", () => {
  it.each(providers)("downloads a backup from %s", async (provider, path) => {
    await install();
    const app = await (await import("@/core/runtime")).getHelpers();
    await app.cache.setSession(provider, "synthetic-token", 60000);
    route(path, () => new Response("synthetic backup", { status: 200 }));
    await expect(app.cloud.downloadFile(provider, "synthetic")).resolves.toBe(
      "synthetic backup",
    );
  });

  it.each(providers)(
    "rejects an unauthorized backup download from %s",
    async (provider, path) => {
      await install();
      const app = await (await import("@/core/runtime")).getHelpers();
      await app.cache.setSession(provider, "synthetic-token", 60000);
      route(path, () => new Response("unauthorized", { status: 401 }));
      await expect(
        app.cloud.downloadFile(provider, "synthetic"),
      ).rejects.toThrow();
    },
  );
});

describe("cloud backup uploads", () => {
  it.each(uploads)("uploads a backup to %s", async (provider, path) => {
    await install();
    const app = await (await import("@/core/runtime")).getHelpers();
    await app.cache.setSession(provider, "synthetic-token", 60000);
    route(path, () => new Response("{}", { status: 200 }));
    await expect(app.backup.uploadToCloud(provider)).resolves.toBeUndefined();
  });

  it.each(uploads)(
    "rejects an unauthorized backup upload to %s",
    async (provider, path) => {
      await install();
      const app = await (await import("@/core/runtime")).getHelpers();
      await app.cache.setSession(provider, "synthetic-token", 60000);
      route(path, () => new Response("{}", { status: 401 }));
      await expect(app.backup.uploadToCloud(provider)).rejects.toThrow();
    },
  );
});

describe("expired cloud sessions", () => {
  it.each(providers)(
    "drops the %s session after an unauthorized reply",
    async (provider, path) => {
      await install();
      const app = await (await import("@/core/runtime")).getHelpers();
      await app.cache.setSession(provider, "synthetic-token", 60000);
      route(path, () => new Response("unauthorized", { status: 401 }));
      await expect(
        app.cloud.downloadFile(provider, "synthetic"),
      ).rejects.toThrow();
      expect(app.cache.getSession(provider)).toBeUndefined();
    },
  );

  it.each(providers)(
    "keeps the %s session after a server error",
    async (provider, path) => {
      await install();
      const app = await (await import("@/core/runtime")).getHelpers();
      await app.cache.setSession(provider, "synthetic-token", 60000);
      route(path, () => new Response("busy", { status: 429 }));
      await expect(
        app.cloud.downloadFile(provider, "synthetic"),
      ).rejects.toThrow();
      expect(app.cache.getSession(provider)).toBe("synthetic-token");
    },
  );
});
