import { Tabs, tabs } from "webextension-polyfill";

import {
  handleOAuthTabActivated,
  handleOAuthTabRemoved,
  handleOAuthTabUpdated,
} from "@/core/events/oauth";
import { AjaxHandler } from "@/core/handlers/ajax.handler";
import {
  getHelpers,
  getPageService,
  isExtensionActive,
  readLocalState,
} from "@/core/runtime";
import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { ModuleHandler } from "@/enums/handler.enum";
import { getExtensionURL, setBrowserIcon } from "@/utils/browser.util";
import { match } from "@/utils/filter.util";
import { Logger } from "@/utils/log.util";

const NEW_TAB_URLS = ["chrome://newtab/", "edge://newtab/", "about:newtab"];
const redirectingTabs = new Set<number>();
const logger = new Logger("TabEvents");

function isNewTab(tab: Tabs.Tab): boolean {
  return NEW_TAB_URLS.some((url) => [tab.url, tab.pendingUrl].includes(url));
}

// Chromium keeps the cursor in the address bar when an empty tab moves to
// another page, so the search field gets it only in a fresh tab. A private or
// container tab cannot be opened again from here without leaving its session.
async function showNewTabPage(tab: Tabs.Tab): Promise<void> {
  const url = getExtensionURL("/ui/new-tab.html");
  const inContainer =
    tab.cookieStoreId !== undefined && tab.cookieStoreId !== "firefox-default";

  if (!tab.active || tab.incognito || inContainer) {
    await tabs.update(tab.id, { url });
    return;
  }
  // Open first: closing the only tab would close the window.
  await tabs.create({ url, index: tab.index, windowId: tab.windowId });
  await tabs.remove(tab.id!);
}

async function checkAndRedirectNewTab(tab: Tabs.Tab): Promise<boolean> {
  if (tab.id === undefined || !isNewTab(tab) || redirectingTabs.has(tab.id)) {
    return false;
  }

  redirectingTabs.add(tab.id);
  try {
    const state = await readLocalState([
      LOCAL_STORAGE_KEYS.COORDINATOR,
      LOCAL_STORAGE_KEYS.PREFERENCES,
    ]);

    if (
      !state[LOCAL_STORAGE_KEYS.COORDINATOR]?.isActive ||
      !state[LOCAL_STORAGE_KEYS.PREFERENCES]?.ads?.status?.fullscreen
    ) {
      return false;
    }

    await showNewTabPage(tab);
    void getHelpers().catch((error) => {
      logger.error("Background warmup failed", error);
    });
    return true;
  } catch (error) {
    logger.debug("New-tab redirect skipped", error);
    return false;
  } finally {
    redirectingTabs.delete(tab.id);
  }
}

async function updateAppIconForUrl(url?: string): Promise<void> {
  try {
    const state = await readLocalState([
      LOCAL_STORAGE_KEYS.COORDINATOR,
      LOCAL_STORAGE_KEYS.PRIVACY,
    ]);

    const isActive = Boolean(state[LOCAL_STORAGE_KEYS.COORDINATOR]?.isActive);
    const filters = state[LOCAL_STORAGE_KEYS.PRIVACY]?.filters ?? [];
    const isInactive = !url || !isActive || match(url, filters);
    const status = isInactive ? "inactive" : "active";
    const sizes = ["16", "48", "96"];

    const paths = sizes.reduce(
      (acc, size) => {
        acc[size] = getExtensionURL(`images/swash/${status}-${size}.png`);
        return acc;
      },
      {} as Record<string, string>,
    );

    setBrowserIcon({ path: paths });
  } catch (error) {
    logger.debug("App icon update skipped", error);
  }
}

async function getAjaxHandlerIfActive(): Promise<AjaxHandler | undefined> {
  if (!(await isExtensionActive())) return undefined;
  const page = await getPageService();
  return page.getHandler<AjaxHandler>(ModuleHandler.AJAX);
}

function isHttpUrl(url?: string): boolean {
  return Boolean(
    url && (url.startsWith("http://") || url.startsWith("https://")),
  );
}

async function onTabCreated(tab: Tabs.Tab): Promise<void> {
  if (await checkAndRedirectNewTab(tab)) return;

  if (tab.id !== undefined && isHttpUrl(tab.url)) {
    const ajax = await getAjaxHandlerIfActive();
    await ajax?.handleTabCreated(tab);
  }
}

async function onTabUpdated(
  tabId: number,
  changeInfo: Tabs.OnUpdatedChangeInfoType,
  tab: Tabs.Tab,
): Promise<void> {
  if (changeInfo.status === "complete") {
    if (await checkAndRedirectNewTab(tab)) return;
    await handleOAuthTabUpdated(tabId, changeInfo);
  }

  if (changeInfo.url && tab.active) {
    await updateAppIconForUrl(tab.url);
  }

  if (isHttpUrl(changeInfo.url)) {
    const ajax = await getAjaxHandlerIfActive();
    await ajax?.handleTabUpdated(tabId, changeInfo.url);
  }
}

async function onTabActivated(
  activeInfo: Tabs.OnActivatedActiveInfoType,
): Promise<void> {
  try {
    const tab = await tabs.get(activeInfo.tabId);
    await updateAppIconForUrl(tab?.url);
  } catch {
    // Tab may have closed before tabs.get resolved.
  }

  await handleOAuthTabActivated(activeInfo);
}

async function onTabRemoved(tabId: number): Promise<void> {
  await handleOAuthTabRemoved(tabId);
  await AjaxHandler.clearTabSession(tabId);
}

export function registerTabEvents(): void {
  if (!tabs.onCreated.hasListener(onTabCreated)) {
    tabs.onCreated.addListener(onTabCreated);
  }
  if (!tabs.onUpdated.hasListener(onTabUpdated)) {
    tabs.onUpdated.addListener(onTabUpdated);
  }
  if (!tabs.onActivated.hasListener(onTabActivated)) {
    tabs.onActivated.addListener(onTabActivated);
  }
  if (!tabs.onRemoved.hasListener(onTabRemoved)) {
    tabs.onRemoved.addListener(onTabRemoved);
  }
}
