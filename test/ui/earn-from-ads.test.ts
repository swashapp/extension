import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor, PageOptions } from "./harness";

// The real Earn from ads page in the dashboard, for a member who is ready.
async function earnFromAds(options: PageOptions = {}): Promise<Page> {
  const page = await pageFor(`#${DASHBOARD_PATHS.earnFromAds}`, {
    ...options,
    page: "dashboard.html",
    respond: { "coordinator.get:stage": "ready", ...options.respond },
  });
  await page.getByRole("heading", { name: "Ad types", exact: true }).waitFor();
  return page;
}

function adSwitch(page: Page, name: string) {
  return page.getByRole("checkbox", { name });
}

function sites(page: Page) {
  return page.getByRole("region", { name: "Sites without ads" });
}

describe("earn from ads", () => {
  it("turns on one ad type and keeps the others as they were", async () => {
    const page = await earnFromAds();
    const notification = adSwitch(page, "Ads as notifications");
    expect(await notification.isChecked()).toBe(false);
    await notification.click();
    await expect.poll(() => notification.isChecked()).toBe(true);
    expect(await calls(page, "preferences.setAdsStatus")).toEqual([
      [{ fullscreen: false, notification: true, integrated: false }],
    ]);
    expect(await adSwitch(page, "Ads on websites").isChecked()).toBe(false);
  });

  it("turns an ad type off again", async () => {
    const page = await earnFromAds();
    const integrated = adSwitch(page, "Ads on websites");
    await integrated.click();
    await expect.poll(() => integrated.isChecked()).toBe(true);
    await integrated.click();
    await expect.poll(() => integrated.isChecked()).toBe(false);
    expect(await calls(page, "preferences.setAdsStatus")).toEqual([
      [{ fullscreen: false, notification: false, integrated: true }],
      [{ fullscreen: false, notification: false, integrated: false }],
    ]);
  });

  it("keeps an ad type off and shows the error when saving it fails", async () => {
    const page = await earnFromAds({ reject: ["preferences.setAdsStatus"] });
    const fullscreen = adSwitch(page, "Full-page ads on new tabs");
    await fullscreen.click();
    await page
      .getByText("Synthetic setAdsStatus error", { exact: true })
      .waitFor();
    expect(await fullscreen.isChecked()).toBe(false);
  });

  it("adds a site without ads and removes it again", async () => {
    const page = await earnFromAds();
    const input = sites(page).getByLabel("Site address");
    await input.fill("not a site");
    const add = sites(page).getByRole("button", { name: "Add" });
    expect(await add.isDisabled()).toBe(true);
    await input.fill("ads.example.test");
    await add.click();
    const remove = sites(page).getByRole("button", {
      name: "Remove ads.example.test",
    });
    await remove.waitFor();
    await remove.click();
    await remove.waitFor({ state: "detached" });
    expect(await calls(page, "preferences.addAdsFilter")).toEqual([
      ["https://ads.example.test/"],
    ]);
    expect(await calls(page, "preferences.removeAdsFilter")).toEqual([
      ["https://ads.example.test/"],
    ]);
  });

  it("keeps a site listed when removing it fails", async () => {
    const page = await earnFromAds({
      reject: ["preferences.removeAdsFilter"],
    });
    const input = sites(page).getByLabel("Site address");
    await input.fill("ads.example.test");
    await sites(page).getByRole("button", { name: "Add" }).click();
    const remove = sites(page).getByRole("button", {
      name: "Remove ads.example.test",
    });
    await remove.click();
    await page
      .getByText("Synthetic removeAdsFilter error", { exact: true })
      .waitFor();
    expect(await remove.isVisible()).toBe(true);
  });
});
