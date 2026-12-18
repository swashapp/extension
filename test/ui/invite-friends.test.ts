import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS, WEBSITE_URLs } from "@/paths";

import { calls, pageFor, PageOptions } from "./harness";

const LINK = {
  id: "link-1",
  title: "Synthetic friends",
  referral_share: 60,
  registrations: 3,
  code: "SYNCODE",
  is_default: true,
};
const SECOND = {
  ...LINK,
  id: "link-2",
  title: "Synthetic club",
  referral_share: 30,
  code: "SYNCLUB",
  is_default: false,
};

// The real Invite friends page in the dashboard, for a member who is ready.
async function invite(options: PageOptions = {}): Promise<Page> {
  const page = await pageFor(`#${DASHBOARD_PATHS.inviteFriends}`, {
    ...options,
    page: "dashboard.html",
    respond: {
      "coordinator.get:stage": "ready",
      "user.getReferralLinks": [LINK, SECOND],
      "user.getReferralSummary": {
        registrations: 3,
        default_link: LINK,
      },
      "payment.getReferralReward": { reward: "12.5" },
      ...options.respond,
    },
  });
  await page
    .getByRole("heading", { name: "Your referral link", exact: true })
    .waitFor();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  return page;
}

function links(page: Page) {
  return page.getByRole("region", { name: "Your links" });
}

describe("invite friends", () => {
  it("shows the default referral link, the bonus and the invited friends", async () => {
    const page = await invite();
    const field = page.getByRole("textbox", { name: "Your referral link" });
    await expect
      .poll(() => field.inputValue())
      .toBe(`${WEBSITE_URLs.download}?referral_code=${LINK.code}`);
    const bonus = page.getByRole("region", { name: "Referral bonus" });
    await expect.poll(() => bonus.textContent()).toContain("12.5 SWASH");
    await page.getByText("Invited friends: 3", { exact: true }).waitFor();
  });

  it("copies the default referral link", async () => {
    const page = await invite();
    const field = page.getByRole("textbox", { name: "Your referral link" });
    await expect.poll(() => field.inputValue()).toContain(LINK.code);
    await page.getByRole("button", { name: "Copy", exact: true }).click();
    await page.getByText("Text copied successfully", { exact: true }).waitFor();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `${WEBSITE_URLs.download}?referral_code=${LINK.code}`,
    );
  });

  it("does not claim a link was copied when there is no default link", async () => {
    const page = await invite({
      respond: { "user.getReferralSummary": { registrations: 0 } },
    });
    await page
      .getByLabel("Your referral link", { exact: true })
      .and(page.locator('[value="You should set a default referral link"]'))
      .waitFor();
    await page.getByRole("button", { name: "Copy", exact: true }).click();
    // Give a wrong confirmation time to appear before checking for it.
    await page.waitForTimeout(300);
    expect(
      await page.getByText("Text copied successfully", { exact: true }).count(),
    ).toBe(0);
  });

  it("makes another link the default and refreshes the summary", async () => {
    const page = await invite();
    const row = links(page).getByRole("row", { name: /Synthetic club/ });
    await row.getByRole("button", { name: "Set as default" }).click();
    await row.getByText("Default", { exact: true }).waitFor();
    expect(await calls(page, "user.setDefaultReferralLink")).toEqual([
      [SECOND.id],
    ]);
    await expect
      .poll(async () => (await calls(page, "user.getReferralSummary")).length)
      .toBe(2);
  });

  it("does not say a link was created when it only changed the default", async () => {
    const page = await invite();
    const row = links(page).getByRole("row", { name: /Synthetic club/ });
    await row.getByRole("button", { name: "Set as default" }).click();
    await row.getByText("Default", { exact: true }).waitFor();
    expect(
      await page
        .getByText("Referral link has been created", { exact: true })
        .count(),
    ).toBe(0);
  });

  it("creates a named link with the chosen split", async () => {
    const page = await invite();
    await links(page).getByRole("button", { name: "New link" }).click();
    const create = page.getByRole("button", { name: "Create link" });
    expect(await create.isDisabled()).toBe(true);
    await page.getByLabel("Link name").fill("Synthetic team");
    await create.click();
    await page
      .getByText("Referral link has been created", { exact: true })
      .waitFor();
    expect(await calls(page, "user.addReferralLink")).toEqual([
      ["Synthetic team", 20, false],
    ]);
    await links(page)
      .getByRole("row", { name: /Synthetic team/ })
      .waitFor();
  });

  it("keeps the new-link form open with the error when creating the link fails", async () => {
    const page = await invite({ reject: ["user.addReferralLink"] });
    await links(page).getByRole("button", { name: "New link" }).click();
    const name = page.getByLabel("Link name");
    await name.fill("Synthetic team");
    await page.getByRole("button", { name: "Create link" }).click();
    await page
      .getByText("Synthetic addReferralLink error", { exact: true })
      .waitFor();
    // Give the form time to close if it is going to.
    await page.waitForTimeout(500);
    expect(await name.isVisible()).toBe(true);
    expect(await name.inputValue()).toBe("Synthetic team");
  });

  it("shows the page without links when loading them fails", async () => {
    const page = await invite({
      reject: [
        "user.getReferralLinks",
        "user.getReferralSummary",
        "payment.getReferralReward",
      ],
    });
    await page
      .getByText("Synthetic getReferralLinks error", { exact: true })
      .waitFor();
    expect(await links(page).getByRole("row").count()).toBe(1);
    expect(
      await page
        .getByRole("textbox", { name: "Your referral link" })
        .inputValue(),
    ).toBe("You should set a default referral link");
  });
});
