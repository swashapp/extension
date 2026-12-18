/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import { CloudServices } from "@/enums/cloud.enum";

import { json, requests, route } from "../fakes/network";

import { install } from "./helpers";

// cloud-backup.test.ts covers downloads and uploads through the services that
// call the providers. This covers listing backups and what each provider is
// sent.

async function cloud(provider: CloudServices) {
  await install();
  const app = await (await import("@/core/runtime")).getHelpers();
  await app.cache.setSession(provider, "synthetic-token", 60000);
  return app;
}

const headersOf = (init: RequestInit) => new Headers(init.headers);

describe("Google Drive", () => {
  it("lists root files with the session token and formats sizes", async () => {
    const app = await cloud(CloudServices.GOOGLE_DRIVE);
    let sent: RequestInit = {};
    route("https://www.googleapis.com/drive/v3/files?", (_url, init) => {
      sent = init;
      return json({
        files: [
          {
            id: "synthetic-id",
            name: "synthetic.json",
            modifiedTime: "2026-01-01T00:00:00Z",
            size: "2048",
          },
          { id: "no-size", name: "empty.json", modifiedTime: "2026-01-02" },
        ],
      });
    });

    const files = await app.cloud.listFiles(CloudServices.GOOGLE_DRIVE);

    expect(files).toEqual([
      {
        id: "synthetic-id",
        name: "synthetic.json",
        modifiedTime: "2026-01-01T00:00:00Z",
        size: "2.00 KB",
      },
      {
        id: "no-size",
        name: "empty.json",
        modifiedTime: "2026-01-02",
        size: "Unknown",
      },
    ]);
    expect(sent.method).toBe("GET");
    expect(headersOf(sent).get("Authorization")).toBe("Bearer synthetic-token");
    const url = new URL(requests.at(-1)!.url);
    expect(url.origin).toBe("https://www.googleapis.com");
    expect(url.searchParams.get("q")).toBe("'root' in parents");
    expect(url.searchParams.get("pageSize")).toBe("1000");
  });

  it("returns no files when the listing has no files field", async () => {
    const app = await cloud(CloudServices.GOOGLE_DRIVE);
    route("https://www.googleapis.com/drive/v3/files?", () => json({}));

    await expect(
      app.cloud.listFiles(CloudServices.GOOGLE_DRIVE),
    ).resolves.toEqual([]);
  });

  it("sends the upload as multipart data with the session token", async () => {
    const app = await cloud(CloudServices.GOOGLE_DRIVE);
    let sent: RequestInit = {};
    route("/upload/drive/v3/files?uploadType=multipart", (_url, init) => {
      sent = init;
      return json({ id: "synthetic-id" });
    });

    await app.backup.uploadToCloud(CloudServices.GOOGLE_DRIVE);

    expect(sent.method).toBe("POST");
    expect(headersOf(sent).get("Authorization")).toBe("Bearer synthetic-token");
    expect(sent.body).toBeInstanceOf(FormData);
    const body = sent.body as FormData;
    const metadata = JSON.parse(await (body.get("metadata") as Blob).text());
    expect((body.get("file") as File).name).toBe(metadata.name);
  });

  it("downloads the named file as media", async () => {
    const app = await cloud(CloudServices.GOOGLE_DRIVE);
    let sent: RequestInit = {};
    route("/drive/v3/files/synthetic-id?alt=media", (_url, init) => {
      sent = init;
      return new Response("synthetic backup");
    });

    await expect(
      app.cloud.downloadFile(CloudServices.GOOGLE_DRIVE, "synthetic-id"),
    ).resolves.toBe("synthetic backup");
    expect(sent.method).toBe("GET");
    expect(headersOf(sent).get("Authorization")).toBe("Bearer synthetic-token");
  });
});

describe("Dropbox", () => {
  it("lists the app folder with the session token and formats sizes", async () => {
    const app = await cloud(CloudServices.DROPBOX);
    let sent: RequestInit = {};
    route("https://api.dropboxapi.com/2/files/list_folder", (_url, init) => {
      sent = init;
      return json({
        entries: [
          {
            id: "id:synthetic",
            name: "synthetic.json",
            client_modified: "2026-01-01T00:00:00Z",
            size: 1024,
          },
        ],
      });
    });

    const files = await app.cloud.listFiles(CloudServices.DROPBOX);

    expect(files).toEqual([
      {
        id: "id:synthetic",
        name: "synthetic.json",
        modifiedTime: "2026-01-01T00:00:00Z",
        size: "1.00 KB",
      },
    ]);
    expect(sent.method).toBe("POST");
    expect(headersOf(sent).get("Authorization")).toBe("Bearer synthetic-token");
    expect(requests.at(-1)!.body).toEqual({ path: "", limit: 1000 });
  });

  it("uploads without overwriting an existing file", async () => {
    const app = await cloud(CloudServices.DROPBOX);
    let sent: RequestInit = {};
    route("https://content.dropboxapi.com/2/files/upload", (_url, init) => {
      sent = init;
      return json({ id: "id:synthetic" });
    });

    await app.backup.uploadToCloud(CloudServices.DROPBOX);

    const headers = headersOf(sent);
    expect(headers.get("Authorization")).toBe("Bearer synthetic-token");
    const arg = JSON.parse(headers.get("Dropbox-API-Arg")!);
    expect(arg.mode).toBe("add");
    expect(arg.path).toMatch(/^\/[^/]+$/);
    expect(sent.body).toBeInstanceOf(File);
    expect(arg.path).toBe(`/${(sent.body as File).name}`);
  });

  it("downloads the file by the given path", async () => {
    const app = await cloud(CloudServices.DROPBOX);
    let sent: RequestInit = {};
    route("https://content.dropboxapi.com/2/files/download", (_url, init) => {
      sent = init;
      return new Response("synthetic backup");
    });

    await expect(
      app.cloud.downloadFile(CloudServices.DROPBOX, "id:synthetic"),
    ).resolves.toBe("synthetic backup");
    const headers = headersOf(sent);
    expect(headers.get("Authorization")).toBe("Bearer synthetic-token");
    expect(JSON.parse(headers.get("Dropbox-API-Arg")!)).toEqual({
      path: "id:synthetic",
    });
  });
});

describe("listing failures", () => {
  it.each([
    [CloudServices.GOOGLE_DRIVE, "https://www.googleapis.com/drive/v3/files?"],
    [CloudServices.DROPBOX, "https://api.dropboxapi.com/2/files/list_folder"],
  ])("rejects an unauthorized file listing from %s", async (provider, path) => {
    const app = await cloud(provider);
    route(path, () =>
      json({ error: { code: 401, message: "synthetic expired" } }, 401),
    );

    await expect(app.cloud.listFiles(provider)).rejects.toThrow();
  });

  it("rejects a download from an unknown provider without a request", async () => {
    const app = await cloud(CloudServices.DROPBOX);
    await expect(
      app.cloud.downloadFile("unknown" as CloudServices, "synthetic"),
    ).rejects.toThrow();
    expect(requests).toHaveLength(0);
  });
});
