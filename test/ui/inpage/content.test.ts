import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { GoogleModule } from "@/core/data/modules/search/google.module";
import { AmazonModule } from "@/core/data/modules/shopping/amazon.module";
import { CollectedMessage, MessageIdentity } from "@/types/message.type";
import { enforcePolicy } from "@/utils/privacy.util";

import { calls, pageFor, PageOptions } from "../harness";

type Message = {
  obj: string;
  func: string;
  params: [CollectedMessage];
};
type Item = { name: string };

// The in-memory module the worker's `getModules` answers for a page.
function inMemory(
  name: string,
  category: string,
  items: unknown[],
  levels = { privacy_level: 0, anonymity_level: 0 },
) {
  return {
    name,
    category,
    description: "",
    is_enabled: true,
    url_matches: ["*://*/*"],
    items,
    ...levels,
  };
}

function shipped(module: typeof GoogleModule, name: string): unknown {
  const items = (module.content?.desktop ?? []) as Item[];
  const item = items.find((item) => item.name === name);
  if (!item) throw new Error(`No content collector ${name}`);
  return item;
}

function synthetic(events: unknown[], objects: unknown[]) {
  return {
    name: "syntheticClick",
    title: "",
    description: "",
    is_enabled: true,
    url_match: "*",
    type: "event",
    events,
    objects,
  };
}

async function open(
  page: string,
  modules: unknown[],
  options: PageOptions & { holdModules?: boolean } = {},
): Promise<Page> {
  const { holdModules, ...rest } = options;
  return pageFor("", {
    ...rest,
    page: `inpage/${page}`,
    globals: { __uiInpage: { modules, hold: holdModules } },
  });
}

async function messages(page: Page): Promise<Message[]> {
  return (await calls(page, "browser.runtime.sendMessage")).map(
    ([message]) => message as Message,
  );
}

async function collected(page: Page): Promise<Message[]> {
  return (await messages(page)).filter((message) => message.obj === "data");
}

// Lets a click's async collect reach the stub before counting messages.
async function settle(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
}

async function oneCollect(page: Page): Promise<Message["params"][0]> {
  await expect.poll(async () => (await collected(page)).length).toBe(1);
  return (await collected(page))[0].params[0];
}

describe("content script on a search results page", () => {
  it("collects ranked results, the query, page and category on load", async () => {
    const page = await open("google.html", [
      inMemory("google", "search", [
        shipped(GoogleModule, "googleSearchResult"),
      ]),
    ]);
    const message = await oneCollect(page);
    expect(message.header).toMatchObject({
      function: "content",
      collector: "googleSearchResult",
      module: "search_google",
    });
    expect(message.origin).toMatch(/\/test\/ui\/inpage\/google\.html$/);
    expect(message.data.out).toEqual({
      searchResult: [
        {
          link: "https://one.example.test/caf%C3%A9?q=caf%C3%A9&sort=recent",
          title: "First result",
          description: "First description",
          rank: 1,
        },
        {
          link: "https://two.example.test/",
          title: "Second result",
          rank: 2,
        },
      ],
      query: "synthetic query",
      pageNumber: "2",
      category: "All",
    });
  });

  it.each([
    {
      level: 0,
      title: "***** result",
      description: "***** description",
      link: "https://one.example.test/****?q=****&sort=recent",
      query: "********* query",
    },
    {
      level: 1,
      title: " result",
      description: " description",
      link: "https://one.example.test/****?q=&sort=",
      query: " query",
    },
  ])(
    "masks the collected search results at privacy level $level",
    async ({ level, title, description, link, query }) => {
      const page = await open("google.html", [
        inMemory(
          "google",
          "search",
          [shipped(GoogleModule, "googleSearchResult")],
          {
            privacy_level: level,
            anonymity_level: GoogleModule.anonymity_level,
          },
        ),
      ]);
      const message = await oneCollect(page);
      const masked = enforcePolicy(
        { ...message, identity: {} as MessageIdentity },
        ["first", "café", "synthetic"],
      );

      expect(masked.data).toEqual({
        searchResult: [
          { link, title, description, rank: 1 },
          {
            link: "https://two.example.test/",
            title: "Second result",
            rank: 2,
          },
        ],
        query,
        pageNumber: "2",
        category: "All",
      });
    },
  );

  it("asks the worker for the page's modules once, with the page address", async () => {
    const page = await open("google.html", []);
    await page.waitForLoadState("load");
    const asked = await messages(page);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({
      obj: "page",
      func: "content",
      params: ["getModules", expect.stringMatching(/inpage\/google\.html$/)],
    });
  });
});

