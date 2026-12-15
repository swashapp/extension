import { describe, expect, it } from "vitest";

import { pageFor } from "./harness";

describe("onboarding master password", () => {
  it("does not continue while the passwords differ", async () => {
    const page = await pageFor("#set-password");
    await page
      .getByLabel("Master password", { exact: true })
      .fill("synthetic-one");
    await page.getByLabel("Repeat master password").fill("synthetic-two");
    const next = page.getByRole("button", { name: "Set password" });
    expect(await next.isDisabled()).toBe(true);
    expect(await page.locator("output").textContent()).toBe("");
  });

  it("does not continue with an empty password", async () => {
    const page = await pageFor("#set-password");
    expect(
      await page.getByRole("button", { name: "Set password" }).isDisabled(),
    ).toBe(true);
  });

  it("stores the matching password and continues", async () => {
    const page = await pageFor("#set-password");
    await page
      .getByLabel("Master password", { exact: true })
      .fill("synthetic-one");
    await page.getByLabel("Repeat master password").fill("synthetic-one");
    await page.getByRole("button", { name: "Set password" }).click();
    await expect
      .poll(() => page.locator("output").textContent())
      .toBe("password:synthetic-one,next");
  });
});
