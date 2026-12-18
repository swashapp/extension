import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor, PageOptions } from "./harness";

// A synthetic backup in the format used after version 1.0.8.
const LEGACY_BACKUP = {
  configs: { version: "1.0.9", salt: "synthetic-salt" },
  profile: { encryptedWallet: "synthetic-encrypted-wallet" },
};
const MERGEABLE = { mergeable: true, balance: "5", withdrawn: "1" };

// The merge flow in the real Settings page, up to the restore options.
async function mergeOptions(options: PageOptions = {}): Promise<Page> {
  const page = await pageFor(`#${DASHBOARD_PATHS.settings}`, {
    ...options,
    page: "dashboard.html",
    respond: { "coordinator.get:stage": "ready", ...options.respond },
  });
  await page.getByRole("button", { name: "Merge", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("heading", { name: "Merge older accounts" }).waitFor();
  const start = dialog.getByRole("button", { name: "Start", exact: true });
  for (const box of await dialog.getByRole("checkbox").all()) {
    expect(await start.isDisabled()).toBe(true);
    await box.check();
  }
  await start.click();
  await dialog.getByText("Local file", { exact: true }).waitFor();
  return page;
}

function upload(page: Page, content: unknown) {
  return page
    .getByRole("dialog")
    .locator('input[type="file"]')
    .setInputFiles({
      name: "synthetic-backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(content)),
    });
}

describe("merging an older account", () => {
  it("merges the account in a backup file after all three confirmations", async () => {
    const page = await mergeOptions({
      respond: { "user.getMigrationStatus": MERGEABLE },
    });
    await upload(page, LEGACY_BACKUP);
    await page.getByText("Account has been merged", { exact: true }).waitFor();
    const encrypted = {
      encrypted: {
        data: "synthetic-encrypted-wallet",
        password: "synthetic-salt",
      },
    };
    expect(await calls(page, "user.getMigrationStatus")).toEqual([[encrypted]]);
    expect(await calls(page, "user.merge")).toEqual([["5", "1", encrypted]]);
    await expect
      .poll(async () => (await calls(page, "user.getMergeHistory")).length)
      .toBe(2);
  });

  it("shows the error and no confirmation when merging fails", async () => {
    const page = await mergeOptions({
      reject: ["user.merge"],
      respond: { "user.getMigrationStatus": MERGEABLE },
    });
    await upload(page, LEGACY_BACKUP);
    await page.getByText("Synthetic merge error", { exact: true }).waitFor();
    expect(
      await page.getByText("Account has been merged", { exact: true }).count(),
    ).toBe(0);
  });

  it("tells the member when the account in the file cannot be merged", async () => {
    const page = await mergeOptions({
      respond: { "user.getMigrationStatus": { mergeable: false } },
    });
    await upload(page, LEGACY_BACKUP);
    await expect
      .poll(async () => (await calls(page, "user.getMigrationStatus")).length)
      .toBe(1);
    // The open dialog hides the page root from the accessibility tree, so
    // `getByRole` cannot see the toast; match its role attribute instead.
    await page.locator('[role="alert"]').first().waitFor({ timeout: 2000 });
    expect(await calls(page, "user.merge")).toEqual([]);
  });

  it("reports a backup file that is not valid", async () => {
    const page = await mergeOptions();
    await upload(page, { configs: { version: "1.0.9", salt: "synthetic" } });
    await page.getByText("Backup file is not valid", { exact: true }).waitFor();
    expect(await calls(page, "user.getMigrationStatus")).toEqual([]);
  });

  it("closes the private key dialog after merging with a private key", async () => {
    const page = await mergeOptions({
      respond: { "user.getMigrationStatus": MERGEABLE },
    });
    await page.getByRole("button", { name: "Paste private key" }).click();
    const key = `0x${"2".repeat(64)}`;
    await page.getByLabel("Enter your private key below:").fill(key);
    await page.getByRole("button", { name: "Restore", exact: true }).click();
    await page.getByText("Account has been merged", { exact: true }).waitFor();
    expect(await calls(page, "user.merge")).toEqual([
      ["5", "1", { privateKey: key }],
    ]);
    await page
      .getByLabel("Enter your private key below:")
      .waitFor({ state: "detached", timeout: 2000 });
  });
});
