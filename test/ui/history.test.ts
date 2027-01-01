import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor, PageOptions } from "./harness";

const DATE = "2026/11/24 10:00:00 +0000";

function earning(index: number) {
  return { date: DATE, module: `synthetic${index}`, amount: "12.5000" };
}

// The real History page in the dashboard, for a member who is ready.
async function history(options: PageOptions = {}): Promise<Page> {
  const page = await pageFor(`#${DASHBOARD_PATHS.history}`, {
    ...options,
    page: "dashboard.html",
    respond: { "coordinator.get:stage": "ready", ...options.respond },
  });
  await reports(page).waitFor();
  return page;
}

function reports(page: Page) {
  return page.getByRole("region", { name: "History reports" });
}

function release(page: Page) {
  return page.evaluate(() =>
    (window as Window & { __uiRelease?: () => void }).__uiRelease?.(),
  );
}

describe("history", () => {
  it("loads each report from its own category, starting at the first page", async () => {
    const page = await history();
    for (const tab of ["Withdrawals", "Referral bonuses", "Donations"]) {
      await reports(page).getByRole("tab", { name: tab }).click();
      await reports(page)
        .getByText(`No ${tab.toLowerCase()} yet`, { exact: true })
        .waitFor();
    }
    await reports(page).getByRole("tab", { name: "Offers" }).click();
    await reports(page).getByText("No offers yet", { exact: true }).waitFor();
    expect(await calls(page, "payment.getHistory")).toEqual([
      ["payment", 0, 10],
      ["withdraw", 0, 10],
      ["referral", 0, 10],
      ["donate", 0, 10],
    ]);
    expect(await calls(page, "earn.getHistory")).toEqual([["all", 0, 10]]);
  });

  it("lists earnings with their amount and count", async () => {
    const page = await history({
      respond: {
        "payment.getHistory:payment": { data: [earning(1)], total: 1 },
      },
    });
    await reports(page).getByText("Synthetic1", { exact: true }).waitFor();
    await reports(page).getByText("+12.5 SWASH", { exact: true }).waitFor();
    await reports(page).getByText("1 earning", { exact: true }).waitFor();
    await reports(page).getByText("24 Nov 2026", { exact: true }).waitFor();
  });

  it("shows an empty state for a report with no rows", async () => {
    const page = await history();
    await reports(page).getByText("No earnings yet", { exact: true }).waitFor();
  });

  it("links a withdrawal status to its transaction on the network explorer", async () => {
    const page = await history({
      respond: {
        "payment.getHistory:withdraw": {
          data: [
            {
              date: DATE,
              receiver: `0x${"d".repeat(40)}`,
              network: "Synthetic network",
              token: "SYN",
              amount: "100",
              status: "success",
              txHash: "0xsynthetic",
            },
          ],
          total: 1,
        },
      },
    });
    await reports(page).getByRole("tab", { name: "Withdrawals" }).click();
    const link = reports(page).getByRole("link", { name: "Success" });
    await link.waitFor();
    expect(await link.getAttribute("href")).toBe(
      "https://explorer.example.test/tx/0xsynthetic",
    );
    await reports(page).getByText("100 SYN", { exact: true }).waitFor();
  });

  it("asks for the next page of a long report", async () => {
    const page = await history({
      respond: {
        "payment.getHistory:payment": {
          data: Array.from({ length: 10 }, (_, index) => earning(index)),
          total: 15,
        },
      },
    });
    await reports(page).getByText("15 earnings", { exact: true }).waitFor();
    await reports(page).getByRole("button", { name: "Next page" }).click();
    await expect
      .poll(() => calls(page, "payment.getHistory"))
      .toEqual([
        ["payment", 0, 10],
        ["payment", 1, 10],
      ]);
  });

  it("filters offers by the chosen status", async () => {
    const page = await history();
    await reports(page).getByRole("tab", { name: "Offers" }).click();
    await reports(page).getByText("No offers yet", { exact: true }).waitFor();
    await reports(page).getByRole("combobox", { name: "Filter by" }).click();
    await page.getByRole("option", { name: "completed" }).click();
    await expect
      .poll(() => calls(page, "earn.getHistory"))
      .toEqual([
        ["all", 0, 10],
        ["completed", 0, 10],
      ]);
  });

  it("stops loading after a report fails to load", async () => {
    const page = await history({ reject: ["payment.getHistory"] });
    await page
      .getByText("Synthetic getHistory error", { exact: true })
      .waitFor();
    await expect
      .poll(() => reports(page).getByRole("progressbar").count(), {
        timeout: 2000,
      })
      .toBe(0);
  });

  it("does not show the previous report's count while the next report loads", async () => {
    const page = await history({
      hold: ["payment.getHistory"],
      respond: {
        "payment.getHistory:payment": {
          data: [earning(1), earning(2), earning(3)],
          total: 3,
        },
      },
    });
    await expect
      .poll(async () => (await calls(page, "payment.getHistory")).length)
      .toBe(1);
    await release(page);
    await reports(page).getByText("3 earnings", { exact: true }).waitFor();
    // Records every state the page could paint, however short.
    await page.evaluate(() => {
      const state = window as Window & { __staleCount?: boolean };
      state.__staleCount = false;
      new MutationObserver(() => {
        if (document.body.textContent?.includes("3 withdrawals"))
          state.__staleCount = true;
      }).observe(document.body, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
    await reports(page).getByRole("tab", { name: "Withdrawals" }).click();
    await expect
      .poll(async () => (await calls(page, "payment.getHistory")).length)
      .toBe(2);
    await reports(page).getByRole("progressbar").waitFor();
    expect(
      await page.evaluate(
        () => (window as Window & { __staleCount?: boolean }).__staleCount,
      ),
    ).toBe(false);
    await release(page);
  });
});
