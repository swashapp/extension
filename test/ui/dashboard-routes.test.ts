import { Page } from "playwright";
import { describe, expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { calls, pageFor, PageOptions } from "./harness";

// The real dashboard page (src/ui/pages/dashboard.tsx) with its hash router,
// at a stage the stubbed coordinator reports.
function dashboard(path: string, stage: string, options: PageOptions = {}) {
  return pageFor(`#${path}`, {
    ...options,
    page: "dashboard.html",
    respond: { "coordinator.get:stage": stage, ...options.respond },
  });
}

function route(page: Page): string {
  return new URL(page.url()).hash.slice(1);
}

async function waitForRoute(page: Page, path: string): Promise<void> {
  await page.waitForFunction(
    (path) => window.location.hash === `#${path}`,
    path,
  );
}

// Something only that page shows, for a member who is ready.
const PAGES: Record<string, (page: Page) => Promise<void>> = {
  [DASHBOARD_PATHS.earnings]: (page) =>
    page.getByRole("heading", { name: "Withdraw", exact: true }).waitFor(),
  [DASHBOARD_PATHS.history]: (page) =>
    page.getByRole("region", { name: "History reports" }).waitFor(),
  [DASHBOARD_PATHS.earnMore]: (page) =>
    page.getByRole("heading", { name: "Offers", exact: true }).waitFor(),
  [DASHBOARD_PATHS.earnFromAds]: (page) =>
    page.getByRole("heading", { name: "Ad types", exact: true }).waitFor(),
  [DASHBOARD_PATHS.inviteFriends]: (page) =>
    page
      .getByRole("heading", { name: "Your referral link", exact: true })
      .waitFor(),
  [DASHBOARD_PATHS.donation]: (page) =>
    page
      .getByRole("heading", { name: "Choose a charity", exact: true })
      .waitFor(),
  [DASHBOARD_PATHS.data]: (page) =>
    page
      .getByRole("heading", { name: "Waiting to be sent", exact: true })
      .waitFor(),
  [DASHBOARD_PATHS.settings]: (page) =>
    page
      .getByRole("heading", { name: "Sign-in and backup", exact: true })
      .waitFor(),
  [DASHBOARD_PATHS.profile]: (page) =>
    page
      .getByRole("heading", { name: "Seven questions about you", exact: true })
      .waitFor(),
  [DASHBOARD_PATHS.help]: (page) =>
    page.getByRole("heading", { name: "Contact Swash", exact: true }).waitFor(),
};

const onboardingShown = (page: Page) =>
  page.getByRole("heading", { name: "Welcome back", exact: true }).waitFor();
const upgradeShown = (page: Page) =>
  page.getByText("Upgrade to the latest version", { exact: true }).waitFor();

const MEMBER_PATHS = Object.keys(PAGES);
const ALL_PATHS = Object.values(DASHBOARD_PATHS);

describe("dashboard routes for a ready member", () => {
  it("keeps every route the dashboard has published", () => {
    // Other pages and installed extensions open these addresses (AGENTS.md).
    expect(DASHBOARD_PATHS).toEqual({
      dashboard: "/",
      data: "/data",
      donation: "/donation",
      earnFromAds: "/earn-from-ads",
      earnings: "/earnings",
      earnMore: "/earn-more",
      help: "/help",
      history: "/history",
      inviteFriends: "/invite-friends",
      onboarding: "/onboarding",
      profile: "/profile",
      settings: "/settings",
      upgrade: "/upgrade-to-v3",
    });
  });

  it.each(MEMBER_PATHS)("opens %s on its own page", async (path) => {
    const page = await dashboard(path, "ready");
    await PAGES[path](page);
    expect(route(page)).toBe(path);
  });

  it.each([
    DASHBOARD_PATHS.dashboard,
    DASHBOARD_PATHS.onboarding,
    DASHBOARD_PATHS.upgrade,
    "/an-old-page",
  ])("sends %s to the wallet page", async (path) => {
    const page = await dashboard(path, "ready");
    await waitForRoute(page, DASHBOARD_PATHS.earnings);
    await PAGES[DASHBOARD_PATHS.earnings](page);
  });

  it("loads the account details and balance once ready", async () => {
    const page = await dashboard(DASHBOARD_PATHS.earnings, "ready");
    await PAGES[DASHBOARD_PATHS.earnings](page);
    expect(await calls(page, "user.getAccountDetails")).toHaveLength(1);
    await expect
      .poll(async () => (await calls(page, "payment.getBalance")).length)
      .toBeGreaterThan(0);
  });
});

describe("onboarding gate", () => {
  it.each(ALL_PATHS)(
    "sends a member still onboarding from %s to onboarding",
    async (path) => {
      const page = await dashboard(path, "onboarding");
      await waitForRoute(page, DASHBOARD_PATHS.onboarding);
      await onboardingShown(page);
    },
  );

  it.each(MEMBER_PATHS)(
    "shows nothing of %s to a member still onboarding",
    async (path) => {
      const page = await dashboard(path, "onboarding");
      await onboardingShown(page);
      expect(await page.getByRole("navigation").count()).toBe(0);
      expect(await calls(page, "user.getAccountDetails")).toEqual([]);
      expect(await calls(page, "payment.getBalance")).toEqual([]);
      expect(await calls(page, "wallet.get")).toEqual([]);
    },
  );
});

describe("upgrade gate", () => {
  it.each(ALL_PATHS)(
    "shows the upgrade to a migrating member at %s",
    async (path) => {
      const page = await dashboard(path, "migrating");
      await upgradeShown(page);
      expect(route(page)).not.toBe(DASHBOARD_PATHS.onboarding);
    },
  );

  it("does not load the wallet for a migrating member", async () => {
    const page = await dashboard(DASHBOARD_PATHS.earnings, "migrating");
    await upgradeShown(page);
    expect(await calls(page, "user.getAccountDetails")).toEqual([]);
    expect(await calls(page, "payment.getBalance")).toEqual([]);
    expect(
      await page
        .getByRole("heading", { name: "Withdraw", exact: true })
        .count(),
    ).toBe(0);
  });
});

describe("routes wait for the stage", () => {
  it.each([
    [DASHBOARD_PATHS.onboarding, "onboarding", onboardingShown],
    [DASHBOARD_PATHS.upgrade, "migrating", upgradeShown],
  ] as const)(
    "keeps %s while the stage loads, then shows it",
    async (path, stage, shown) => {
      const page = await dashboard(path, stage, { hold: ["coordinator.get"] });
      await expect
        .poll(async () => (await calls(page, "coordinator.get")).length)
        .toBeGreaterThan(0);
      // Give an early redirect time to happen.
      await page.waitForTimeout(300);
      expect(route(page)).toBe(path);
      expect(
        await page
          .getByRole("heading", { name: "Withdraw", exact: true })
          .count(),
      ).toBe(0);
      await page.evaluate(() =>
        (window as Window & { __uiRelease?: () => void }).__uiRelease?.(),
      );
      await shown(page);
      expect(route(page)).toBe(path);
    },
  );
});

describe("tabs kept in the address", () => {
  it("opens the withdrawal tab the address names", async () => {
    const page = await dashboard("/earnings?tab=gift-card", "ready");
    await page
      .getByRole("tab", { name: "Gift card", selected: true })
      .waitFor();
  });

  it("opens the history report the address names", async () => {
    const page = await dashboard("/history?tab=withdrawals", "ready");
    await page
      .getByRole("tab", { name: "Withdrawals", selected: true })
      .waitFor();
    await expect
      .poll(async () =>
        (await calls(page, "payment.getHistory")).map(([category]) => category),
      )
      .toContain("withdraw");
  });

  it("opens the first tab for an unknown tab name", async () => {
    const page = await dashboard("/history?tab=not-a-report", "ready");
    await page.getByRole("tab", { name: "Earnings", selected: true }).waitFor();
  });

  it("keeps the chosen tab in the address, and drops it for the first", async () => {
    const page = await dashboard(DASHBOARD_PATHS.history, "ready");
    await page.getByRole("tab", { name: "Donations" }).click();
    await waitForRoute(page, "/history?tab=donations");
    await page.getByRole("tab", { name: "Earnings" }).click();
    await waitForRoute(page, DASHBOARD_PATHS.history);
  });
});
