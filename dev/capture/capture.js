// Captures dashboard screenshots for the website from the built extension in
// dist/, with fictional data and no network beyond localhost (ADR 0039).
//
// Usage: yarn capture:screens   (build, then capture)
//        yarn capture:dist      (capture the current dist/)
// Env:   CAPTURE_OUT                      output folder (default: captures/)
//        PLAYWRIGHT_CHROMIUM_EXECUTABLE   Chromium to use instead of
//                                         Playwright's own build
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import installMockData from "./mock-data.js";

const EXTENSION = resolve("dist");
const OUT = resolve(process.env.CAPTURE_OUT || "captures");
const THEMES = ["light", "dark"];
const VIEWPORT = { width: 1440, height: 900 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A clearly fictional ad for the ad frame, sized from its address, so the ad
// shots never show a real advertiser.
const sampleAd = (width, height) => {
  const wide = width / height > 2;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden}
body{box-sizing:border-box;display:flex;flex-direction:${wide ? "row" : "column"};
align-items:center;justify-content:center;gap:${wide ? 16 : 10}px;
font-family:Helvetica,Arial,sans-serif;color:#3d4350;
background:repeating-linear-gradient(135deg,#eef0f4 0 12px,#e6e9ee 12px 24px);
border:2px dashed #a9b0bd}
.tag{position:absolute;top:6px;left:8px;font-size:10px;letter-spacing:.08em;
text-transform:uppercase;color:#6b7280}
.big{font-size:${wide ? 22 : 28}px;font-weight:700;letter-spacing:-.01em}
.size{font-size:${wide ? 15 : 18}px;font-weight:600;color:#6b7280;
font-variant-numeric:tabular-nums}
</style></head><body><span class="tag">Sample ad</span>
<span class="big">Your ad here</span><span class="size">${width} × ${height}</span>
</body></html>`;
};

if (!existsSync(join(EXTENSION, "manifest.json"))) {
  console.error(
    "No build in dist/. Run `yarn capture:screens` to build first.",
  );
  process.exit(1);
}
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
if (!executablePath && !existsSync(chromium.executablePath())) {
  console.error(
    "Playwright's Chromium is not installed. Run `yarn playwright install chromium`,\n" +
      "or set PLAYWRIGHT_CHROMIUM_EXECUTABLE to a Chromium or Chrome for Testing build.",
  );
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "swash-capture-"));
const context = await chromium.launchPersistentContext(profile, {
  // The "chromium" channel runs full Chromium in headless mode; the default
  // headless shell cannot load extensions.
  ...(executablePath ? { executablePath } : { channel: "chromium" }),
  headless: true,
  viewport: VIEWPORT,
  deviceScaleFactor: 2,
  args: [
    `--disable-extensions-except=${EXTENSION}`,
    `--load-extension=${EXTENSION}`,
    // No host but localhost resolves, so the background cannot reach any
    // Swash or third-party service either.
    "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost",
    "--no-first-run",
    "--no-default-browser-check",
  ],
});

const written = [];
const problems = [];

try {
  // Abort every page request that is not extension-local. The ad frame is
  // answered here with the sample ad, so it never reaches the ad server.
  await context.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith("chrome-extension://") || url.startsWith("data:"))
      return route.continue();
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith("/user/ads/view"))
      return route.fulfill({
        contentType: "text/html",
        body: sampleAd(
          Number(searchParams.get("w")) || 300,
          Number(searchParams.get("h")) || 250,
        ),
      });
    return route.abort();
  });

  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent("serviceworker"));
  const base = `chrome-extension://${new URL(worker.url()).host}/ui`;

  const open = async (
    route,
    theme,
    { ongoing = false, ads = false, file = "dashboard", viewport } = {},
  ) => {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (viewport) await page.setViewportSize(viewport);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.addInitScript(installMockData, { theme, ongoing, ads });
    await page.goto(`${base}/${file}.html${route ? `#${route}` : ""}`);
    await page.waitForLoadState("networkidle").catch(() => {});
    await sleep(1500);
    await page.addStyleTag({
      content:
        "html{scrollbar-width:none}::-webkit-scrollbar{display:none}" +
        "*{caret-color:transparent!important}",
    });
    // A build pointed at a development website shows its address in links;
    // show the public site instead.
    await page.evaluate(() => {
      const dev = /https:\/\/[a-z0-9-]+-dev\.swashapp\.io\/[A-Za-z0-9]*/g;
      document.querySelectorAll("input").forEach((input) => {
        input.value = input.value.replace(dev, "https://swashapp.io");
      });
      const walk = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      while (walk.nextNode())
        walk.currentNode.nodeValue = walk.currentNode.nodeValue.replace(
          dev,
          "https://swashapp.io",
        );
      document.activeElement?.blur?.();
    });
    await page.evaluate(() => document.fonts.ready);
    await sleep(400);
    return { page, errors };
  };

  const check = async (page, errors, name) => {
    const { mocked, calls } = await page.evaluate(() => ({
      mocked: window.__captureMocked,
      calls: [...new Set(window.__captureCalls)],
    }));
    if (!mocked) problems.push(`${name}: helper messages were not mocked`);
    const missing = calls.filter((c) => c.endsWith("(no mock)"));
    if (missing.length)
      console.warn(`${name}: no mock for ${missing.join(", ")}`);
    for (const e of errors) problems.push(`${name}: page error: ${e}`);
  };

  const shoot = async (target, name) => {
    const path = join(OUT, `${name}.png`);
    await target.screenshot({ path });
    written.push(path);
  };

  // Crops an element with the floating dock hidden.
  const crop = async (page, locator, name) => {
    const dock = page.locator('nav[aria-label="Swash"]');
    await dock.evaluateAll((els) =>
      els.forEach((e) => (e.style.visibility = "hidden")),
    );
    await shoot(locator, name);
    await dock.evaluateAll((els) =>
      els.forEach((e) => (e.style.visibility = "")),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
  };

  for (const theme of THEMES) {
    // Donations list.
    {
      const name = `donations-list-${theme}`;
      const { page, errors } = await open("/donation", theme);
      await check(page, errors, name);
      await shoot(page, name);
      await crop(page, page.locator("main"), `${name}-content`);
      await page.close();
    }

    // Donate window: ongoing, and one-off with an amount.
    for (const kind of ["ongoing", "oneoff"]) {
      const name =
        kind === "ongoing"
          ? `donations-donate-${theme}`
          : `donations-donate-oneoff-${theme}`;
      const { page, errors } = await open("/donation", theme);
      await page
        .getByRole("button", { name: "Donate", exact: true })
        .first()
        .click();
      const dialog = page.locator(".MuiDialog-paper");
      await dialog.waitFor();
      if (kind === "ongoing") {
        await dialog.getByText("Ongoing", { exact: true }).click();
      } else {
        await dialog
          .getByRole("textbox")
          .or(dialog.getByRole("spinbutton"))
          .first()
          .fill("50");
      }
      await sleep(600);
      await page.evaluate(() => document.activeElement?.blur?.());
      await sleep(300);
      await check(page, errors, name);
      await shoot(page, name);
      await shoot(dialog, `${name}-dialog`);
      await page.close();
    }

    // Donations with an ongoing donation.
    {
      const name = `donations-ongoing-${theme}`;
      const { page, errors } = await open("/donation", theme, {
        ongoing: true,
      });
      await check(page, errors, name);
      await shoot(page, name);
      await crop(page, page.locator("main"), `${name}-content`);
      await page.close();
    }

    // Invite friends, with the bonus flow card.
    {
      const name = `invite-friends-${theme}`;
      const { page, errors } = await open("/invite-friends", theme);
      await check(page, errors, name);
      await shoot(page, name);
      const flow = page
        .getByText("How the bonus is shared", { exact: true })
        .first()
        .locator("xpath=ancestor::*[contains(@class,'surface-card')][1]");
      await crop(page, flow, `invite-friends-flow-${theme}`);
      await crop(page, page.locator("main"), `${name}-content`);
      await page.close();
    }

    // Wallet.
    {
      const name = `wallet-${theme}`;
      const { page, errors } = await open("/earnings", theme);
      await check(page, errors, name);
      await shoot(page, name);
      await crop(page, page.locator("main"), `${name}-content`);
      await page.close();
    }

    // Ad placements, with the sample ad: Wallet's ad (300×250 with no
    // latest withdrawal), and the toolbar popup's 320×100 ad. The Wallet
    // shot without an ad above is the popup's backdrop.
    {
      const name = `ads-corner-${theme}`;
      const { page, errors } = await open("/earnings", theme, { ads: true });
      const ad = page.locator('iframe[title="Advertisement"]');
      await ad.waitFor({ state: "visible" }).catch(() => {});
      if (!(await ad.isVisible())) problems.push(`${name}: no ad shown`);
      await sleep(300);
      await check(page, errors, name);
      await shoot(page, name);
      // The dock covers part of the ad; the content crop hides it.
      await crop(page, page.locator("main"), `${name}-content`);
      await page.close();
    }
    {
      const name = `ads-popup-${theme}`;
      const { page, errors } = await open("", theme, {
        ads: true,
        file: "popup",
        viewport: { width: 370, height: 600 },
      });
      const ad = page.locator('iframe[title="Advertisement"]');
      await ad.waitFor({ state: "visible" }).catch(() => {});
      if (!(await ad.isVisible())) problems.push(`${name}: no ad shown`);
      await sleep(300);
      await check(page, errors, name);
      await shoot(page.locator("#popup > div"), name);
      await page.close();
    }
  }
} finally {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
}

console.log(`Wrote ${written.length} images to ${OUT}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
