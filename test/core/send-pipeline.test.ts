/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  activate,
  call,
  callFromPage,
  deactivate,
  fakeSwashApi,
  googleSearch,
  install,
  passTime,
  queuedRows,
  settle,
} from "./helpers";

const DELAY = 10_000;
// An MV3 core flushes on an alarm; Chrome's shortest period is one minute.
const FLUSH = 60_000;
const PAGE = "https://shop.example.test/item";

/** A message the content script sends after a collector fires on `PAGE`. */
function pageMessage(text: string, category = "General") {
  return {
    origin: PAGE,
    header: {
      id: `msg-${text}`,
      function: "content",
      collector: "consoleLog",
      module: `${category}_synthetic`.toLowerCase(),
      category,
      privacyLevel: 0,
      anonymityLevel: 1,
      createdAt: Date.now(),
    },
    data: {
      out: { method: "log", arguments: text },
      schems: [{ jpath: "$.arguments", type: "text" }],
    },
  };
}

async function readyWithDelay(delay: number) {
  vi.useFakeTimers({
    toFake: ["Date", "setTimeout", "setInterval", "clearInterval"],
  });
  const api = fakeSwashApi();
  await install();
  await activate();
  await call("preferences", "set", "delay", delay);
  return api;
}

describe("the send delay", { timeout: 60_000 }, () => {
  afterEach(() => vi.useRealTimers());

  it("never sends a queued message the user deleted during the delay", async () => {
    const { published } = await readyWithDelay(DELAY);
    await googleSearch("synthetic query");
    const [row] = await call("message", "getGreaterThan", 0);
    expect(row.message.data.query).toBe("synthetic query");

    await call("message", "remove", row.id);
    await passTime(DELAY + FLUSH * 2);

    expect(published).toHaveLength(0);
    expect(await queuedRows()).toEqual([]);
  });

  it("sends only the queued messages the user kept", async () => {
    const { published } = await readyWithDelay(DELAY);
    await googleSearch("kept query");
    await googleSearch("deleted query", 8);
    const rows = await call("message", "getGreaterThan", 0);
    const deleted = rows.find(
      (r: any) => r.message.data.query === "deleted query",
    );

    await call("message", "remove", deleted.id);
    await passTime(DELAY + FLUSH * 2);

    expect(published.map((p) => p.body.data.query)).toEqual(["kept query"]);
  });

  it("holds a queued message longer when the delay is raised", async () => {
    const { published } = await readyWithDelay(DELAY);
    await googleSearch("synthetic query");
    await call("preferences", "set", "delay", DELAY * 30);

    await passTime(DELAY + FLUSH * 2);
    expect(published).toHaveLength(0);

    await passTime(DELAY * 30);
    expect(published).toHaveLength(1);
  });

  it("sends a queued message within a minute once the delay is set to zero", async () => {
    const { published } = await readyWithDelay(DELAY * 30);
    await googleSearch("synthetic query");
    await call("preferences", "set", "delay", 0);

    await passTime(FLUSH * 2);
    expect(published).toHaveLength(1);
  });

  it("sends a message queued before Swash was turned off once it is on again", async () => {
    const { published } = await readyWithDelay(DELAY);
    await googleSearch("synthetic query");
    await deactivate();
    await passTime(DELAY + FLUSH * 2);
    expect(published).toHaveLength(0);

    await activate();
    await passTime(FLUSH * 2);
    expect(published.map((p) => p.body.data.query)).toEqual([
      "synthetic query",
    ]);
  });

  it("removes a queued message once it is sent, without its origin", async () => {
    const { published } = await readyWithDelay(DELAY);
    await callFromPage(PAGE, "data", "collect", pageMessage("hello"));
    await settle();
    expect(await queuedRows()).toHaveLength(1);

    await passTime(DELAY + FLUSH * 2);
    expect(published).toHaveLength(1);
    expect(published[0].body).not.toHaveProperty("origin");
    expect(await queuedRows()).toEqual([]);
  });
});

describe("the delayed queue", { timeout: 60_000 }, () => {
  afterEach(() => vi.useRealTimers());

  it("does not let a message without a stream hold back older messages", async () => {
    // A configuration update can bring a category this version has no stream for.
    const { published } = await readyWithDelay(DELAY);
    // The flush sends newest rows first, so the row without a stream goes first.
    await callFromPage(PAGE, "data", "collect", pageMessage("older"));
    await callFromPage(PAGE, "data", "collect", pageMessage("newer", "Travel"));
    await settle();

    await passTime(DELAY + FLUSH * 3);

    expect(published.map((p) => p.body.data.arguments)).toContain("older");
  });

  it("sends queued messages from several categories to their own streams", async () => {
    const { published } = await readyWithDelay(DELAY);
    await googleSearch("synthetic query");
    await callFromPage(PAGE, "data", "collect", pageMessage("page text"));
    await settle();

    await passTime(DELAY + FLUSH * 2);

    expect(published.map((p) => p.category).sort()).toEqual([
      "general",
      "search",
    ]);
  });
});

describe("messages from a page", () => {
  afterEach(() => vi.useRealTimers());

  it("refuses a page message without a header and keeps collecting", async () => {
    const { published } = await readyWithDelay(0);
    const broken: any = pageMessage("broken");
    delete broken.header;
    // The core answers the page with an error; it must not stop collecting.
    await callFromPage(PAGE, "data", "collect", broken).catch(() => undefined);
    await settle();
    expect(published).toHaveLength(0);

    await callFromPage(PAGE, "data", "collect", pageMessage("valid"));
    await settle();
    expect(published.map((p) => p.body.data.arguments)).toEqual(["valid"]);
  });

  it("replaces an identity a page message tries to set", async () => {
    const { published } = await readyWithDelay(0);
    const forged: any = pageMessage("hello");
    forged.identity = { publisherId: "0xforged" };
    await callFromPage(PAGE, "data", "collect", forged);
    await settle();

    expect(published).toHaveLength(1);
    expect(published[0].body.identity.publisherId).toBe(
      await call("wallet", "getAddress"),
    );
  });
});
