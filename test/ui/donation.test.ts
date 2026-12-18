import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor, PageOptions } from "./harness";

const CHARITY = {
  id: "charity-1",
  name: "Synthetic Charity",
  category: "synthetic",
  location: "Synthetic City",
  banner: "/images/misc/top-gift-cards.webp",
  logo: "/images/misc/top-gift-cards.webp",
  website: "https://charity.example.test/",
  wallet: `0x${"c".repeat(40)}`,
  description: "Helps synthetic people",
  mission: "Synthetic mission",
  program: "Synthetic program",
  result: "Synthetic result",
};
const OTHER = {
  ...CHARITY,
  id: "charity-2",
  name: "Other Fund",
  location: "Elsewhere",
  description: "Plants synthetic trees",
};

// The real Donations page in the dashboard, for a member who is ready.
async function donations(options: PageOptions = {}): Promise<Page> {
  const page = await pageFor(`#${DASHBOARD_PATHS.donation}`, {
    ...options,
    page: "dashboard.html",
    respond: {
      "coordinator.get:stage": "ready",
      "user.getAvailableDonations": [CHARITY, OTHER],
      ...options.respond,
    },
  });
  await card(page, CHARITY.name).waitFor();
  return page;
}

function card(page: Page, name: string) {
  return page.getByRole("article", { name });
}

async function openDonate(page: Page) {
  await card(page, CHARITY.name)
    .getByRole("button", { name: "Donate", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("heading", { name: `Donate to ${CHARITY.name}` })
    .waitFor();
  return dialog;
}

async function reviewOneOff(page: Page, amount: string) {
  const dialog = await openDonate(page);
  await dialog.getByLabel("Donation amount", { exact: true }).fill(amount);
  await dialog.getByRole("button", { name: "Next", exact: true }).click();
  await dialog
    .getByRole("heading", { name: "Confirm your donation" })
    .waitFor();
  return dialog;
}

describe("donations", () => {
  it("lists the charities and narrows them by the search text", async () => {
    const page = await donations();
    await card(page, OTHER.name).waitFor();
    await page.getByLabel("Search charities").fill("trees");
    await card(page, CHARITY.name).waitFor({ state: "detached" });
    expect(await card(page, OTHER.name).isVisible()).toBe(true);
  });

  it("gives a one-off amount only after the member confirms it", async () => {
    const page = await donations();
    const dialog = await openDonate(page);
    const next = dialog.getByRole("button", { name: "Next", exact: true });
    expect(await next.isDisabled()).toBe(true);
    await dialog.getByLabel("Donation amount", { exact: true }).fill("25");
    await next.click();
    await dialog.getByText("25 SWASH", { exact: true }).waitFor();
    expect(await calls(page, "payment.donate")).toEqual([]);
    await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
    await dialog.getByRole("heading", { name: "Thank you" }).waitFor();
    expect(await calls(page, "payment.donate")).toEqual([[CHARITY.wallet, 25]]);
  });

  it("limits a one-off amount to the available balance", async () => {
    const page = await donations();
    const dialog = await reviewOneOff(page, "5000");
    await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
    await dialog.getByRole("heading", { name: "Thank you" }).waitFor();
    expect(await calls(page, "payment.donate")).toEqual([
      [CHARITY.wallet, 1000],
    ]);
  });

  it("keeps the confirmation open with the error when the donation fails", async () => {
    const page = await donations({ reject: ["payment.donate"] });
    const dialog = await reviewOneOff(page, "25");
    await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
    await page.getByText("Synthetic donate error", { exact: true }).waitFor();
    expect(
      await dialog.getByRole("heading", { name: "Thank you" }).count(),
    ).toBe(0);
    expect(
      await dialog
        .getByRole("heading", { name: "Confirm your donation" })
        .isVisible(),
    ).toBe(true);
  });

  it("sends a one-off donation once when Confirm is clicked twice", async () => {
    const page = await donations({ hold: ["payment.donate"] });
    const dialog = await reviewOneOff(page, "25");
    await dialog
      .getByRole("button", { name: "Confirm", exact: true })
      .dblclick();
    await page.evaluate(() =>
      (window as Window & { __uiRelease?: () => void }).__uiRelease?.(),
    );
    await dialog.getByRole("heading", { name: "Thank you" }).waitFor();
    expect(await calls(page, "payment.donate")).toHaveLength(1);
  });

  it("starts an ongoing donation with the chosen share and lists it", async () => {
    const page = await donations();
    const dialog = await openDonate(page);
    await dialog.getByText("Ongoing", { exact: true }).click();
    await dialog.getByRole("button", { name: "Next", exact: true }).click();
    await dialog.getByText("25% per day", { exact: true }).waitFor();
    await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
    await dialog.getByRole("heading", { name: "Thank you" }).waitFor();
    expect(await calls(page, "user.addOngoingDonation")).toEqual([
      [CHARITY.id, 25],
    ]);
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await page
      .getByRole("region", { name: `Ongoing donation to ${CHARITY.name}` })
      .waitFor();
  });

  it("stops an ongoing donation after the member confirms it", async () => {
    const page = await donations({
      respond: {
        "user.getOngoingDonations": [
          { id: "ongoing-1", charity_id: CHARITY.id, portion: 50 },
        ],
      },
    });
    const ongoing = page.getByRole("region", {
      name: `Ongoing donation to ${CHARITY.name}`,
    });
    await ongoing.getByRole("button", { name: "Stop donating" }).click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByRole("heading", { name: "Stop this donation?" })
      .waitFor();
    expect(await calls(page, "user.removeOngoingDonation")).toEqual([]);
    await dialog.getByRole("button", { name: "Stop donating" }).click();
    await page
      .getByText("Ongoing donation has been stopped", { exact: true })
      .waitFor();
    await ongoing.waitFor({ state: "detached" });
    expect(await calls(page, "user.removeOngoingDonation")).toEqual([
      ["ongoing-1"],
    ]);
  });

  it("adds and removes a favourite charity", async () => {
    const page = await donations({
      respond: { "preferences.getFavoriteCharities": [CHARITY.id] },
    });
    const favourite = page.getByRole("checkbox", {
      name: `Favourite ${CHARITY.name}`,
    });
    await expect.poll(() => favourite.isChecked()).toBe(true);
    await favourite.click();
    await expect.poll(() => favourite.isChecked()).toBe(false);
    await favourite.click();
    await expect.poll(() => favourite.isChecked()).toBe(true);
    await expect
      .poll(() => calls(page, "preferences.addCharityToFavorite"))
      .toEqual([[CHARITY.id]]);
    expect(await calls(page, "preferences.removeCharityToFavorite")).toEqual([
      [CHARITY.id],
    ]);
  });

  it("leaves a charity unmarked and shows the error when saving the favourite fails", async () => {
    const page = await donations({
      reject: ["preferences.addCharityToFavorite"],
    });
    const favourite = page.getByRole("checkbox", {
      name: `Favourite ${CHARITY.name}`,
    });
    await favourite.click();
    await page
      .getByText("Synthetic addCharityToFavorite error", { exact: true })
      .waitFor();
    expect(await favourite.isChecked()).toBe(false);
  });
});
