import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { calls, pageFor, PageOptions } from "./harness";

const EMAIL = "person@example.test";
const PASSWORD = "synthetic-one";
const MERGEABLE = {
  "user.getMigrationStatus": {
    migratable: true,
    mergeable: true,
    email: EMAIL,
    balance: "10",
    withdrawn: "2",
  },
};

function start(page: Page) {
  return page.getByRole("button", { name: "Take me to V3" });
}

function setPassword(page: Page) {
  return page.getByRole("button", { name: "Set password" });
}

// Opens the upgrade dialog and fills a valid master password.
async function fillPassword(options: PageOptions = {}) {
  const page = await pageFor("#upgrade", options);
  await start(page).click();
  await page
    .getByPlaceholder("Enter your master password", { exact: true })
    .fill(PASSWORD);
  await page
    .getByPlaceholder("Enter your master password again")
    .fill(PASSWORD);
  await page.getByText("I cannot access my profile without it.").click();
  return page;
}

function congrats(page: Page) {
  return page.getByText("Congrats, you have successfully");
}

describe("upgrade to v3", () => {
  it("enables the password step only for matching passwords and the confirmation", async () => {
    const page = await pageFor("#upgrade");
    await start(page).click();
    await page
      .getByPlaceholder("Enter your master password", { exact: true })
      .fill(PASSWORD);
    await page
      .getByPlaceholder("Enter your master password again")
      .fill("synthetic-two");
    await page.getByText("I cannot access my profile without it.").click();
    expect(await setPassword(page).isDisabled()).toBe(true);
    await page
      .getByPlaceholder("Enter your master password again")
      .fill(PASSWORD);
    await expect.poll(() => setPassword(page).isEnabled()).toBe(true);
    expect(await calls(page, "user.migrate")).toEqual([]);
  });

  it("migrates once with the email and master password, then logs in", async () => {
    const page = await fillPassword();
    await setPassword(page).click();
    await congrats(page).waitFor();
    expect(await calls(page, "user.migrate")).toEqual([[EMAIL, PASSWORD]]);
    expect(await calls(page, "user.login")).toHaveLength(1);
    expect(await calls(page, "user.merge")).toEqual([]);
  });

  it("merges the old balance after migrating a mergeable account", async () => {
    const page = await fillPassword({ respond: MERGEABLE });
    await setPassword(page).click();
    await congrats(page).waitFor();
    await expect.poll(() => calls(page, "user.merge")).toEqual([["10", "2"]]);
  });

  it("tells the member when merging the old balance fails", async () => {
    const page = await fillPassword({
      respond: MERGEABLE,
      reject: ["user.merge"],
    });
    await setPassword(page).click();
    await page.getByText("Synthetic merge error", { exact: true }).waitFor();
  });

  it("stays on the password step with the error when migration fails", async () => {
    const page = await fillPassword({ reject: ["user.migrate"] });
    await setPassword(page).click();
    await page.getByText("Synthetic migrate error", { exact: true }).waitFor();
    await expect.poll(() => setPassword(page).isEnabled()).toBe(true);
    expect(await congrats(page).count()).toBe(0);
    expect(await calls(page, "user.login")).toEqual([]);
  });

  it.each([
    ["Accept", true],
    ["Decline", false],
  ])(
    "asks for consent last and opens the wallet after %s",
    async (name, on) => {
      const page = await fillPassword();
      await setPassword(page).click();
      await page.getByRole("button", { name: "Use Swash" }).click();
      await page.getByRole("heading", { name: "Welcome to Swash" }).waitFor();
      expect(await calls(page, "coordinator.set")).toEqual([]);
      await page.getByRole("button", { name, exact: true }).click();
      await expect
        .poll(() => calls(page, "dashboard.update"))
        .toEqual([["/earnings"]]);
      expect(await calls(page, "coordinator.set")).toEqual([["isActive", on]]);
      await page.getByRole("dialog").waitFor({ state: "detached" });
    },
  );

  it("sends a member who cannot migrate to onboarding", async () => {
    const page = await pageFor("#upgrade", {
      respond: {
        "user.getMigrationStatus": { migratable: false, email: EMAIL },
      },
    });
    await expect
      .poll(() => calls(page, "dashboard.update"))
      .toEqual([["/onboarding"]]);
    expect(await calls(page, "wallet.assign")).toEqual([[{}]]);
    expect(await calls(page, "cache.setTempEmail")).toEqual([[EMAIL]]);
    expect(await calls(page, "coordinator.set")).toEqual([
      ["stage", "onboarding"],
    ]);
  });

  it("lets the member try again after the migration status fails to load", async () => {
    const page = await pageFor("#upgrade", {
      reject: ["user.getMigrationStatus"],
    });
    await page
      .getByText("Failed to get your migration status", { exact: false })
      .waitFor();
    await expect.poll(() => start(page).isEnabled()).toBe(true);
  });
});
