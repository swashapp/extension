import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { calls, pageFor } from "./harness";

const EMAIL = "person@example.test";
const PASSWORD = "synthetic-one";
// MultiPageView sets the page state while rendering; pinned on its own below.
const WARNING = "Cannot update a component";

function continueButton(page: Page) {
  return page.getByRole("button", { name: "Continue", exact: true });
}

// Walks the sign-up steps up to the human check.
async function reachHumanCheck(page: Page) {
  await page.getByRole("button", { name: "Create an account" }).click();
  await page
    .getByText("I have read the Privacy Policy and Terms of Service")
    .click();
  await continueButton(page).click();
  await page.getByLabel("Email", { exact: true }).fill(EMAIL);
  await page.getByText("I can access this email address.").click();
  await page.getByText("I cannot change my email later.").click();
  await page.getByText("I cannot access my profile without it.").click();
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.getByLabel("Master password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Repeat master password").fill(PASSWORD);
  await page.getByRole("button", { name: "Set password" }).click();
}

// Continues from the human check to the code step.
async function reachCode(page: Page) {
  await page.getByRole("button", { name: "Complete human check" }).click();
  await page.getByLabel("Referral code (optional)").waitFor();
  await continueButton(page).click();
  await page.getByText("Check your email").waitFor();
}

async function submitCode(page: Page, code: string) {
  await page.getByLabel("Digit 1 of 6").fill(code);
  await page.getByRole("button", { name: "Submit" }).click();
}

function stopRejecting(page: Page) {
  return page.evaluate(() => {
    (window as Window & { __uiReject?: string[] }).__uiReject = [];
  });
}

describe("sign-up email verification", () => {
  it("sends the code once and registers once with the entered code", async () => {
    const page = await pageFor("#onboarding", { ignoreConsole: [WARNING] });
    await reachHumanCheck(page);
    await reachCode(page);
    expect(await calls(page, "user.verify")).toEqual([
      ["register", "synthetic-token", "email", EMAIL],
    ]);
    await submitCode(page, "123456");
    await page.getByRole("button", { name: "Skip for now" }).waitFor();
    expect(await calls(page, "user.register")).toEqual([
      [EMAIL, PASSWORD, "", "synthetic-request", "123456"],
    ]);
    expect(await calls(page, "user.login")).toHaveLength(1);
  });

  it("returns to the code step with the error when registering fails, and retries", async () => {
    const page = await pageFor("#onboarding", {
      reject: ["user.register"],
      ignoreConsole: [WARNING],
    });
    await reachHumanCheck(page);
    await reachCode(page);
    await submitCode(page, "123456");
    await page.getByText("Synthetic register error", { exact: true }).waitFor();
    await page.getByText("Check your email").waitFor();
    expect(await calls(page, "user.login")).toEqual([]);

    await stopRejecting(page);
    await submitCode(page, "654321");
    await page.getByRole("button", { name: "Skip for now" }).waitFor();
    expect(await calls(page, "user.register")).toEqual([
      [EMAIL, PASSWORD, "", "synthetic-request", "123456"],
      [EMAIL, PASSWORD, "", "synthetic-request", "654321"],
    ]);
    expect(await calls(page, "user.login")).toHaveLength(1);
  });

  it("returns to the human check with the error when sending the code fails", async () => {
    const page = await pageFor("#onboarding", {
      reject: ["user.verify"],
      ignoreConsole: [WARNING],
    });
    await reachHumanCheck(page);
    await page.getByRole("button", { name: "Complete human check" }).click();
    await page.getByText("Synthetic verify error", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Complete human check" }).waitFor();
    expect(await calls(page, "user.register")).toEqual([]);

    await stopRejecting(page);
    await reachCode(page);
    expect(await calls(page, "user.verify")).toHaveLength(2);
  });

  it("asks for a new code after the countdown and registers with its request", async () => {
    const page = await pageFor("#onboarding", { ignoreConsole: [WARNING] });
    await reachHumanCheck(page);
    // The countdown starts on the code step, so its timer is faked.
    await page.clock.install();
    await reachCode(page);
    await page.clock.runFor(121_000);
    await page.getByRole("button", { name: "Send a new code" }).click();
    await page.getByText("You can ask for a new one in").waitFor();
    expect(await calls(page, "user.resetVerify")).toEqual([
      ["email", "synthetic-request"],
    ]);
    await submitCode(page, "123456");
    await page.getByRole("button", { name: "Skip for now" }).waitFor();
    expect(await calls(page, "user.register")).toEqual([
      [EMAIL, PASSWORD, "", "synthetic-request-2", "123456"],
    ]);
  });
});

describe("onboarding steps", () => {
  it("moves on from the human check without a React render warning", async () => {
    const page = await pageFor("#onboarding");
    await reachHumanCheck(page);
    await page.getByRole("button", { name: "Complete human check" }).click();
    await expect
      .poll(async () => (await calls(page, "user.verify")).length)
      .toBeGreaterThan(0);
  });
});
