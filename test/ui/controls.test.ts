import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor } from "./harness";

// Keyboard, focus and dismissal of the shared controls, on the pages that use
// them (ADR 0054).

const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return (
      element?.getAttribute("aria-label") ?? element?.textContent?.trim() ?? ""
    );
  });

describe("select", () => {
  const country = (page: Page) =>
    page.getByRole("combobox", {
      name: "Select Country",
      // An open list may hide the page behind it.
      includeHidden: true,
    });

  async function giftCards(): Promise<Page> {
    const page = await pageFor("#gift-card", {
      respond: {
        "payment.getGiftCardInfo": {
          countries: ["Albania", "Belgium", "Brazil"].map((name) => ({
            code: name.slice(0, 2),
            name,
          })),
          priceList: [{ dollar: "10", swash: "200" }],
        },
      },
    });
    await page
      .getByRole("button", { name: "See available gift cards" })
      .click();
    await country(page).waitFor();
    return page;
  }

  it("opens, moves and chooses with the keyboard", async () => {
    const page = await giftCards();
    await country(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.getByRole("option", { name: "Albania" }).waitFor();
    expect(await country(page).getAttribute("aria-expanded")).toBe("true");
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await page.getByRole("option").first().waitFor({ state: "detached" });
    expect(await country(page).textContent()).toContain("Belgium");
  });

  it("jumps to an option by its first letters", async () => {
    const page = await giftCards();
    await country(page).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("option", { name: "Albania" }).waitFor();
    await page.keyboard.type("br");
    await page.keyboard.press("Enter");
    await page.getByRole("option").first().waitFor({ state: "detached" });
    expect(await country(page).textContent()).toContain("Brazil");
  });

  it("stays open beside its field when the page scrolls", async () => {
    const page = await giftCards();
    await page.setViewportSize({ width: 390, height: 500 });
    await country(page).click();
    const list = page.getByRole("listbox");
    await list.waitFor();
    const gap = async () => {
      const field = (await country(page).boundingBox())!;
      const menu = (await list.boundingBox())!;
      return Math.round(
        menu.y > field.y
          ? menu.y - field.y - field.height
          : field.y - menu.y - menu.height,
      );
    };
    const before = (await country(page).boundingBox())!.y;
    await page.mouse.move(5, 5);
    await page.mouse.wheel(0, before > 250 ? 60 : -60);
    await expect
      .poll(async () => (await country(page).boundingBox())!.y)
      .not.toBe(before);
    await expect.poll(gap).toBe(8);
  });

  it("closes on Escape and on a press outside without a choice", async () => {
    const page = await giftCards();
    const before = await country(page).textContent();
    await country(page).click();
    await page.getByRole("option").first().waitFor();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await page.getByRole("option").first().waitFor({ state: "detached" });
    await country(page).click();
    await page.getByRole("option").first().waitFor();
    await page.mouse.click(2, 2);
    await page.getByRole("option").first().waitFor({ state: "detached" });
    expect(await country(page).textContent()).toBe(before);
  });
});

describe("dialog", () => {
  async function openPassword(page: Page) {
    const opener = page.getByRole("button", { name: "Change", exact: true });
    await opener.click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    return { opener, dialog };
  }

  it("keeps the focus inside and returns it on Escape", async () => {
    const page = await pageFor("#settings");
    const { opener, dialog } = await openPassword(page);
    const inside = () =>
      dialog.evaluate((element) =>
        element.parentElement!.contains(document.activeElement),
      );
    for (const key of [
      ...Array(8).fill("Tab"),
      ...Array(8).fill("Shift+Tab"),
    ]) {
      await page.keyboard.press(key);
      expect(await inside()).toBe(true);
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    expect(
      await opener.evaluate((element) => element === document.activeElement),
    ).toBe(true);
  });

  it("closes on a press on the backdrop, not inside it", async () => {
    const page = await pageFor("#settings");
    const { dialog } = await openPassword(page);
    await dialog.getByRole("heading").click();
    expect(await dialog.count()).toBe(1);
    // A drag that starts inside, such as selecting text, keeps it open.
    const box = (await dialog.boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(5, 5);
    await page.mouse.up();
    expect(await dialog.count()).toBe(1);
    await page.mouse.click(5, 5);
    await dialog.waitFor({ state: "detached" });
  });

  it("keeps Escape working after a step replaces the focused button", async () => {
    const page = await pageFor("#new-tab");
    await page.getByRole("link", { name: "Synthetic site" }).waitFor();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add a shortcut" });
    await dialog.waitFor();
    // As when a step unmounts the control that had the focus.
    await page.evaluate(() => document.activeElement?.remove());
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.tagName))
      .not.toBe("BODY");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
  });

  it("shows a toast above the dialog, where it can be closed", async () => {
    const page = await pageFor(`#${DASHBOARD_PATHS.settings}`, {
      page: "dashboard.html",
      respond: { "coordinator.get:stage": "ready" },
      reject: ["backup.download"],
    });
    await page.getByRole("button", { name: "Back up" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Local file" }).click();
    const toast = page.getByText("Synthetic download error");
    await toast.waitFor();
    await page.locator('.Toastify button[aria-label="Close"]').click();
    await toast.waitFor({ state: "detached" });
    expect(await dialog.count()).toBe(1);
  });
});

describe("tabs", () => {
  it("moves between tabs with the arrow keys", async () => {
    const page = await pageFor("#gift-card");
    const tabs = page.getByRole("tab");
    await tabs.first().waitFor();
    const count = await tabs.count();
    // One tab stop: the selected tab.
    expect(await page.locator('[role="tab"][tabindex="0"]').count()).toBe(1);
    await page.getByRole("tab", { selected: true }).focus();
    await page.keyboard.press("Home");
    expect(await focused(page)).toBe(await tabs.nth(0).textContent());
    await page.keyboard.press("ArrowLeft");
    expect(await focused(page)).toBe(await tabs.nth(count - 1).textContent());
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect
      .poll(() => tabs.nth(0).getAttribute("aria-selected"))
      .toBe("true");
  });
});

describe("switch", () => {
  it("toggles with the keyboard", async () => {
    const page = await pageFor("#data");
    const control = page.getByRole("checkbox", {
      name: "Swash collects data",
    });
    await control.focus();
    await page.keyboard.press("Space");
    await expect.poll(() => control.isChecked()).toBe(false);
  });
});

describe("split bar", () => {
  it("moves by steps with the keyboard and stops at its limit", async () => {
    const page = await pageFor(`#${DASHBOARD_PATHS.inviteFriends}`, {
      page: "dashboard.html",
      respond: { "coordinator.get:stage": "ready" },
    });
    await page.getByRole("button", { name: "New link" }).first().click();
    const slider = page.getByRole("slider");
    const value = async () => Number(await slider.inputValue());
    await slider.focus();
    const start = await value();
    await page.keyboard.press("ArrowRight");
    const next = await value();
    expect(next).toBeGreaterThan(start);
    expect(await slider.getAttribute("aria-valuetext")).toContain(`${next}`);
    await page.keyboard.press("Home");
    // You keep at least 20%.
    expect(await value()).toBe(20);
    expect(await calls(page, "user.createReferralLink")).toEqual([]);
  });
});
