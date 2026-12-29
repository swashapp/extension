import { chromium, Browser, Page } from "playwright";
import { afterAll, afterEach, beforeAll, inject } from "vitest";

let browser: Browser;
let origin: string;
// Pages opened by the current test, with the errors each one reported.
let opened: { page: Page; errors: string[] }[] = [];

beforeAll(async () => {
  // global-setup.ts serves the fixtures.
  origin = inject("uiOrigin");
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.UI_TEST_CHROMIUM || undefined,
  });
});

afterAll(async () => {
  await browser?.close();
});

// A page error fails the test even when its assertions passed.
afterEach(async () => {
  const pages = opened;
  opened = [];
  // A round trip after a macrotask delivers errors from work still pending,
  // such as an unhandled rejection right after the last assertion.
  await Promise.all(
    pages.map(({ page }) =>
      page
        .evaluate(() => new Promise((done) => setTimeout(done, 0)))
        .catch(() => undefined),
    ),
  );
  await Promise.all(pages.map(({ page }) => page.close()));
  const errors = pages.flatMap(({ errors }) => errors);
  if (errors.length) throw new Error(`UI page errors:\n${errors.join("\n")}`);
});

// Helper calls named `helper.method`: `reject` makes them fail, `hold` keeps
// them pending until the page calls `window.__uiRelease()`; `helper.method:key`
// holds only calls whose first param is `key`.
// `respond` replaces the stub's answer for a `helper.method` with a JSON value;
// a `helper.method:key` entry answers only calls whose first param is `key`.
export type PageOptions = {
  reject?: string[];
  hold?: string[];
  respond?: Record<string, unknown>;
  // Console errors containing one of these texts do not fail the test; for a
  // known warning that another test pins.
  ignoreConsole?: string[];
  // The fixture page in test/ui; dashboard.html loads the real dashboard,
  // whose hash is its route, such as `#/earnings`.
  page?: string;
  // Values set on `window` before the page loads, such as `__uiInpage`.
  globals?: Record<string, unknown>;
  // HTML served for outside addresses starting with each key, which are
  // otherwise blocked; for frames an in-page script adds.
  fulfil?: Record<string, string>;
};

export async function pageFor(
  hash = "",
  rejectRestore: boolean | PageOptions = false,
  rejectPrivacy = false,
): Promise<Page> {
  const options = typeof rejectRestore === "object" ? rejectRestore : {};
  const page = await browser.newPage({ serviceWorkers: "block" });
  const errors: string[] = [];
  opened.push({ page, errors });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    const ignored = options.ignoreConsole ?? [];
    if (
      message.type() === "error" &&
      !ignored.some((text) => message.text().includes(text))
    )
      errors.push(`console: ${message.text()} (${message.location().url})`);
  });
  page.setDefaultTimeout(5000);
  // On the context, so pages a link opens are blocked too.
  await page.context().route("**/*", (route) => {
    const address = route.request().url();
    if (new URL(address).origin === origin) return route.continue();
    const body = Object.entries(options.fulfil ?? {}).find(([prefix]) =>
      address.startsWith(prefix),
    )?.[1];
    return body === undefined
      ? route.abort()
      : route.fulfill({ contentType: "text/html", body });
  });
  await page.addInitScript(
    ({ restore, privacy, reject, hold, respond, globals }) => {
      const state = window as Window & {
        __uiRejectRestore?: boolean;
        __uiRejectPrivacy?: boolean;
        __uiReject?: string[];
        __uiHold?: string[];
        __uiRespond?: Record<string, unknown>;
      };
      state.__uiRejectRestore = restore;
      state.__uiRejectPrivacy = privacy;
      state.__uiReject = reject;
      state.__uiHold = hold;
      state.__uiRespond = respond;
      Object.assign(window, globals);
    },
    {
      restore: rejectRestore === true,
      privacy: rejectPrivacy,
      reject: options.reject ?? [],
      hold: options.hold ?? [],
      respond: options.respond ?? {},
      globals: options.globals ?? {},
    },
  );
  await page.goto(`${origin}/test/ui/${options.page ?? "index.html"}${hash}`);
  return page;
}

// The params of each recorded call to `helper.method` (or `browser.api.method`).
export function calls(page: Page, name: string): Promise<unknown[][]> {
  return page.evaluate(
    (name) =>
      (
        (
          window as Window & {
            __uiHelperCalls?: { name: string; params: unknown[] }[];
          }
        ).__uiHelperCalls ?? []
      )
        .filter((call) => call.name === name)
        .map((call) => call.params),
    name,
  );
}

// Turns Swash on or off as another tab or the toolbar popup would.
export function setActiveElsewhere(page: Page, active: boolean) {
  return page.evaluate(
    (value) =>
      (
        window as Window & {
          __uiSetCoordinator?: (key: string, value: unknown) => void;
        }
      ).__uiSetCoordinator!("isActive", value),
    active,
  );
}
