/* eslint-disable @typescript-eslint/no-explicit-any */
import { Wallet } from "ethers";
import { describe, expect, it, vi } from "vitest";

import { AdsApi } from "@/core/data/apis/ads.api";
import { AcceptedAuth } from "@/enums/api.enum";
import { OfferStatus } from "@/enums/history.enum";
import { CacheStorage, TimeBasedCache } from "@/types/storage/cache.type";

import { runtime } from "../fakes/browser";
import { json, requests, route } from "../fakes/network";
import { restartWorker } from "../fakes/worker";

import { fakeSwashApi, finishOnboarding, install, settle } from "./helpers";

const success = (data: unknown) => json({ status: "success", data });

async function helpers() {
  return (await import("@/core/runtime")).getHelpers();
}

async function installed() {
  fakeSwashApi();
  await install();
  return helpers();
}

// Records the Authorization header of every call to `path`.
function recordAuth(path: string, reply: () => Response): string[] {
  const seen: string[] = [];
  route(path, (_, init) => {
    seen.push((init.headers as Record<string, string>).Authorization);
    return reply();
  });
  return seen;
}

// The compressed public key an EWT token was signed for.
function tokenKey(header: string): string {
  const [type, token] = header.split(" ");
  expect(type).toBe(AcceptedAuth.EWT);
  const payload = token.split(".")[1];
  return JSON.parse(Buffer.from(payload, "base64url").toString()).public_key;
}

function callsTo(path: string) {
  return requests.filter((request) => request.url.includes(path));
}

const OFFERS = "/earn/v1/auth/earner/offers";
const HISTORY = "/earn/v1/auth/earner/history";
const OFFER_URL = "/earn/v1/auth/offer/url";

describe("earn service", () => {
  it("asks for offers with a token signed by the member's wallet", async () => {
    const app = await installed();
    const auth = recordAuth(OFFERS, () => success([{ id: "offer-1" }]));
    await expect(app.earn.getOffers()).resolves.toEqual([{ id: "offer-1" }]);
    expect(auth).toHaveLength(1);
    expect(tokenKey(auth[0])).toBe(
      (await app.wallet.getSigner()).signingKey.compressedPublicKey,
    );
  });

  it("serves offers from the cache for three minutes, then asks again", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const app = await installed();
    route(OFFERS, () => success([{ id: "offer-1" }]));
    await app.earn.getOffers();
    vi.setSystemTime(Date.now() + 170_000);
    await app.earn.getOffers();
    expect(callsTo(OFFERS)).toHaveLength(1);
    vi.setSystemTime(Date.now() + 20_000);
    await app.earn.getOffers();
    expect(callsTo(OFFERS)).toHaveLength(2);
  });

  it("asks for offers once when two pages ask at the same time", async () => {
    const app = await installed();
    route(OFFERS, () => success([{ id: "offer-1" }]));
    await Promise.all([app.earn.getOffers(), app.earn.getOffers()]);
    expect(callsTo(OFFERS)).toHaveLength(1);
  });

  it.each([
    ["a server error", () => new Response("down", { status: 500 })],
    [
      "an unauthorized reply",
      () => json({ status: "error", message: "synthetic denial" }, 401),
    ],
    ["a body that is not JSON", () => new Response("<html>", { status: 200 })],
  ])("rejects %s and asks again next time", async (_, reply) => {
    const app = await installed();
    route(OFFERS, reply);
    await expect(app.earn.getOffers()).rejects.toThrow();
    route(OFFERS, () => success([{ id: "offer-1" }]));
    await expect(app.earn.getOffers()).resolves.toEqual([{ id: "offer-1" }]);
    expect(callsTo(OFFERS)).toHaveLength(2);
  });

  it("passes the error message of an unauthorized reply on", async () => {
    const app = await installed();
    route(OFFERS, () =>
      json({ status: "error", message: "synthetic denial" }, 401),
    );
    await expect(app.earn.getOffers()).rejects.toThrow("synthetic denial");
  });

  it("sends the provider and offer as query parameters", async () => {
    const app = await installed();
    route(OFFER_URL, () => success("https://offers.example.test/1"));
    await expect(
      app.earn.getOfferUrl("synthetic-provider", "offer-1"),
    ).resolves.toBe("https://offers.example.test/1");
    const url = new URL(callsTo(OFFER_URL)[0].url);
    expect(url.searchParams.get("provider")).toBe("synthetic-provider");
    expect(url.searchParams.get("offerId")).toBe("offer-1");
  });

  it("keeps each history page apart in the cache", async () => {
    const app = await installed();
    route(HISTORY, (url) => {
      const page = new URL(url).searchParams.get("page");
      return success({ list: [{ offerName: `page-${page}` }], total: 2 });
    });
    const first = await app.earn.getEarnHistory({ page: 1, size: 1 });
    const second = await app.earn.getEarnHistory({ page: 2, size: 1 });
    expect(first.data[0].offerName).toBe("page-1");
    expect(second.data[0].offerName).toBe("page-2");
  });

  it("asks for every status when all are shown and formats each row", async () => {
    const app = await installed();
    route(HISTORY, () =>
      success({
        list: [
          {
            createDate: "2026-01-02T03:04:05Z",
            provider: "synthetic-provider",
            offerName: "Synthetic offer",
            amount: "1.234567",
            status: OfferStatus.PAID,
          },
        ],
        total: 1,
      }),
    );
    const result = await app.earn.getHistory(OfferStatus.ALL, 1, 10);
    const url = new URL(callsTo(HISTORY)[0].url);
    expect(url.searchParams.has("status")).toBe(false);
    expect(result.total).toBe(1);
    expect(result.data[0]).toMatchObject({
      provider: "synthetic-provider",
      offer: "Synthetic offer",
      amount: "1.2345",
      status: OfferStatus.PAID,
    });
    expect(result.data[0].date).toMatch(/^2026\/01\/0[12] /);
  });

  it("asks only for the chosen status", async () => {
    const app = await installed();
    route(HISTORY, () => success({ list: [], total: 0 }));
    await app.earn.getHistory(OfferStatus.PENDING, 1, 10);
    const url = new URL(callsTo(HISTORY)[0].url);
    expect(url.searchParams.get("status")).toBe(OfferStatus.PENDING);
  });
});