describe("content script on a shop page", () => {
  const amazon = (name: string) =>
    inMemory("amazon", "shopping", [shipped(AmazonModule, name)]);

  it("collects the search query and category when search is clicked", async () => {
    const page = await open("amazon.html", [amazon("searchQuery")]);
    await page.locator("#nav-search input[type=submit]").click();
    const message = await oneCollect(page);
    expect(message.data.out).toEqual({
      query: "synthetic book",
      category: "Books",
      link: expect.stringMatching(/inpage\/amazon\.html$/),
    });
  });

  // Enter in a form also clicks its submit button, so both events fire.
  it("collects one search when Enter submits the search box, none on other keys", async () => {
    const page = await open("amazon.html", [amazon("searchQuery")]);
    await page.locator("#twotabsearchtextbox").press("a");
    await settle(page);
    expect(await collected(page)).toHaveLength(0);
    await page.locator("#twotabsearchtextbox").press("Enter");
    await settle(page);
    const searches = await collected(page);
    expect(searches).toHaveLength(1);
    // `press` puts the caret where the browser does, so read the real value.
    const query = await page.locator("#twotabsearchtextbox").inputValue();
    expect(searches[0].params[0].data.out).toMatchObject({ query });
  });

  it("collects a click on a suggestion that appears after the page loads", async () => {
    const page = await open("amazon.html", [amazon("searchSuggestionSelect")]);
    await page.waitForLoadState("load");
    await page.evaluate(() => {
      document.querySelector("#suggestions")!.innerHTML =
        '<div class="s-suggestion">synthetic suggestion</div>';
    });
    await page.getByText("synthetic suggestion").click();
    expect((await oneCollect(page)).data.out).toEqual({
      category: "Books",
      query: "synthetic suggestion",
    });
  });

  it("collects a click on a suggestion that replaced an earlier one", async () => {
    const page = await open("amazon.html", [amazon("searchSuggestionSelect")]);
    await page.waitForLoadState("load");
    for (const text of ["first suggestion", "second suggestion"])
      await page.evaluate((text) => {
        document.querySelector("#suggestions")!.innerHTML =
          `<div class="s-suggestion">${text}</div>`;
      }, text);
    await page.getByText("second suggestion").click();
    expect((await oneCollect(page)).data.out).toMatchObject({
      query: "second suggestion",
    });
  });

  it("collects adding to basket with a button present when the page loads", async () => {
    const page = await open("amazon.html", [amazon("addToBasket")]);
    await page.waitForLoadState("load");
    await page.locator("#add-to-cart-button").click();
    expect((await oneCollect(page)).data.out).toMatchObject({
      title: "Synthetic product",
    });
  });
});

