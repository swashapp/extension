import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor, PageOptions, setActiveElsewhere } from "./harness";

// The real dashboard page of a member whose Swash is on or off.
function dashboard(path: string, isActive: boolean, options: PageOptions = {}) {
  return pageFor(`#${path}`, {
    ...options,
    page: "dashboard.html",
    respond: { "coordinator.get:stage": "ready" },
    globals: { __uiCoordinator: { isActive }, ...options.globals },
  });
}

const question = (page: Page) =>
  page.getByRole("dialog", { name: "Welcome to Swash" });
const press = (page: Page, name: string) =>
  question(page).getByRole("button", { name, exact: true }).click();
// Waits until Privacy settings shows that Swash is on or off, in words and on
// its toggle.
const shows = async (page: Page, on: boolean) => {
  await page
    .getByRole("region", { name: "Privacy settings" })
    .getByText(on ? "Swash is on" : "Swash is off", { exact: true })
    .waitFor();
  expect(await toggle(page).isEnabled()).toBe(true);
  expect(await toggle(page).isChecked()).toBe(on);
};
const grant = (page: Page) => page.getByRole("button", { name: "Grant" });
const toggle = (page: Page) =>
  page.getByRole("checkbox", { name: /^Swash( is (on|off))?$/ });

// The wording the data partner approved. A failure here means the text needs
// a new approval, not a new expectation.
const APPROVED = [
  "Welcome to Swash",
  "Passive Earning & Data Usage",
  "Swash provides Passive Earning to help you earn rewards from the data you create as you browse.",
  "To provide this service, we collect and process browsing information, including visited URLs, advertisements and ad interactions, clickstream data, IP addresses, and related web activity. Once enabled, Passive Earning operates continuously.",
  "We assign a unique identifier to your extension to support the services and manage data processing.",
  "Data Sharing & Market Research",
  "By accepting, you allow SwashData Tech Oy and its affiliated companies to process browsing information and share data and insights with third parties for market research, including insights about websites visited and advertising interactions, as described in our Privacy Policy.",
  "Key Points",
  "Sharing is optional; you can withdraw consent anytime in privacy settings.",
  "We use aggregated insights to power our affiliate & partners products and services.",
  "By clicking “Accept” you agree to the data usage as described here and in the Privacy Policy.",
  "By using Swash, you confirm that you are 18 or older and agree to the Terms of Use.",
  "Decline",
  "Accept",
];

// Turns the switch on from off, up to the question.
async function asked(options: PageOptions = {}) {
  const page = await dashboard(DASHBOARD_PATHS.data, false, options);
  await shows(page, false);
  await toggle(page).click();
  await question(page).waitFor();
  return page;
}