describe("ad slots", () => {
  it("gives no slot before onboarding is finished", async () => {
    const app = await installed();
    await expect(app.ads.getAdSlot(300, 600)).resolves.toEqual({
      id: "",
      uuid: undefined,
    });
  });

  it("gives the default slot without asking the ad server when it is off", async () => {
    const app = await installed();
    await finishOnboarding();
    const before = requests.length;
    await expect(app.ads.getAdSlot(300, 600)).resolves.toEqual({
      id: "0x000",
      uuid: "0x000",
    });
    expect(requests.slice(before)).toEqual([]);
  });

  // The shipped config turns the ad server off, so build the service with
  // a config that turns it on.
  async function adServer() {
    const { AdsService } = await import("@/core/services/ads.service");
    const address = Wallet.createRandom().address;
    const service = new AdsService({
      configs: { get: () => ({ ads: { ...AdsApi, use_ad_server: true } }) },
      coordinator: { subscribe: () => undefined, isReady: () => true },
      wallet: { getAddress: () => address },
    } as any);
    return { service, address };
  }

  it("registers the wallet and picks the zone for the requested size", async () => {
    const { service, address } = await adServer();
    route("/auth/foreign/register", () =>
      json({
        foreignId: "synthetic-foreign",
        zones: [
          { name: "300x250", uuid: "zone-small" },
          { name: "300x600", uuid: "zone-tall" },
        ],
      }),
    );
    await expect(service.getAdSlot(300, 600)).resolves.toEqual({
      id: "synthetic-foreign",
      uuid: "zone-tall",
    });
    expect(callsTo("/auth/foreign/register")[0]).toMatchObject({
      method: "POST",
      body: { address },
    });
  });

  it("rejects when the ad server refuses the registration", async () => {
    const { service } = await adServer();
    route("/auth/foreign/register", () => json({}, 403));
    await expect(service.getAdSlot(300, 600)).rejects.toThrow(
      /failed to send web request to the ad server/i,
    );
  });
});

