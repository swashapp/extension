import { Locator, Page } from "playwright";
import { describe, expect, it } from "vitest";

import { calls, PageOptions, pageFor, setActiveElsewhere } from "./harness";

// The shortcut preview asks Google's favicon service (ADR 0012), which the
// harness blocks.
const BLOCKED_ICON = "Failed to load resource: net::ERR_FAILED";

describe("new tab page", () => {
  it("shows whether Swash is on and the balance", async () => {
    const page = await pageFor("#new-tab");
    await page.getByText("On · 1,000").waitFor();
  });

  it("follows a change made on another page", async () => {
    const page = await pageFor("#new-tab");
    await page.getByText("On · 1,000").waitFor();
    await setActiveElsewhere(page, false);
    await page.getByText("Off · 1,000").waitFor();
  });

  it("removes a saved shortcut", async () => {
    const page = await pageFor("#new-tab");
    const site = page.getByRole("link", { name: "Synthetic site" });
    await site.waitFor();
    await page.getByRole("button", { name: "Remove Synthetic site" }).click();
    await site.waitFor({ state: "detached" });
    expect(await calls(page, "preferences.removeNewTabSite")).toEqual([[0]]);
  });

  it("keeps the shortcut with the error when removing it fails", async () => {
    const page = await pageFor("#new-tab", {
      reject: ["preferences.removeNewTabSite"],
    });
    const site = page.getByRole("link", { name: "Synthetic site" });
    await site.waitFor();
    await page.getByRole("button", { name: "Remove Synthetic site" }).click();
    await page
      .getByText("Synthetic removeNewTabSite error", { exact: true })
      .waitFor();
    expect(await site.count()).toBe(1);
  });

  describe("moving a shortcut", () => {
    const site = (title: string) => ({
      title,
      url: `https://${title.toLowerCase()}.example.test/`,
      logo: "/images/misc/top-gift-cards.webp",
    });

    // Place 2 is free, so moves must keep it free.
    async function threeSites(options: PageOptions = {}) {
      const page = await pageFor("#new-tab", {
        ...options,
        respond: {
          "preferences.get:new_tab": {
            background: "#123456",
            datetime: {},
            sites: { 0: site("One"), 1: site("Two"), 3: site("Three") },
          },
          "preferences.moveNewTabSite": null,
        },
      });
      await link(page, "Three").waitFor();
      return page;
    }
    const link = (page: Page, name: string) =>
      page.getByRole("link", { name, exact: true });
    const names = (page: Page) =>
      page
        .getByRole("navigation", { name: "Shortcuts" })
        .getByRole("link")
        .allTextContents();

    async function dragOver(page: Page, from: string, ...over: string[]) {
      await link(page, from).hover();
      await page.mouse.down();
      for (const name of over) {
        const box = (await link(page, name).boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
          steps: 5,
        });
      }
    }

    it("moves it by drag and drop, and shows the place before the drop", async () => {
      const page = await threeSites();
      await dragOver(page, "One", "Three");
      await expect.poll(() => names(page)).toEqual(["Two", "Three", "One"]);
      expect(await calls(page, "preferences.moveNewTabSite")).toEqual([]);
      await page.mouse.up();
      await expect
        .poll(() => calls(page, "preferences.moveNewTabSite"))
        .toEqual([[0, 3]]);
      expect(await names(page)).toEqual(["Two", "Three", "One"]);
    });

    it("saves nothing when it is dragged back to its place", async () => {
      const page = await threeSites();
      await dragOver(page, "One", "Two");
      await expect.poll(() => names(page)).toEqual(["Two", "One", "Three"]);
      const box = (await link(page, "Two").boundingBox())!;
      await page.mouse.move(box.x + 20, box.y + 20, { steps: 5 });
      await expect.poll(() => names(page)).toEqual(["One", "Two", "Three"]);
      await page.mouse.up();
      expect(await calls(page, "preferences.moveNewTabSite")).toEqual([]);
    });

    it("puts it back when it is dropped outside the shortcuts", async () => {
      const page = await threeSites();
      await dragOver(page, "One", "Two");
      await expect.poll(() => names(page)).toEqual(["Two", "One", "Three"]);
      await page.mouse.move(300, 200, { steps: 5 });
      await page.mouse.up();
      await expect.poll(() => names(page)).toEqual(["One", "Two", "Three"]);
      expect(await calls(page, "preferences.moveNewTabSite")).toEqual([]);
    });

    it("puts it back with the error when the move is not saved", async () => {
      const page = await threeSites({
        reject: ["preferences.moveNewTabSite"],
      });
      await dragOver(page, "Three", "One");
      await page.mouse.up();
      await page
        .getByText("Synthetic moveNewTabSite error", { exact: true })
        .waitFor();
      expect(await names(page)).toEqual(["One", "Two", "Three"]);
    });

    it("moves it with Shift and the arrow keys, and keeps the focus on it", async () => {
      const page = await threeSites();
      await link(page, "One").focus();
      await page.keyboard.press("Shift+ArrowLeft");
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      expect(await names(page)).toEqual(["Two", "Three", "One"]);
      expect(
        await page.evaluate(() => document.activeElement?.textContent),
      ).toBe("One");
      expect(await calls(page, "preferences.moveNewTabSite")).toEqual([
        [0, 1],
        [1, 3],
      ]);
    });
  });

  describe("shortcut icons", () => {
    const svg = (body: string) =>
      `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">${body}</svg>`,
      )}`;
    const square = svg('<rect width="64" height="64" fill="#ef233c"/>');
    // The icon's layout width in its 56 px tile, once its edges are checked;
    // it is hidden before that.
    async function width(icon: Locator) {
      await icon.waitFor();
      return icon.evaluate((img) => (img as HTMLElement).offsetWidth);
    }

    it("fills the tile only with icons that have a coloured background", async () => {
      const icons = {
        Square: square,
        Rounded: svg('<rect width="64" height="64" rx="12" fill="#0b2a63"/>'),
        Round: svg('<circle cx="32" cy="32" r="32" fill="#1f7ae0"/>'),
        Clear: svg('<path d="M32 4 60 60H4z" fill="#e58a00"/>'),
        White: svg('<rect width="64" height="64" fill="#fff"/>'),
      };
      const page = await pageFor("#new-tab", {
        respond: {
          "preferences.get:new_tab": {
            background: "#123456",
            datetime: {},
            sites: Object.entries(icons).map(([title, logo]) => ({
              title,
              url: `https://${title.toLowerCase()}.example.test/`,
              logo,
            })),
          },
        },
      });
      const widths: Record<string, number> = {};
      for (const title of Object.keys(icons)) {
        widths[title] = await width(
          page.getByRole("link", { name: title, exact: true }).locator("img"),
        );
      }
      expect(widths).toEqual({
        Square: 56,
        Rounded: 56,
        Round: 40,
        Clear: 40,
        White: 40,
      });
    });

    it("previews the filled tile while a shortcut is added", async () => {
      const page = await pageFor("#new-tab");
      await page.getByRole("link", { name: "Synthetic site" }).waitFor();
      // Saved icons are used before the favicon service, which is blocked.
      await page.evaluate((data) => {
        const src =
          "https://www.google.com/s2/favicons?sz=128&domain_url=https://two.example.test";
        localStorage.setItem(
          "newTabIcons",
          JSON.stringify({ [src]: { data, at: Date.now() } }),
        );
      }, square);
      await page.getByRole("button", { name: "Add", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Add a shortcut" });
      await dialog.getByLabel("Address").fill("two.example.test");
      expect(await width(dialog.locator("img"))).toBe(56);
    });
  });

  it("adds a shortcut in the first free place", async () => {
    const page = await pageFor("#new-tab", { ignoreConsole: [BLOCKED_ICON] });
    await page.getByRole("link", { name: "Synthetic site" }).waitFor();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add a shortcut" });
    await dialog.getByLabel("Address").fill("two.example.test");
    await dialog.getByLabel("Name").fill("Synthetic two");
    await dialog.getByRole("button", { name: "Add shortcut" }).click();
    await page.getByRole("link", { name: "Synthetic two" }).waitFor();
    const [[id, site]] = (await calls(page, "preferences.addNewTabSite")) as [
      [number, { title: string; url: string }],
    ];
    expect(id).toBe(1);
    expect(site.title).toBe("Synthetic two");
    expect(new URL(site.url).host).toBe("two.example.test");
  });

  it("does not add a shortcut without a valid address", async () => {
    const page = await pageFor("#new-tab");
    await page.getByRole("link", { name: "Synthetic site" }).waitFor();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add a shortcut" });
    await dialog.getByLabel("Address").fill("not a site");
    await dialog.getByLabel("Name").fill("Synthetic two");
    expect(
      await dialog.getByRole("button", { name: "Add shortcut" }).isDisabled(),
    ).toBe(true);
    expect(await calls(page, "preferences.addNewTabSite")).toEqual([]);
  });
});
