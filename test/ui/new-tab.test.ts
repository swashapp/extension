import { describe, expect, it } from "vitest";

import { calls, pageFor, setActiveElsewhere } from "./harness";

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