describe("new-tab images", () => {
  // Node has no FileReader; this one reads a Blob as a data URL.
  class DataUrlReader {
    result: string | null = null;
    onloadend: (() => void) | null = null;
    onerror: ((error: unknown) => void) | null = null;
    readAsDataURL(blob: Blob) {
      blob.arrayBuffer().then((buffer) => {
        this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString("base64")}`;
        this.onloadend?.();
      }, this.onerror);
    }
  }

  // Later lists get new ids, as Unsplash's random photos do; a repeated id
  // would hit the table's primary key.
  function unsplash(ids: string[], broken: string[] = []) {
    const listed: string[] = [];
    route("/photos/random", (url) => {
      listed.push(url);
      const batch =
        listed.length === 1 ? ids : ids.map((id) => `${id}-${listed.length}`);
      return json(
        batch.map((id) => ({
          urls: { raw: `https://images.example.test/${id}` },
          user: {
            name: `Author ${id}`,
            links: { html: `https://people.example.test/${id}` },
          },
          links: { html: `https://photos.example.test/${id}` },
        })),
      );
    });
    route("images.example.test", (url) => {
      const id = new URL(url).pathname.slice(1);
      if (broken.includes(id)) return new Response(null, { status: 404 });
      return new Response(new Blob([id], { type: "image/webp" }));
    });
    return listed;
  }

  async function withReader() {
    vi.stubGlobal("FileReader", DataUrlReader);
    return installed();
  }

  it("fetches one fresh image when none is stored and shows it with its credit", async () => {
    const app = await withReader();
    const listed = unsplash(["photo-1"]);
    const image = await app.image.getImageForDisplay();
    expect(new URL(listed[0]).searchParams.get("count")).toBe("1");
    expect(image).toBeDefined();
    const url = new URL(image!.url);
    expect(url.origin + url.pathname).toBe(
      "https://images.example.test/photo-1",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "60",
      w: "1920",
      fm: "webp",
    });
    expect(image!.blob).toBe(
      `data:image/webp;base64,${Buffer.from("photo-1").toString("base64")}`,
    );
    expect(image!.copyright).toEqual({
      user: "Author photo-1",
      profile: "https://people.example.test/photo-1",
      link: "https://photos.example.test/photo-1",
    });
  });

  it("shows each stored image once", async () => {
    const app = await withReader();
    unsplash(["photo-1"]);
    await app.image.getImageForDisplay();
    await settle(100);
    unsplash(["photo-2", "photo-3", "photo-4"]);
    const shown: string[] = [];
    for (let i = 0; i < 3; i++) {
      const image = await app.image.getImageForDisplay();
      if (image) shown.push(new URL(image.url).pathname);
      await settle(100);
    }
    expect(shown.length).toBeGreaterThan(0);
    expect(shown).toEqual([...new Set(shown)]);
  });

  it("does not show an image again when a load that began earlier returns it", async () => {
    const app = await withReader();
    unsplash(["photo-1", "photo-2"]);
    await app.image.fetchAndStoreImages();
    unsplash([]);
    // Holds the background load that the first image starts.
    const { connection } = app.image as any;
    const select = connection.select.bind(connection);
    let release = () => {};
    let loaded = false;
    await app.image.getImageForDisplay();
    vi.spyOn(connection, "select").mockImplementationOnce(async (query) => {
      const images = await select(query);
      loaded = true;
      await new Promise<void>((resolve) => (release = resolve));
      return images;
    });
    await vi.waitFor(() => expect(loaded).toBe(true));
    const second = await app.image.getImageForDisplay();
    release();
    await settle(1);
    const third = await app.image.getImageForDisplay();
    expect(second).toBeDefined();
    expect(third?.url).not.toBe(second!.url);
  });

  it("shows nothing, without failing, when Unsplash is down", async () => {
    const app = await withReader();
    route("/photos/random", () => new Response(null, { status: 503 }));
    await expect(app.image.getImageForDisplay()).resolves.toBeUndefined();
  });

  it("keeps the images that downloaded when one of them fails", async () => {
    const app = await withReader();
    unsplash(["photo-1", "photo-2"], ["photo-1"]);
    await app.image.fetchAndStoreImages();
    const image = await app.image.getImageForDisplay();
    expect(new URL(image!.url).pathname).toBe("/photo-2");
  });
});

