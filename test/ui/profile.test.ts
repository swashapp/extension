import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { calls, pageFor } from "./harness";

const ANSWERS: [string, string][] = [
  ["Birth year", "1991"],
  ["Gender", "Synthetic gender"],
  ["Marital status", "Synthetic marital"],
  ["Household size", "Synthetic household"],
  ["Employment status", "Synthetic employment"],
  ["Income", "Synthetic income"],
  ["Occupational industry", "Synthetic industry"],
];

function question(page: Page, label: string) {
  return page.getByRole("combobox", { name: label });
}

async function choose(page: Page, label: string, option: string) {
  await question(page, label).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await page.getByRole("option").first().waitFor({ state: "detached" });
}

function save(page: Page) {
  return page.getByRole("button", { name: "Save profile" });
}

describe("profile", () => {
  it("shows the saved answers and how many questions are left", async () => {
    const page = await pageFor("#profile", {
      respond: { "user.getAdditionalInfo": { birth: 1991, gender: "g1" } },
    });
    await page.getByText("2 of 7 answered").waitFor();
    await page.getByText("Answer 5 short questions").waitFor();
    await expect
      .poll(() => question(page, "Gender").textContent())
      .toBe("Synthetic gender");
    await expect
      .poll(() => question(page, "Birth year").textContent())
      .toBe("1991");
  });

  it("enables saving only when every question has an answer", async () => {
    const page = await pageFor("#profile");
    await page.getByText("0 of 7 answered").waitFor();
    for (const [label, option] of ANSWERS.slice(0, -1)) {
      await choose(page, label, option);
      expect(await save(page).isDisabled()).toBe(true);
    }
    await choose(page, ...ANSWERS[ANSWERS.length - 1]);
    await expect.poll(() => save(page).isEnabled()).toBe(true);
  });

  it("saves exactly the chosen answers once", async () => {
    const page = await pageFor("#profile");
    await page.getByText("0 of 7 answered").waitFor();
    for (const [label, option] of ANSWERS) await choose(page, label, option);
    await save(page).click();
    await page.getByText("Profile has been updated", { exact: true }).waitFor();
    expect(await calls(page, "user.updateAdditionalInfo")).toEqual([
      [1991, "g1", "m1", "h1", "e1", "n1", "i1"],
    ]);
  });

  it("keeps the answers and shows the error when saving fails", async () => {
    const page = await pageFor("#profile", {
      reject: ["user.updateAdditionalInfo"],
    });
    await page.getByText("0 of 7 answered").waitFor();
    for (const [label, option] of ANSWERS) await choose(page, label, option);
    await save(page).click();
    await page
      .getByText("Synthetic updateAdditionalInfo error", { exact: true })
      .waitFor();
    for (const [label, option] of ANSWERS)
      expect(await question(page, label).textContent()).toBe(option);
    await expect.poll(() => save(page).isEnabled()).toBe(true);
    expect(
      await page.getByText("Profile has been updated", { exact: true }).count(),
    ).toBe(0);
  });

  it("keeps an answer chosen before the saved answers arrive", async () => {
    const page = await pageFor("#profile", {
      hold: ["user.getAdditionalInfo"],
    });
    await choose(page, "Gender", "Synthetic gender");
    expect(await question(page, "Gender").textContent()).toBe(
      "Synthetic gender",
    );
    await page.evaluate(() =>
      (window as Window & { __uiRelease?: () => void }).__uiRelease?.(),
    );
    await page.getByText("0 of 7 answered").waitFor();
    expect(await question(page, "Gender").textContent()).toBe(
      "Synthetic gender",
    );
  });
});
