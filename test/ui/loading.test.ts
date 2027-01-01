import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { pageFor, PageOptions } from "./harness";

const OFFER = {
  id: "synthetic-offer",
  provider: "synthetic",
  offerId: "1",
  offerName: "Synthetic offer",
  amount: "5.00",
  popularity: 1,
  platforms: [],
  categories: ["game"],
};
const WITHDRAWAL = { state: 0, isError: false, date: 0 };
const AD = "https://swashapp.io/";

const placeholders = (page: Page) => page.locator("[data-skeleton]");
const release = (page: Page) =>
  page.evaluate(() =>
    (window as Window & { __uiRelease?: () => void }).__uiRelease!(),
  );
const respond = (extra: PageOptions["respond"] = {}) => ({
  "earn.getOffers": { data: [OFFER] },
  ...extra,
});

describe.each(["#popup", "#withdraw"])("placeholders on %s", (hash) => {
  it("stand in for the offer until it loads", async () => {
    const page = await pageFor(hash, {
      respond: respond({ "payment.getOngoingPayment": WITHDRAWAL }),
      hold: ["earn.getOffers"],
    });
    await expect.poll(() => placeholders(page).count()).toBeGreaterThan(2);
    // No shape reaches past its page.
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
    expect(await page.getByText("Synthetic offer").count()).toBe(0);
    await release(page);
    await page.getByText("Synthetic offer").waitFor();
    await expect.poll(() => placeholders(page).count()).toBe(0);
  });

  it("stand in for the ad until its page loads", async () => {
    const page = await pageFor(hash, {
      respond: respond({ "ads.getAdSlot": { uuid: "synthetic-ad" } }),
      hold: ["ads.getAdSlot"],
      fulfil: { [AD]: "<p>Synthetic ad</p>" },
    });
    await page.getByText("Synthetic offer").waitFor();
    await expect.poll(() => placeholders(page).count()).toBe(1);
    await release(page);
    await page
      .frameLocator('iframe[title="Advertisement"]')
      .getByText("Synthetic ad")
      .waitFor();
    await expect.poll(() => placeholders(page).count()).toBe(0);
  });

  it("go away when the offer and the ad fail", async () => {
    const page = await pageFor(hash, {
      reject: ["earn.getOffers", "ads.getAdSlot"],
    });
    await page.getByText("Synthetic getAdSlot error").waitFor();
    await expect.poll(() => placeholders(page).count()).toBe(0);
  });
});

describe("placeholder for the latest withdrawal", () => {
  it("shows until the withdrawal loads", async () => {
    const page = await pageFor("#withdraw", {
      respond: respond({ "payment.getOngoingPayment": WITHDRAWAL }),
      hold: ["payment.getOngoingPayment"],
    });
    await page.getByText("Synthetic offer").waitFor();
    await expect.poll(() => placeholders(page).count()).toBe(4);
    await release(page);
    await page.getByRole("heading", { name: "Latest withdrawal" }).waitFor();
    expect(await placeholders(page).count()).toBe(0);
  });

  it("goes away when the withdrawal options fail", async () => {
    const page = await pageFor("#withdraw", {
      respond: respond(),
      reject: ["payment.getWithdrawInfo"],
    });
    await page.getByText("Synthetic offer").waitFor();
    await expect.poll(() => placeholders(page).count()).toBe(0);
  });
});
