import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { SurfingModule } from "@/core/data/modules/general/surfing.module";

import { calls, pageFor, PageOptions } from "../harness";

type Message = { obj: string; func: string; params: unknown[] };

const AD_VIEW = "https://swashapp.io/user/ads/view";
const SHIPPED = SurfingModule.ads!.desktop![0];

function sticky(position: Record<string, number>, width = 240, height = 400) {
  return {
    name: "syntheticSticky",
    title: "",
    description: "",
    url_match: "*://*/*",
    is_enabled: true,
    type: "sticky",
    size: { width, height },
    position,
  };
}

function embedded(selector: string, width = 300, height = 250) {
  return {
    name: "syntheticEmbedded",
    title: "",
    description: "",
    url_match: "*://*/*",
    is_enabled: true,
    type: "embedded",
    size: { width, height },
    selector,
  };
}

// The in-memory module the worker's `page.ads("getModules")` answers.
function module(items: unknown[]) {
  return { name: "surfing", url_matches: ["*://*/*"], items };
}

async function open(
  modules: unknown[],
  answers: Record<string, unknown> = {},
  options: PageOptions = {},
): Promise<Page> {
  return pageFor("", {
    ...options,
    page: "inpage/ads.html",
    globals: { __uiInpage: { modules, answers } },
    fulfil: { [AD_VIEW]: "<p>Synthetic ad</p>" },
  });
}

async function messages(page: Page): Promise<Message[]> {
  return (await calls(page, "browser.runtime.sendMessage")).map(
    ([message]) => message as Message,
  );
}

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("load");
  await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
}

async function preferenceCalls(page: Page): Promise<Message[]> {
  return (await messages(page)).filter(
    (message) => message.obj === "preferences",
  );
}

describe("ads script placements", () => {
  it("asks the worker for ad modules once, with the page address", async () => {
    const page = await open([]);
    await settle(page);
    expect(await messages(page)).toEqual([
      { obj: "page", func: "ads", params: ["getModules", page.url()] },
    ]);
  });

  it("pins the shipped sticky ad to the bottom-right corner", async () => {
    const page = await open([module([SHIPPED])], {
      "getAdSlot:240:400": { uuid: "slot-1" },
    });
    const ad = page.locator("#SwashAds240x400");
    await ad.waitFor();
    const box = await ad.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        position: getComputedStyle(element).position,
        right: window.innerWidth - rect.right,
        bottom: window.innerHeight - rect.bottom,
      };
    });
    expect(box).toEqual({ position: "fixed", right: 0, bottom: 0 });
  });

  it("places a sticky ad at the offsets its placement gives", async () => {
    const page = await open([module([sticky({ top: 10, left: 20 })])], {
      "getAdSlot:240:400": { uuid: "slot-1" },
    });
    const ad = page.locator("#SwashAds240x400");
    await ad.waitFor();
    expect(
      await ad.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, left: rect.left };
      }),
    ).toEqual({ top: 10, left: 20 });
  });

  it("shows the ad page for its slot at the placement's size", async () => {
    const page = await open([module([sticky({ top: 10, left: 20 })])], {
      "getAdSlot:240:400": { uuid: "slot-1" },
    });
    const frame = page.locator("#SwashAds240x400 iframe");
    await frame.waitFor();
    expect(await page.locator("#SwashAds240x400").getAttribute("adName")).toBe(
      "syntheticSticky",
    );
    expect(
      await frame.evaluate((element: HTMLIFrameElement) => ({
        id: element.id,
        title: element.title,
        src: element.src,
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      })),
    ).toEqual({
      id: "ad-container",
      title: "ads",
      src: `${AD_VIEW}?id=slot-1&w=240&h=400`,
      width: 240,
      height: 400,
    });
    await page
      .frameLocator("#SwashAds240x400 iframe")
      .getByText("Synthetic ad")
      .waitFor();
    expect(
      (await messages(page)).filter((message) => message.obj === "page"),
    ).toContainEqual({
      obj: "page",
      func: "ads",
      params: ["getAdSlot", 240, 400],
    });
  });

  it("keeps a slot id with markup inside the ad address", async () => {
    const uuid = `x" onload="window.__uiInjected=1"><b id="injected">`;
    const page = await open([module([sticky({ top: 0 })])], {
      "getAdSlot:240:400": { uuid },
    });
    const frame = page.locator("#SwashAds240x400 iframe");
    await frame.waitFor();
    await settle(page);
    expect(await page.locator("#injected").count()).toBe(0);
    expect(
      await page.evaluate(
        () => (window as Window & { __uiInjected?: number }).__uiInjected,
      ),
    ).toBeUndefined();
    expect(
      new URL(
        await frame.evaluate((e: HTMLIFrameElement) => e.src),
      ).searchParams.get("id"),
    ).toBe(uuid);
  });

  it("embeds an ad in the placement its selector names", async () => {
    const page = await open([module([embedded("#slot")])], {
      "getAdSlot:300:250": { uuid: "slot-2" },
    });
    const ad = page.locator("#slot > #SwashAds300x250");
    await ad.waitFor();
    expect(
      await ad.evaluate((element) => ({
        position: getComputedStyle(element).position,
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      })),
    ).toEqual({ position: "static", width: 300, height: 250 });
    expect(await ad.locator("iframe").getAttribute("src")).toBe(
      `${AD_VIEW}?id=slot-2&w=300&h=250`,
    );
  });
});

