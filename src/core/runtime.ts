import { storage } from "webextension-polyfill";

import { AppCoordinator } from "@/core/app-coordinator";
import {
  ensureConfigRefreshAlarm,
  ensureFlushAlarm,
} from "@/core/events/alarms";
import { CacheManager } from "@/core/managers/cache.manager";
import { ConfigurationManager } from "@/core/managers/configuration.manager";
import { ImageManager } from "@/core/managers/image.manager";
import { MessageManager } from "@/core/managers/message.manager";
import { PreferenceManager } from "@/core/managers/preference.manager";
import { PrivacyManager } from "@/core/managers/privacy.manager";
import { WalletManager } from "@/core/managers/wallet.manager";
import { AdsService } from "@/core/services/ads.service";
import { BackupService } from "@/core/services/backup.service";
import { CloudService } from "@/core/services/cloud.service";
import { DataService } from "@/core/services/data.service";
import { EarnService } from "@/core/services/earn.service";
import { PageService } from "@/core/services/page.service";
import { PaymentService } from "@/core/services/payment.service";
import { RestoreService } from "@/core/services/restore.service";
import { UserService } from "@/core/services/user.service";
import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { Helpers, Managers } from "@/types/app.type";
import { AppStates } from "@/types/coordinator.type";
import { PreferencesStorage } from "@/types/storage/preferences.type";
import { PrivacyStorage } from "@/types/storage/privacy.type";
import { Logger } from "@/utils/log.util";

export type LocalStateMap = {
  [LOCAL_STORAGE_KEYS.COORDINATOR]?: Partial<AppStates>;
  [LOCAL_STORAGE_KEYS.PREFERENCES]?: Partial<PreferencesStorage>;
  [LOCAL_STORAGE_KEYS.PRIVACY]?: Partial<PrivacyStorage>;
};

const logger = new Logger("Runtime");

let helpersPromise: Promise<Helpers> | null = null;
let pageService: PageService | null = null;
let configManager: ConfigurationManager | null = null;
let cachedIsActive: boolean | null = null;

storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  const change = changes[LOCAL_STORAGE_KEYS.COORDINATOR];
  if (change) {
    const next = change.newValue as Partial<AppStates> | undefined;
    cachedIsActive = Boolean(next?.isActive);
  }
});

async function initializeRuntime(): Promise<Helpers> {
  logger.info("Setting up application requirements");

  const coordinator = await AppCoordinator.getInstance();
  const configs = await ConfigurationManager.getInstance(coordinator);

  const [message, image, cache, wallet, privacy, preferences] =
    await Promise.all([
      MessageManager.getInstance(),
      ImageManager.getInstance(configs),
      CacheManager.getInstance(coordinator),
      WalletManager.getInstance(coordinator),
      PrivacyManager.getInstance(coordinator),
      PreferenceManager.getInstance(coordinator),
    ]);

  const managers: Managers = {
    coordinator,
    cache,
    configs,
    image,
    message,
    preferences,
    privacy,
    wallet,
  };

  // The services subscribe to the shared coordinator. If this start fails,
  // drop their observers so a retry does not leave two copies listening.
  const restoreObservers = coordinator.markObservers();
  let helpers: Helpers;
  try {
    const ads = new AdsService(managers);
    const earn = new EarnService(managers);
    const payment = new PaymentService(managers);
    const user = new UserService(managers);

    const backup = new BackupService(managers);
    const cloud = new CloudService(managers);
    const restore = new RestoreService(managers);
    const data = new DataService(managers, user);
    const page = new PageService(managers, data);

    configs.setUpdater(user.getAppConfig);
    await page.init({ syncScripts: false });
    pageService = page;
    configManager = configs;

    helpers = {
      ...managers,
      ads,
      backup,
      cloud,
      data,
      earn,
      page,
      payment,
      restore,
      user,
    } as unknown as Helpers;
  } catch (error) {
    restoreObservers();
    throw error;
  }

  logger.info("Application requirements set up");
  return helpers;
}

export function getHelpers(): Promise<Helpers> {
  if (!helpersPromise) {
    helpersPromise = initializeRuntime().catch((error) => {
      helpersPromise = null;
      pageService = null;
      configManager = null;
      throw error;
    });
  }
  return helpersPromise;
}

export async function getPageService(): Promise<PageService> {
  await getHelpers();
  return pageService!;
}

export async function isExtensionActive(): Promise<boolean> {
  if (cachedIsActive !== null) return cachedIsActive;
  const state = await readLocalState([LOCAL_STORAGE_KEYS.COORDINATOR]);
  cachedIsActive = Boolean(state[LOCAL_STORAGE_KEYS.COORDINATOR]?.isActive);
  return cachedIsActive;
}

export async function syncContentScripts(): Promise<void> {
  await getHelpers();
  if (pageService) {
    await pageService.syncContentScripts();
  }
}

export async function getConfigManager(): Promise<ConfigurationManager> {
  await getHelpers();
  return configManager!;
}

export async function syncAlarms(): Promise<void> {
  const helpers = await getHelpers();
  const { interval } = configManager!.get("update");
  const isActive = Boolean(await helpers.coordinator.get("isActive"));
  await Promise.all([
    ensureConfigRefreshAlarm(interval),
    ensureFlushAlarm(isActive),
  ]);
}

export async function readLocalState<K extends keyof LocalStateMap>(
  keys: K[],
): Promise<Pick<LocalStateMap, K>> {
  return (await storage.local.get(keys)) as Pick<LocalStateMap, K>;
}
