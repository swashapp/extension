import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { pageFor } from "./harness";

type CallWindow = Window & {
  __uiHelperCalls?: { name: string; params: unknown[] }[];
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

function dialog(page: Page) {
  return page.getByRole("dialog");
}

async function openBackup(page: Page) {
  await page.getByRole("button", { name: "Back up" }).click();
  await page.getByRole("heading", { name: "Back up your account" }).waitFor();
}

describe("account backup", () => {
  it("loads the private key only while the backup dialog is open", async () => {
    const page = await pageFor("#settings");
    await page.getByRole("button", { name: "Back up" }).waitFor();
    expect(await calls(page, "wallet.get")).toEqual([]);
    await openBackup(page);
    await expect.poll(() => calls(page, "wallet.get")).toHaveLength(1);
  });

  it("downloads a backup file and confirms it", async () => {
    const page = await pageFor("#settings");
    await openBackup(page);
    await dialog(page).getByRole("button", { name: "Local file" }).click();
    await page.getByText("Backup file has been created").waitFor();
    expect(await calls(page, "backup.download")).toEqual([[]]);
  });

  it("shows an error and no confirmation when the download fails", async () => {
    const page = await pageFor("#settings", { reject: ["backup.download"] });
    await openBackup(page);
    await dialog(page).getByRole("button", { name: "Local file" }).click();
    await page.getByText("Synthetic download error").waitFor();
    expect(await page.getByText("Backup file has been created").count()).toBe(
      0,
    );
  });

  it.each([
    ["Dropbox", "dropbox"],
    ["Google Drive", "google_drive"],
  ])("reports a failed upload to %s", async (name, service) => {
    const page = await pageFor("#settings", {
      reject: ["backup.uploadToCloud"],
    });
    await openBackup(page);
    await dialog(page).getByRole("button", { name }).click();
    await page.getByText("Failed to upload the backup file").waitFor();
    expect(await calls(page, "backup.uploadToCloud")).toEqual([[service]]);
    expect(await page.getByText("Backup file has been uploaded").count()).toBe(
      0,
    );
  });
});

describe("master password change", () => {
  async function openPassword(page: Page) {
    await page.getByRole("button", { name: "Change", exact: true }).click();
    await page
      .getByRole("heading", { name: "Change master password" })
      .waitFor();
  }

  it("keeps Update disabled until both passwords match", async () => {
    const page = await pageFor("#settings");
    await openPassword(page);
    const update = dialog(page).getByRole("button", { name: "Update" });
    await dialog(page)
      .getByLabel("Master password", { exact: true })
      .fill("synthetic-one");
    const confirm = dialog(page).getByLabel("Confirm master password");
    await confirm.fill("synthetic-two");
    expect(await update.isDisabled()).toBe(true);
    await confirm.press("Enter");
    expect(
      await page.getByRole("button", { name: "Complete human check" }).count(),
    ).toBe(0);
    await confirm.fill("synthetic-one");
    await expect.poll(() => update.isEnabled()).toBe(true);
  });

  it("sends the new password with the emailed code", async () => {
    const page = await pageFor("#settings");
    await openPassword(page);
    await dialog(page)
      .getByLabel("Master password", { exact: true })
      .fill("synthetic-one");
    await dialog(page)
      .getByLabel("Confirm master password")
      .fill("synthetic-one");
    await dialog(page).getByRole("button", { name: "Update" }).click();
    await page.getByRole("button", { name: "Complete human check" }).click();
    await page.getByLabel("Digit 1 of 6").fill("123456");
    await page.getByRole("button", { name: "Set password" }).click();
    await page.getByText("Master password has been set").waitFor();
    expect(await calls(page, "user.verify")).toEqual([
      ["reset-password", "synthetic-token"],
    ]);
    expect(await calls(page, "user.resetPassword")).toEqual([
      ["person@example.test", "synthetic-one", "synthetic-request", "123456"],
    ]);
  });

  it("reports a rejected password change without confirming it", async () => {
    const page = await pageFor("#settings", {
      reject: ["user.resetPassword"],
    });
    await openPassword(page);
    await dialog(page)
      .getByLabel("Master password", { exact: true })
      .fill("synthetic-one");
    await dialog(page)
      .getByLabel("Confirm master password")
      .fill("synthetic-one");
    await dialog(page).getByRole("button", { name: "Update" }).click();
    await page.getByRole("button", { name: "Complete human check" }).click();
    await page.getByLabel("Digit 1 of 6").fill("123456");
    await page.getByRole("button", { name: "Set password" }).click();
    await page.getByText("Failed to set the master password").waitFor();
    expect(await page.getByText("Master password has been set").count()).toBe(
      0,
    );
  });
});

describe("phone verification", () => {
  async function verifyPhone(page: Page) {
    await page.getByRole("button", { name: "Verify phone" }).click();
    await page.getByRole("heading", { name: "Phone verification" }).waitFor();
    // Typed after the country code, which arrives with the location.
    const phone = dialog(page).getByLabel("Phone number");
    await expect.poll(() => phone.inputValue()).toBe("+1");
    await phone.press("End");
    await phone.pressSequentially("5550001234");
    await dialog(page).getByRole("button", { name: "Verify phone" }).click();
    await page.getByRole("button", { name: "Complete human check" }).click();
    await page.getByLabel("Digit 1 of 6").fill("123456");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
  }

  it("verifies a phone number with the texted code", async () => {
    const page = await pageFor("#settings");
    await verifyPhone(page);
    await page.getByText("Phone number has been updated").waitFor();
    expect(await calls(page, "user.verify")).toEqual([
      ["info", "synthetic-token", "phone", "+15550001234"],
    ]);
    expect(await calls(page, "user.updateVerifiedInfo")).toEqual([
      ["synthetic-request", "123456"],
    ]);
  });

  it("reports a rejected code and lets the member start again", async () => {
    const page = await pageFor("#settings", {
      reject: ["user.updateVerifiedInfo"],
    });
    await verifyPhone(page);
    await page.getByText("Failed to update the phone number").waitFor();
    expect(await page.getByText("Phone number has been updated").count()).toBe(
      0,
    );
    await dialog(page).getByRole("button", { name: "Back" }).click();
    await page.getByRole("button", { name: "Complete human check" }).click();
    await page.getByLabel("Digit 1 of 6").waitFor();
    expect(await calls(page, "user.verify")).toHaveLength(2);
  });
});