describe("ads script without an ad to show", () => {
  it("adds nothing and asks for no slot when the worker returns no modules", async () => {
    const page = await open([]);
    await settle(page);
    expect(await page.evaluate(() => document.body.children.length)).toBe(1);
    expect(await page.locator("[id^=SwashAds], iframe").count()).toBe(0);
    expect(await messages(page)).toHaveLength(1);
  });

  it("adds no ad when the worker has no slot for it", async () => {
    // Today's worker answers `undefined`: AdsHandler has no getAdSlot.
    const page = await open([module([SHIPPED, embedded("#slot")])]);
    await settle(page);
    expect(
      (await messages(page)).filter((m) => m.params[0] === "getAdSlot"),
    ).toHaveLength(2);
    expect(await page.locator("[id^=SwashAds], iframe").count()).toBe(0);
  });

  it("adds nothing to a page without the embedded placement", async () => {
    const page = await open([module([embedded("#missing")])], {
      "getAdSlot:300:250": { uuid: "slot-2" },
    });
    await settle(page);
    expect(await page.locator("[id^=SwashAds], iframe").count()).toBe(0);
    expect(await page.evaluate(() => document.body.children.length)).toBe(1);
  });

  it("skips an ad whose slot request fails and still shows the others", async () => {
    const page = await open([module([embedded("#slot"), sticky({ top: 0 })])], {
      "getAdSlot:300:250": { error: "Synthetic slot error" },
      "getAdSlot:240:400": { uuid: "slot-1" },
    });
    await page.locator("#SwashAds240x400").waitFor();
  });

  it("requests ads once when the script is injected twice", async () => {
    const page = await open([module([sticky({ top: 0 })])], {
      "getAdSlot:240:400": { uuid: "slot-1" },
    });
    await page.locator("#SwashAds240x400").waitFor();
    await page.addScriptTag({
      type: "module",
      url: "/src/core/scripts/ads.script.ts?again",
    });
    await settle(page);
    expect(
      (await messages(page)).filter((m) => m.params[0] === "getModules"),
    ).toHaveLength(1);
    expect(await page.locator("[id^=SwashAds]").count()).toBe(1);
  });
});

describe("closing an ad", () => {
  async function closed(): Promise<Page> {
    const page = await open([module([sticky({ top: 0 })])], {
      "getAdSlot:240:400": { uuid: "slot-1" },
    });
    await page.locator("#SwashAds240x400").waitFor();
    await page.locator(".sticky-ads-close").click();
    return page;
  }

  it("hides the ad and offers the pause choices", async () => {
    const page = await closed();
    expect(await page.locator("#ad-container").isHidden()).toBe(true);
    await page.getByText("Pause your ads?").waitFor();
    expect(
      await page.locator(".sticky-ads-pause-button").allTextContents(),
    ).toEqual([
      "15 minutes",
      "60 minutes",
      "Close this ad only",
      "Forever on this site",
    ]);
    expect(await preferenceCalls(page)).toEqual([]);
  });

  it.each([
    ["15 minutes", 900],
    ["60 minutes", 3600],
  ])("pauses ads for %s, given in seconds", async (choice, seconds) => {
    const page = await closed();
    await page.getByRole("button", { name: choice }).click();
    await expect
      .poll(() => preferenceCalls(page))
      .toEqual([{ obj: "preferences", func: "pauseAd", params: [seconds] }]);
    expect(await page.locator("#SwashAds240x400").isHidden()).toBe(true);
  });

  it("stops ads on this site forever with the page address", async () => {
    const page = await closed();
    await page.getByRole("button", { name: "Forever on this site" }).click();
    await expect
      .poll(() => preferenceCalls(page))
      .toEqual([
        { obj: "preferences", func: "addAdsFilter", params: [page.url()] },
      ]);
    expect(await page.locator("#SwashAds240x400").isHidden()).toBe(true);
  });

  it("closes only this ad without changing preferences", async () => {
    const page = await closed();
    await page.getByRole("button", { name: "Close this ad only" }).click();
    expect(await page.locator("#SwashAds240x400").isHidden()).toBe(true);
    await settle(page);
    expect(await preferenceCalls(page)).toEqual([]);
  });
});
