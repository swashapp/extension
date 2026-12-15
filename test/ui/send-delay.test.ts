import { describe, expect, it } from "vitest";

import { calls, pageFor } from "./harness";

const LABEL = "Delay my data by";
const FIVE_MINUTES = { "preferences.get:delay": 300000 };

describe("sending delay", () => {
  it("shows the stored delay in minutes", async () => {
    const page = await pageFor("#data", { respond: FIVE_MINUTES });
    await expect
      .poll(() => page.getByLabel(LABEL, { exact: true }).inputValue())
      .toBe("5 minutes");
  });

  it("saves a longer delay in milliseconds", async () => {
    const page = await pageFor("#data", { respond: FIVE_MINUTES });
    const field = page.getByLabel(LABEL, { exact: true });
    await expect.poll(() => field.inputValue()).toBe("5 minutes");
    await page.getByRole("button", { name: "More delay my data by" }).click();
    await expect.poll(() => field.inputValue()).toBe("6 minutes");
    expect(await calls(page, "preferences.set")).toEqual([["delay", 360000]]);
  });

  it("saves no delay when lowered to zero", async () => {
    const page = await pageFor("#data", {
      respond: { "preferences.get:delay": 60000 },
    });
    const field = page.getByLabel(LABEL, { exact: true });
    await expect.poll(() => field.inputValue()).toBe("1 minute");
    await page.getByRole("button", { name: "Less delay my data by" }).click();
    await expect
      .poll(async () => calls(page, "preferences.set"))
      .toEqual([["delay", 0]]);
  });

  it("caps a typed delay at 60 minutes", async () => {
    const page = await pageFor("#data", { respond: FIVE_MINUTES });
    const field = page.getByLabel(LABEL, { exact: true });
    await expect.poll(() => field.inputValue()).toBe("5 minutes");
    await field.fill("90");
    await expect.poll(() => field.inputValue()).toBe("60 minutes");
    expect(await calls(page, "preferences.set")).toEqual([["delay", 3600000]]);
  });

  it("keeps the old delay and shows the error when saving fails", async () => {
    const page = await pageFor("#data", {
      respond: FIVE_MINUTES,
      reject: ["preferences.set"],
    });
    const field = page.getByLabel(LABEL, { exact: true });
    await expect.poll(() => field.inputValue()).toBe("5 minutes");
    await page.getByRole("button", { name: "More delay my data by" }).click();
    await page.getByText("Synthetic set error", { exact: true }).waitFor();
    expect(await field.inputValue()).toBe("5 minutes");
  });
});
