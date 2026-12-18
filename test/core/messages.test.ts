/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from "vitest";

import { ModuleHandler } from "@/enums/handler.enum";

import {
  activate,
  call,
  callFromPage,
  install,
  uiHelperCalls,
} from "./helpers";

// Which class serves each `obj` in a `{ obj, func, params }` message.
const owners: Record<string, () => Promise<any>> = {
  coordinator: async () =>
    (await import("@/core/app-coordinator")).AppCoordinator,
  cache: async () =>
    (await import("@/core/managers/cache.manager")).CacheManager,
  configs: async () =>
    (await import("@/core/managers/configuration.manager"))
      .ConfigurationManager,
  image: async () =>
    (await import("@/core/managers/image.manager")).ImageManager,
  message: async () =>
    (await import("@/core/managers/message.manager")).MessageManager,
  preferences: async () =>
    (await import("@/core/managers/preference.manager")).PreferenceManager,
  privacy: async () =>
    (await import("@/core/managers/privacy.manager")).PrivacyManager,
  wallet: async () =>
    (await import("@/core/managers/wallet.manager")).WalletManager,
  ads: async () => (await import("@/core/services/ads.service")).AdsService,
  backup: async () =>
    (await import("@/core/services/backup.service")).BackupService,
  cloud: async () =>
    (await import("@/core/services/cloud.service")).CloudService,
  data: async () => (await import("@/core/services/data.service")).DataService,
  earn: async () => (await import("@/core/services/earn.service")).EarnService,
  page: async () => (await import("@/core/services/page.service")).PageService,
  payment: async () =>
    (await import("@/core/services/payment.service")).PaymentService,
  restore: async () =>
    (await import("@/core/services/restore.service")).RestoreService,
  user: async () => (await import("@/core/services/user.service")).UserService,
};

const REPLY = "reached-the-handler";

/** Stubs `obj.func` on the live core, so the call proves dispatch only. */
async function stub(obj: string, func: string) {
  const owner = await owners[obj]();
  return vi.spyOn(owner.prototype, func).mockResolvedValue(REPLY);
}

describe("message contract", () => {
  const calls = uiHelperCalls();

  it("finds the calls the extension pages make", () => {
    expect(calls.length).toBeGreaterThan(50);
    for (const [obj] of calls) expect(owners).toHaveProperty(obj);
  });

  it.each(calls)("dashboard pages reach %s.%s", async (obj, func) => {
    await install();
    const spy = await stub(obj, func);
    expect(await call(obj, func, "a", 1)).toBe(REPLY);
    expect(spy).toHaveBeenCalledWith("a", 1);
  });

  // `data.collect` also gets the sender's page, as the browser reports it.
  it.each([
    ["data", "collect", ["x", "https://shop.example/"]],
    ["preferences", "addAdsFilter", ["x"]],
    ["preferences", "pauseAd", ["x"]],
  ])("content scripts reach %s.%s", async (obj, func, args) => {
    await install();
    const spy = await stub(obj as string, func as string);
    expect(
      await callFromPage(
        "https://shop.example/",
        obj as string,
        func as string,
        "x",
      ),
    ).toBe(REPLY);
    expect(spy).toHaveBeenCalledWith(...(args as string[]));
  });

  it.each([
    [ModuleHandler.ADS, "getModules"],
    [ModuleHandler.AJAX, "getModules"],
    [ModuleHandler.CONTENT, "getModules"],
  ])("content scripts reach the %s handler's %s", async (handler, method) => {
    await install();
    await activate();
    const modules = await callFromPage(
      "https://www.google.com/search?q=a",
      "page",
      handler,
      method,
      "https://www.google.com/search?q=a",
    );
    expect(Array.isArray(modules)).toBe(true);
  });
});