describe("consent question", () => {
  it("shows the approved wording and links", async () => {
    const page = await asked();
    const lines = (await question(page).innerText())
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    expect(lines).toEqual(APPROVED);
    const links = await question(page)
      .getByRole("link")
      .evaluateAll((all) =>
        all.map((a) => [
          a.textContent,
          new URL((a as HTMLLinkElement).href).pathname,
        ]),
      );
    expect(links).toEqual([
      ["Privacy Policy", "/privacy-policy"],
      ["Privacy Policy", "/privacy-policy"],
      ["Terms of Use", "/terms-use"],
    ]);
  });

  it("gives both answers the same size", async () => {
    const page = await asked();
    const sizes = await question(page)
      .getByRole("button")
      .evaluateAll((all) =>
        all.map((b) => {
          const { width, height, top } = b.getBoundingClientRect();
          return [width, height, top];
        }),
      );
    expect(sizes).toHaveLength(2);
    expect(sizes[0]).toEqual(sizes[1]);
  });

  it("shows all of the text at once in a laptop window", async () => {
    const page = await asked();
    await page.setViewportSize({ width: 1366, height: 650 });
    const { clientHeight, scrollHeight } = await question(page).evaluate(
      ({ clientHeight, scrollHeight }) => ({ clientHeight, scrollHeight }),
    );
    expect(scrollHeight).toBeLessThanOrEqual(clientHeight);
  });

  it.each([
    [1280, 600],
    [640, 360],
    [390, 700],
    [320, 568],
  ])(
    "keeps the agreement and both answers on screen at %i by %i",
    async (width, height) => {
      const page = await asked();
      await page.setViewportSize({ width, height });
      const dialog = await question(page).boundingBox();
      for (const part of [
        question(page).getByText("By clicking “Accept” you agree"),
        question(page).getByText("By using Swash, you confirm"),
        question(page).getByRole("button", { name: "Decline" }),
        question(page).getByRole("button", { name: "Accept" }),
      ]) {
        const box = (await part.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(dialog!.y);
        expect(box.y + box.height).toBeLessThanOrEqual(
          dialog!.y + dialog!.height,
        );
      }
      // The rest of the text is reached by scrolling, above the answer.
      const last = question(page).getByText("We use aggregated insights");
      await question(page).evaluate((el) => el.scrollTo(0, el.scrollHeight));
      const end = (await last.boundingBox())!;
      const agreement = (await question(page)
        .getByText("By clicking “Accept” you agree")
        .boundingBox())!;
      expect(end.y).toBeGreaterThanOrEqual(dialog!.y);
      expect(end.y + end.height).toBeLessThanOrEqual(agreement.y);
    },
  );

  it("cannot be dismissed without an answer", async () => {
    const page = await asked();
    await page.keyboard.press("Escape");
    await page.mouse.click(5, 5);
    expect(await question(page).isVisible()).toBe(true);
    expect(await calls(page, "coordinator.set")).toEqual([]);
  });

  it("stays open with the error when the answer is not saved", async () => {
    const page = await asked({ reject: ["coordinator.set"] });
    await press(page, "Accept");
    await page.getByText("Synthetic set error", { exact: true }).waitFor();
    expect(await question(page).isVisible()).toBe(true);
    await shows(page, false);
  });

  it.each([true, false])(
    "is not shown to an existing member whose Swash is on: %s",
    async (isActive) => {
      const page = await dashboard(DASHBOARD_PATHS.data, isActive);
      await shows(page, isActive);
      await page.waitForTimeout(300);
      expect(await question(page).count()).toBe(0);
      expect(await calls(page, "coordinator.set")).toEqual([]);
    },
  );
});

describe("the last onboarding step", () => {
  // Logs in a new browser, up to the consent step.
  async function lastStep(reject: string[] = []) {
    const page = await pageFor(`#${DASHBOARD_PATHS.onboarding}`, {
      reject,
      page: "dashboard.html",
      globals: {
        __uiCoordinator: { stage: "onboarding", isActive: false },
        __uiNoSiteAccess: true,
      },
    });
    await page.getByLabel("Email", { exact: true }).fill("a@example.test");
    await page.getByLabel("Password", { exact: true }).fill("Synthetic-1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page.getByRole("heading", { name: "Welcome to Swash" }).waitFor();
    // The step itself asks: no dialog, and no site access before the answer.
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await calls(page, "coordinator.set")).toEqual([]);
    return page;
  }
  const choose = (page: Page, name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const wallet = (page: Page) =>
    page.getByRole("heading", { name: "Withdraw", exact: true }).waitFor();

  it("shows the approved wording", async () => {
    const page = await lastStep();
    const text = (await page.locator("body").innerText())
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const start = text.lastIndexOf(APPROVED[0]);
    expect(text.slice(start, start + APPROVED.length)).toEqual(APPROVED);
  });

  it("keeps both answers on screen in a short window", async () => {
    const page = await lastStep();
    await page.setViewportSize({ width: 1280, height: 600 });
    for (const name of ["Decline", "Accept"]) {
      const box = (await page
        .getByRole("button", { name, exact: true })
        .boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(600);
    }
  });

  it("turns Swash on after Accept, then asks for site access", async () => {
    const page = await lastStep();
    await choose(page, "Accept");
    await wallet(page);
    await grant(page).waitFor();
    expect(await calls(page, "coordinator.set")).toEqual([["isActive", true]]);
  });

  it("leaves Swash off after Decline and asks nothing else", async () => {
    const page = await lastStep();
    await choose(page, "Decline");
    await wallet(page);
    await page.getByRole("heading", { name: "Swash is off" }).waitFor();
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await calls(page, "coordinator.set")).toEqual([["isActive", false]]);
  });

  it("stays on the step when the answer is not saved", async () => {
    const page = await lastStep(["coordinator.set"]);
    await choose(page, "Accept");
    await page.getByText("Synthetic set error", { exact: true }).waitFor();
    await page.getByRole("heading", { name: "Welcome to Swash" }).waitFor();
  });
});

// The mobile app's ConsentTextTest holds the same words.
describe("privacy settings", () => {
  it("shows whether Swash is on, and the note", async () => {
    for (const isActive of [true, false]) {
      const page = await dashboard(DASHBOARD_PATHS.data, isActive);
      const card = page.getByRole("region", { name: "Privacy settings" });
      await shows(page, isActive);
      expect((await card.innerText()).split("\n").filter(Boolean)).toEqual([
        "Privacy settings",
        isActive ? "Swash is on" : "Swash is off",
        "When the toggle is Off, we will not collect, sell or share your personal information",
      ]);
    }
  });

  it("turns Swash off at once and asks before turning it on again", async () => {
    const page = await dashboard(DASHBOARD_PATHS.data, true);
    await shows(page, true);
    await toggle(page).uncheck();
    await shows(page, false);
    expect(await question(page).count()).toBe(0);
    await toggle(page).click();
    await question(page).waitFor();
    // Still off until the answer.
    expect(await toggle(page).isChecked()).toBe(false);
    await press(page, "Accept");
    await shows(page, true);
    expect(await calls(page, "coordinator.set")).toEqual([
      ["isActive", false],
      ["isActive", true],
    ]);
  });

  it("stays off after Decline", async () => {
    const page = await asked();
    await press(page, "Decline");
    await question(page).waitFor({ state: "detached" });
    await shows(page, false);
    expect(await calls(page, "coordinator.set")).toEqual([["isActive", false]]);
  });

  it("asks for site access after Accept when it is missing", async () => {
    const page = await asked({ globals: { __uiNoSiteAccess: true } });
    expect(await grant(page).count()).toBe(0);
    await press(page, "Accept");
    await grant(page).waitFor();
  });
});

describe("turning Swash on from the toolbar popup", () => {
  it("opens the question once", async () => {
    const page = await dashboard(`${DASHBOARD_PATHS.data}?turn-on`, false);
    await press(page, "Decline");
    await question(page).waitFor({ state: "detached" });
    await page.reload();
    await shows(page, false);
    await page.waitForTimeout(300);
    expect(await question(page).count()).toBe(0);
  });

  it("asks nothing while Swash is on", async () => {
    const page = await dashboard(`${DASHBOARD_PATHS.data}?turn-on`, true);
    await shows(page, true);
    await page.waitForTimeout(300);
    expect(await question(page).count()).toBe(0);
  });
});

describe("the state on an open page", () => {
  const notice = (page: Page) =>
    page.getByRole("status", { name: "Swash is off" });

  it("shows and hides the notice when another page changes it", async () => {
    const page = await dashboard(DASHBOARD_PATHS.settings, true);
    await page.getByRole("heading", { name: "Account", level: 1 }).waitFor();
    expect(await notice(page).count()).toBe(0);
    await setActiveElsewhere(page, false);
    await notice(page).waitFor();
    await setActiveElsewhere(page, true);
    await notice(page).waitFor({ state: "detached" });
  });

  it("updates the Privacy settings switch without asking", async () => {
    const page = await dashboard(DASHBOARD_PATHS.data, true);
    await shows(page, true);
    await setActiveElsewhere(page, false);
    await shows(page, false);
    expect(await question(page).count()).toBe(0);
    expect(await calls(page, "coordinator.set")).toEqual([]);
  });

  it("claims nothing before the setting is known", async () => {
    const page = await dashboard(DASHBOARD_PATHS.data, false, {
      hold: ["coordinator.get:isActive"],
    });
    await toggle(page).waitFor();
    expect(await toggle(page).isDisabled()).toBe(true);
    expect(await toggle(page).isChecked()).toBe(false);
    expect(await page.getByText(/^Swash is (on|off)$/).count()).toBe(0);
    await page.evaluate(() =>
      (window as Window & { __uiRelease?: () => void }).__uiRelease!(),
    );
    await shows(page, false);
  });
});