describe("cache", () => {
  it("keeps a value until its time runs out, then fetches it again", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const app = await installed();
    const load = vi.fn(async () => "fresh");
    await app.cache.pull("synthetic", { ttl: 1_000 }, load);
    vi.setSystemTime(Date.now() + 900);
    await app.cache.pull("synthetic", { ttl: 1_000 }, load);
    expect(load).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 200);
    await app.cache.pull("synthetic", { ttl: 1_000 }, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("stores nothing when loading the value fails", async () => {
    const app = await installed();
    await expect(
      app.cache.pull("synthetic", { ttl: 60_000 }, async () => {
        throw new Error("synthetic failure");
      }),
    ).rejects.toThrow("synthetic failure");
    const load = vi.fn(async () => "fresh");
    await expect(
      app.cache.pull("synthetic", { ttl: 60_000 }, load),
    ).resolves.toBe("fresh");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("expires a value with a cron time at the next run", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0));
    const cached = new TimeBasedCache("value", "0 0 * * *");
    vi.setSystemTime(new Date(2026, 0, 1, 23, 59));
    expect(cached.isExpired).toBe(false);
    vi.setSystemTime(new Date(2026, 0, 2, 0, 1));
    expect(cached.isExpired).toBe(true);
  });

  it("expires a value with an unreadable cron time after 30 seconds", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0));
    const cached = new TimeBasedCache("value", "not a cron time");
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0, 29));
    expect(cached.isExpired).toBe(false);
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0, 31));
    expect(cached.isExpired).toBe(true);
  });

  it("keeps values and their expiry across a worker restart", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const app = await installed();
    await app.cache.setData("synthetic", "kept", { ttl: 1_000 });
    await restartWorker();
    const restarted = await helpers();
    const load = vi.fn(async () => "fresh");
    await expect(
      restarted.cache.pull("synthetic", { ttl: 1_000 }, load),
    ).resolves.toBe("kept");
    vi.setSystemTime(Date.now() + 1_100);
    await expect(
      restarted.cache.pull("synthetic", { ttl: 1_000 }, load),
    ).resolves.toBe("fresh");
  });

  it("drops only volatile values when the browser starts", async () => {
    const app = await installed();
    await app.cache.setData("synthetic-volatile", "gone", {
      ttl: 60_000,
      volatile: true,
    });
    await app.cache.setData("synthetic-kept", "kept", { ttl: 60_000 });
    await runtime.onStartup.dispatch();
    await settle();
    // The async helper type drops the key of `get`, so name the entry type.
    const data = (await app.cache.get("data")) as CacheStorage["data"];
    expect(data["synthetic-volatile"]).toBeUndefined();
    expect(data["synthetic-kept"].value).toBe("kept");
  });

  it("ignores a device key that is not a UUID", async () => {
    const app = await installed();
    const key = app.cache.get("device_key");
    await app.cache.setDeviceKey("not-a-uuid");
    expect(app.cache.get("device_key")).toBe(key);
  });

  it("refuses a new device key after onboarding", async () => {
    const app = await installed();
    await finishOnboarding();
    await expect(app.cache.setDeviceKey(crypto.randomUUID())).rejects.toThrow(
      /device key cannot be changed/i,
    );
  });

  it("drops the session token when the device key changes", async () => {
    const app = await installed();
    route(OFFER_URL, () => success("https://offers.example.test/1"));
    await app.earn.getOfferUrl("synthetic-provider", "offer-1");
    expect(app.cache.getSession(AcceptedAuth.EWT)).toBeDefined();
    await app.cache.setDeviceKey(crypto.randomUUID());
    expect(app.cache.getSession(AcceptedAuth.EWT)).toBeUndefined();
  });

  it("signs the next call with a restored wallet, not a token kept for the old one", async () => {
    const app = await installed();
    const auth = recordAuth(OFFER_URL, () =>
      success("https://offers.example.test/1"),
    );
    await app.earn.getOfferUrl("synthetic-provider", "offer-1");
    const restored = Wallet.createRandom();
    await app.restore.withPrivateKey(restored.privateKey);
    expect(app.wallet.getAddress()).toBe(restored.address);
    await app.earn.getOfferUrl("synthetic-provider", "offer-1");
    expect(tokenKey(auth[1])).toBe(restored.signingKey.compressedPublicKey);
  });
});
