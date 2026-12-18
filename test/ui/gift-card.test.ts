import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { calls, pageFor, PageOptions } from "./harness";

const VOUCHER = {
  id: 7,
  wallet: `0x${"a".repeat(40)}`,
  amount: "25",
  createdDate: 0,
  status: "ACTIVE",
  updateDate: 0,
};
const WITH_VOUCHER = { "payment.getVouchers": { synthetic: [VOUCHER] } };

function seeCards(page: Page) {
  return page.getByRole("button", { name: "See available gift cards" });
}

function checkout(page: Page) {
  return page.getByRole("button", {
    name: "Continue to the gift card checkout",
  });
}

async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await page.getByRole("option").first().waitFor({ state: "detached" });
}

// Opens the gift card tab and picks a country, an amount and the card.
async function chooseCard(options: PageOptions = {}) {
  const page = await pageFor("#gift-card", options);
  await seeCards(page).click();
  await choose(page, "Select Country", "Synthetic country");
  await choose(page, "Select amount to redeem", "$10 / 200 SWASH");
  await seeCards(page).click();
  await page.getByText("Synthetic card", { exact: true }).click();
  return page;
}

function sent(page: Page) {
  return page.getByText("Your Gift Card is on its way!");
}

describe("gift card withdrawal", () => {
  it("shows gift cards only after a country and an amount are chosen", async () => {
    const page = await pageFor("#gift-card");
    await seeCards(page).click();
    await page.getByRole("combobox", { name: "Select Country" }).waitFor();
    expect(await seeCards(page).isDisabled()).toBe(true);
    await choose(page, "Select Country", "Synthetic country");
    expect(await seeCards(page).isDisabled()).toBe(true);
    await choose(page, "Select amount to redeem", "$10 / 200 SWASH");
    await expect.poll(() => seeCards(page).isEnabled()).toBe(true);
    expect(await calls(page, "payment.getGiftCardProducts")).toEqual([]);
  });

  it("redeems the chosen card once for the chosen amount", async () => {
    const page = await chooseCard();
    expect(await calls(page, "payment.getGiftCardProducts")).toEqual([
      ["US", "10"],
    ]);
    await checkout(page).dblclick();
    await sent(page).waitFor();
    expect(await calls(page, "payment.withdrawByGiftCard")).toEqual([
      [10, "card-1"],
    ]);
  });

  it("keeps the chosen card with the error when redeeming fails", async () => {
    const page = await chooseCard({ reject: ["payment.withdrawByGiftCard"] });
    await checkout(page).click();
    await page
      .getByText("Synthetic withdrawByGiftCard error", { exact: true })
      .waitFor();
    await expect.poll(() => checkout(page).isEnabled()).toBe(true);
    expect(await sent(page).count()).toBe(0);
  });

  it("redeems an unused voucher without asking for an amount", async () => {
    const page = await pageFor("#gift-card", { respond: WITH_VOUCHER });
    await page.getByText("Use voucher").click();
    await choose(page, "Select Country", "Synthetic country");
    expect(
      await page
        .getByRole("combobox", { name: "Select amount to redeem" })
        .count(),
    ).toBe(0);
    await seeCards(page).click();
    await page.getByText("Synthetic card", { exact: true }).click();
    await checkout(page).click();
    await sent(page).waitFor();
    expect(await calls(page, "payment.withdrawByVoucher")).toEqual([
      [VOUCHER, "card-1"],
    ]);
    expect(await calls(page, "payment.withdrawByGiftCard")).toEqual([]);
  });

  it("no longer lists a voucher once it is redeemed", async () => {
    const page = await pageFor("#gift-card", { respond: WITH_VOUCHER });
    await page.getByText("Use voucher").click();
    await choose(page, "Select Country", "Synthetic country");
    await seeCards(page).click();
    await page.getByText("Synthetic card", { exact: true }).click();
    await checkout(page).click();
    await sent(page).waitFor();
    // The service no longer lists the redeemed voucher.
    await page.evaluate(() => {
      const state = window as Window & {
        __uiRespond?: Record<string, unknown>;
      };
      state.__uiRespond = { "payment.getVouchers": {} };
    });
    await page.getByRole("link", { name: "Open gift card page" }).click();
    await seeCards(page).waitFor();
    expect(await page.getByText("Use voucher").count()).toBe(0);
  });
});