describe("content script collectors", () => {
  const clickItem = synthetic(
    [{ selector: ".item", event_name: "click" }],
    [
      {
        selector: "#",
        properties: [{ property: "index", name: "position", type: "number" }],
      },
      {
        selector: "",
        properties: [
          { property: "dataset.sku", name: "sku", type: "text" },
          { selector: ".link", property: "href", name: "link", type: "url" },
        ],
      },
      {
        selector: ".",
        properties: [{ property: "innerText", name: "clicked", type: "text" }],
      },
      {
        selector: "document",
        properties: [{ property: "title", name: "pageTitle", type: "text" }],
      },
      {
        selector: "#note",
        properties: [{ property: "innerText", name: "note", type: "text" }],
      },
      {
        selector: ".item",
        name: "items",
        index_name: "rank",
        properties: [
          {
            selector: ".link",
            property: "innerText",
            name: "label",
            type: "text",
          },
        ],
      },
    ],
  );
  const module = (item: unknown) => inMemory("synthetic", "general", [item]);

  it("reads the event, its target, the document and selected elements", async () => {
    const page = await open("generic.html", [module(clickItem)]);
    await page.getByText("Two").click();
    const message = await oneCollect(page);
    expect(message.header).toMatchObject({
      collector: "syntheticClick",
      module: "general_synthetic",
    });
    expect(message.data.out).toEqual({
      position: 2,
      sku: "sku-2",
      link: "https://shop.example.test/two",
      clicked: "Two",
      pageTitle: "Synthetic page",
      note: "Synthetic note",
      items: [
        { label: "One", rank: 1 },
        { label: "Two", rank: 2 },
      ],
    });
  });

  it("collects only from elements that meet the event conditions", async () => {
    const item = synthetic(
      [
        {
          selector: "li, button",
          event_name: "click",
          conditions: [[{ type: "ancestor", contain: true, val: "#list" }]],
        },
      ],
      [
        {
          selector: ".",
          properties: [
            { property: "innerText", name: "clicked", type: "text" },
          ],
        },
      ],
    );
    const page = await open("generic.html", [module(item)]);
    await page.getByText("Outside").click();
    await settle(page);
    expect(await collected(page)).toHaveLength(0);
    await page.getByText("One").click();
    expect((await oneCollect(page)).data.out).toEqual({ clicked: "One" });
  });

  it("sends nothing when no selected element has a value", async () => {
    const item = synthetic(
      [{ selector: ".item", event_name: "click" }],
      [
        {
          selector: ".missing",
          properties: [
            { property: "innerText", name: "missing", type: "text" },
          ],
        },
      ],
    );
    const page = await open("generic.html", [module(item)]);
    await page.getByText("One").click();
    await settle(page);
    expect(await collected(page)).toHaveLength(0);
  });

  it("keeps the other fields when one object has an invalid selector", async () => {
    const item = synthetic(
      [{ selector: ".item", event_name: "click" }],
      [
        {
          selector: "#note[",
          properties: [{ property: "innerText", name: "bad", type: "text" }],
        },
        {
          selector: "#note",
          properties: [{ property: "innerText", name: "note", type: "text" }],
        },
      ],
    );
    const page = await open("generic.html", [module(item)], {
      ignoreConsole: ["Invalid selector"],
    });
    await page.getByText("One").click();
    expect((await oneCollect(page)).data.out).toEqual({
      note: "Synthetic note",
    });
  });

  it("keeps the other fields when one property names no property to read", async () => {
    const item = synthetic(
      [{ selector: ".item", event_name: "click" }],
      [
        {
          selector: "#note",
          properties: [
            { name: "category", type: "text", category: "synthetic" },
            { property: "innerText", name: "note", type: "text" },
          ],
        },
      ],
    );
    const page = await open("generic.html", [module(item)]);
    await page.getByText("One").click();
    expect((await oneCollect(page)).data.out).toEqual({
      note: "Synthetic note",
    });
  });

  it("sends nothing when the worker returns no modules for the page", async () => {
    const page = await open("generic.html", []);
    await page.getByText("One").click();
    await settle(page);
    expect(await collected(page)).toHaveLength(0);
    expect(await messages(page)).toHaveLength(1);
  });

  it("sends nothing before the module config arrives", async () => {
    const page = await open("generic.html", [module(clickItem)], {
      holdModules: true,
    });
    await page.getByText("Two").click();
    await settle(page);
    expect(await collected(page)).toHaveLength(0);
  });

  it("collects on a page whose module config arrives after it loaded", async () => {
    const page = await open("generic.html", [module(clickItem)], {
      holdModules: true,
    });
    await page.waitForLoadState("load");
    await page.evaluate(() =>
      (
        window as Window & { __uiInpageRelease?: () => void }
      ).__uiInpageRelease?.(),
    );
    await page.getByText("Two").click();
    expect((await oneCollect(page)).data.out).toMatchObject({ clicked: "Two" });
  });

  it("collects each event once when the script is injected twice", async () => {
    const page = await open("generic.html", [module(clickItem)]);
    await page.waitForLoadState("load");
    await page.addScriptTag({
      type: "module",
      url: "/src/core/scripts/content.script.ts?again",
    });
    await settle(page);
    await page.getByText("Two").click();
    await settle(page);
    expect(await collected(page)).toHaveLength(1);
    expect(await messages(page)).toHaveLength(2);
  });
});
