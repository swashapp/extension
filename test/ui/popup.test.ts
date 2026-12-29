import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { calls, pageFor } from "./harness";

function toggle(page: Page) {
  return page.locator("#popup-active");
}

describe("toolbar popup", () => {
  it("turns Swash off with the switch", async () => {
    const page = await pageFor("#popup");
    await page.getByText("Swash is on").waitFor();
    expect(await toggle(page).isChecked()).toBe(true);
    await toggle(page).uncheck();
    await page.getByText("Swash is off").waitFor();
    expect(await calls(page, "coordinator.set")).toEqual([["isActive", false]]);
  });

  it("opens the consent question in the dashboard to turn Swash on", async () => {
    const page = await pageFor("#popup", {
      globals: { __uiCoordinator: { isActive: false } },
    });
    await page.getByText("Swash is off").waitFor();
    await toggle(page).click();
    await expect.poll(() => calls(page, "browser.tabs.create")).toHaveLength(1);
    const [[{ url }]] = (await calls(page, "browser.tabs.create")) as [
      [{ url: string }],
    ];
    expect(url.endsWith("#/data?turn-on")).toBe(true);
    expect(await toggle(page).isChecked()).toBe(false);
    expect(await calls(page, "coordinator.set")).toEqual([]);
  });

  it("keeps Swash on without an unhandled error when turning it off fails", async () => {
    const page = await pageFor("#popup", { reject: ["coordinator.set"] });
    await page.getByText("Swash is on").waitFor();
    await toggle(page).click();
    await expect.poll(() => calls(page, "coordinator.set")).toHaveLength(1);
    expect(await toggle(page).isChecked()).toBe(true);
    expect(await page.getByText("Swash is on").count()).toBe(1);
  });

  it("claims nothing before the setting is known", async () => {
    const page = await pageFor("#popup", { hold: ["coordinator.get"] });
    await toggle(page).waitFor();
    expect(await toggle(page).isDisabled()).toBe(true);
    expect(await page.getByText(/Swash is (on|off)/).count()).toBe(0);
  });

  it("asks to finish the pending flow when Swash is not ready", async () => {
    const page = await pageFor("#popup", {
      respond: { "coordinator.isReady": false },
    });
    await page.getByText("Please complete your pending flow").waitFor();
    await expect
      .poll(() => calls(page, "coordinator.openPendingFlow"))
      .toHaveLength(1);
    expect(await toggle(page).count()).toBe(0);
  });

  it("opens Your data in a new tab", async () => {
    const page = await pageFor("#popup");
    await page.getByRole("button", { name: "Your data" }).click();
    await expect.poll(() => calls(page, "browser.tabs.create")).toHaveLength(1);
    const [[{ url, active }]] = (await calls(page, "browser.tabs.create")) as [
      [{ url: string; active: boolean }],
    ];
    expect(url.startsWith("chrome-extension://synthetic")).toBe(true);
    expect(url.endsWith("#/data")).toBe(true);
    expect(active).toBe(true);
  });
});
