import { afterEach, describe, expect, it, vi } from "vitest";

import { alarms, storage } from "../fakes/browser";
import { route } from "../fakes/network";
import { restartWorker } from "../fakes/worker";

import {
  activate,
  call,
  fakeSwashApi,
  googleSearch,
  install,
  passTime,
  Published,
  queuedRows,
} from "./helpers";

// How the delayed queue treats a stream that refuses messages. A stream
// that refuses every message is broken, not the messages, so the queue must
// survive it; a message the stream rejects as malformed is dropped only once
// another message proves the stream works.

const DELAY = 10_000;
const FLUSH = 60_000;

afterEach(() => vi.useRealTimers());

async function queue(queries: string[], status: (query: string) => number) {
  vi.useFakeTimers({
    toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
  });
  const api = fakeSwashApi((body) => status(body.data.query));
  await install();
  await activate();
  await call("preferences", "set", "delay", DELAY);
  for (const [i, query] of queries.entries()) await googleSearch(query, i + 10);
  expect(await queuedRows()).toHaveLength(queries.length);
  await passTime(DELAY + 2 * FLUSH);
  return api;
}

const sent = (api: { published: Published[] }) =>
  api.published.map((p) => p.body.data.query);

describe("delayed queue against a refusing stream", { timeout: 60_000 }, () => {
  it("keeps every row when the stream answers 404", async () => {
    const api = await queue(["a", "b", "c"], () => 404);

    expect(sent(api)).toEqual([]);
    expect(await queuedRows()).toHaveLength(3);
  });

  it("keeps every row when the stream rejects all as bad", async () => {
    const queries = Array.from({ length: 6 }, (_, i) => `q${i}`);
    const api = await queue(queries, () => 400);

    expect(await queuedRows()).toHaveLength(6);
    // Each flush stops after three rejections, newest rows first, instead
    // of trying every row.
    const tried = new Set(api.attempts.map((a) => a.body.data.query));
    expect([...tried].sort()).toEqual(["q3", "q4", "q5"]);
  });

  it("keeps a lone row the stream rejects as bad", async () => {
    await queue(["bad"], () => 400);

    expect(await queuedRows()).toHaveLength(1);
  });

  it("drops rejected rows once a fresh row is sent", async () => {
    const bad: Record<string, number> = { p1: 400, p2: 422, p3: 413 };
    const api = await queue(["p1", "p2", "p3", "good"], (q) => bad[q] ?? 200);

    expect(sent(api)).toEqual(["good"]);
    expect(await queuedRows()).toHaveLength(0);
  });
});

describe("overlapping flushes", { timeout: 60_000 }, () => {
  it("send each delayed row once", async () => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
    });
    const api = fakeSwashApi();
    await install();
    await activate();
    await call("preferences", "set", "delay", DELAY);
    await googleSearch("once");
    // Make the row due without letting any alarm fire yet.
    vi.setSystemTime(Date.now() + DELAY + 1000);

    // Two flush alarms land at once, as after a worker wakes up late.
    const flush = { name: "swash:flush-delayed-queue", scheduledTime: 0 };
    void alarms.onAlarm.dispatch(flush);
    void alarms.onAlarm.dispatch(flush);
    await passTime(FLUSH);

    expect(sent(api)).toEqual(["once"]);
    expect(await queuedRows()).toHaveLength(0);
  });
});

describe(
  "immediate send against a refusing stream",
  { timeout: 60_000 },
  () => {
    it("does not queue a message the stream rejects as bad", async () => {
      vi.useFakeTimers({
        toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
      });
      fakeSwashApi(() => 400);
      await install();
      await activate();
      await call("preferences", "set", "delay", 0);
      await googleSearch("bad");
      await passTime(FLUSH);

      expect(await queuedRows()).toHaveLength(0);
    });
  },
);

describe("stream failures that are not the message's fault", () => {
  it(
    "retries an expired stream session without the old token",
    { timeout: 60_000 },
    async () => {
      vi.useFakeTimers({
        toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
      });
      fakeSwashApi();
      await install();
      await activate();
      await call("preferences", "set", "delay", 0);
      const app = await (await import("@/core/runtime")).getHelpers();
      await app.cache.setSession("stream", "synthetic-old-token", 60000);
      const tokens: (string | null)[] = [];
      route(/\/extension\/v1\/auth\/publish\/search$/, (_url, init) => {
        tokens.push(new Headers(init.headers).get("Swash-Session-Token"));
        return tokens.length === 1
          ? new Response(null, { status: 401 })
          : new Response(null, {
              status: 200,
              headers: { "Swash-Session-Token": "synthetic-new-token" },
            });
      });
      await googleSearch("synthetic");
      await passTime(5000);
      expect(tokens).toEqual(["synthetic-old-token", null]);
      expect(app.cache.getSession("stream")).toBe("synthetic-new-token");
      expect(await queuedRows()).toHaveLength(0);
    },
  );

  it(
    "keep queued rows when the network fails",
    { timeout: 60_000 },
    async () => {
      vi.useFakeTimers({
        toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
      });
      fakeSwashApi();
      route(/\/extension\/v1\/auth\/publish\//, () => {
        throw new TypeError("Failed to fetch");
      });
      await install();
      await activate();
      await call("preferences", "set", "delay", DELAY);
      await googleSearch("offline");
      await passTime(DELAY + 2 * FLUSH);

      expect(await queuedRows()).toHaveLength(1);
    },
  );

  it("still publish when an update left the streams marked out of date", async () => {
    const { published } = fakeSwashApi();
    await install();
    await activate();
    await call("preferences", "set", "delay", 0);
    const { appcoordinator } = await storage.local.get("appcoordinator");
    await storage.local.set({
      appcoordinator: { ...appcoordinator, isOutOfDate: true },
    });
    await restartWorker();
    await googleSearch("stuck");

    expect(published.map((p) => p.body.data.query)).toEqual(["stuck"]);
  });
});
