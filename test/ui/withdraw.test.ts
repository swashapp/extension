import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { pageFor } from "./harness";

const WALLET = `0x${"c".repeat(40)}`;
const TOKEN = `0x${"b".repeat(40)}`;

type CallWindow = Window & {
  __uiHelperCalls?: { name: string; params: unknown[] }[];
  __uiRelease?: () => void;
};

function calls(page: Page, name: string) {
  return page.evaluate(
    (name) =>
      ((window as CallWindow).__uiHelperCalls ?? [])
        .filter((call) => call.name === name)
        .map((call) => call.params),
    name,
  );
}

// Fills a valid withdrawal and waits for the approximate amount.
async function fillWithdrawal(page: Page, value = "150") {
  await page.getByText("Minimum 100 SWASH").waitFor();
  await amount(page).fill(value);
  await page.getByLabel("Paste wallet address").fill(WALLET);
  await page.getByText("~ 0.5").waitFor();
}

function amount(page: Page) {
  return page.getByRole("textbox", { name: "Amount to withdraw" });
}

function review(page: Page) {
  return page.getByRole("button", { name: "Review withdrawal" });
}

function dialog(page: Page) {
  return page.getByRole("dialog", { name: "Review withdrawal" });
}

describe("crypto withdrawal", () => {
  it("enables review only for a valid amount and wallet address", async () => {
    const page = await pageFor("#withdraw");
    await page.getByText("Minimum 100 SWASH").waitFor();
    await amount(page).fill("50");
    await page.getByLabel("Paste wallet address").fill(WALLET);
    await expect.poll(() => review(page).isDisabled()).toBe(true);
    await amount(page).fill("150");
    await page.getByLabel("Paste wallet address").fill("0x123");
    await expect.poll(() => review(page).isDisabled()).toBe(true);
    await page.getByLabel("Paste wallet address").fill(WALLET);
    await expect.poll(() => review(page).isEnabled()).toBe(true);
  });

  it("shows the withdrawal details and sends nothing before confirming", async () => {
    const page = await pageFor("#withdraw");
    await fillWithdrawal(page);
    await review(page).click();
    const details = dialog(page);
    await details.waitFor();
    expect(await details.locator("dd").allTextContents()).toEqual([
      "150 SWASH",
      "5 SWASH",
      "~ 0.5 SYN",
      "Synthetic network",
      "SYN",
      WALLET,
    ]);
    // The approximate amount is for the amount after the fee.
    expect((await calls(page, "payment.convertSwashAmount")).at(-1)).toEqual([
      "137",
      TOKEN,
      145,
    ]);
    expect(await calls(page, "payment.withdrawByCrypto")).toEqual([]);
  });

  it("sends nothing when the review is dismissed", async () => {
    const page = await pageFor("#withdraw");
    await fillWithdrawal(page);
    await review(page).click();
    await dialog(page).waitFor();
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "detached" });
    expect(await calls(page, "payment.withdrawByCrypto")).toEqual([]);
  });

  it("sends the reviewed withdrawal and confirms it", async () => {
    const page = await pageFor("#withdraw");
    await fillWithdrawal(page);
    await review(page).click();
    await dialog(page).getByRole("button", { name: "Withdraw" }).click();
    await page.getByText("Token has been withdrawn").waitFor();
    await dialog(page).waitFor({ state: "detached" });
    expect(await calls(page, "payment.withdrawByCrypto")).toEqual([
      [WALLET, 150, 137, TOKEN],
    ]);
  });

  it("keeps the review open and shows the error when the withdrawal fails", async () => {
    const page = await pageFor("#withdraw", {
      reject: ["payment.withdrawByCrypto"],
    });
    await fillWithdrawal(page);
    await review(page).click();
    await dialog(page).getByRole("button", { name: "Withdraw" }).click();
    await page.getByText("Synthetic withdrawByCrypto error").waitFor();
    expect(await page.getByText("Token has been withdrawn").count()).toBe(0);
    expect(await dialog(page).isVisible()).toBe(true);
    await expect
      .poll(() =>
        dialog(page).getByRole("button", { name: "Withdraw" }).isEnabled(),
      )
      .toBe(true);
  });

  it("sends one withdrawal when Withdraw is clicked twice", async () => {
    const page = await pageFor("#withdraw", {
      hold: ["payment.withdrawByCrypto"],
    });
    await fillWithdrawal(page);
    await review(page).click();
    await dialog(page).getByRole("button", { name: "Withdraw" }).dblclick();
    await page.evaluate(() => (window as CallWindow).__uiRelease?.());
    await page.getByText("Token has been withdrawn").waitFor();
    expect(await calls(page, "payment.withdrawByCrypto")).toHaveLength(1);
  });

  it("shows the computed receiving amount when review opens early", async () => {
    const page = await pageFor("#withdraw");
    await page.getByText("Minimum 100 SWASH").waitFor();
    await page.getByLabel("Paste wallet address").fill(WALLET);
    await amount(page).fill("150");
    // Within the 500 ms before the approximate amount is asked for.
    await review(page).click();
    const receiving = dialog(page).locator("dd").nth(2);
    await expect
      .poll(() => receiving.textContent(), { timeout: 2000 })
      .toBe("~ 0.5 SYN");
  });

  it("asks an unverified member to verify instead of reviewing", async () => {
    const page = await pageFor("#withdraw-unverified");
    await fillWithdrawal(page);
    await review(page).click();
    await page
      .getByRole("dialog", { name: "Get verified to withdraw" })
      .waitFor();
    expect(await dialog(page).count()).toBe(0);
    expect(await calls(page, "payment.withdrawByCrypto")).toEqual([]);
  });
});
