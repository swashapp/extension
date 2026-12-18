import {
  bookmarks,
  Bookmarks,
  Storage,
  storage,
  WebRequest,
  webRequest,
} from "webextension-polyfill";

import { AjaxHandler } from "@/core/handlers/ajax.handler";
import { BrowsingHandler } from "@/core/handlers/browsing.handler";
import { getPageService, isExtensionActive } from "@/core/runtime";
import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { ModuleHandler } from "@/enums/handler.enum";
import { AppStates } from "@/types/coordinator.type";
import { Logger } from "@/utils/log.util";

const logger = new Logger("CollectionEvents");

function onBeforeRequest(details: WebRequest.OnBeforeRequestDetailsType): void {
  if (details.tabId < 0) return;
  void (async () => {
    if (!(await isExtensionActive())) return;

    try {
      const page = await getPageService();
      const browsing = page.getHandler<BrowsingHandler>(ModuleHandler.BROWSING);
      await browsing?.onBeforeRequest(details);
    } catch (error) {
      logger.error("Error in onBeforeRequest dispatch", error);
    }
  })();
}

function onHeadersReceived(
  details: WebRequest.OnHeadersReceivedDetailsType,
): void {
  if (details.tabId < 0) return;
  void (async () => {
    if (!(await isExtensionActive())) return;

    try {
      const page = await getPageService();
      const browsing = page.getHandler<BrowsingHandler>(ModuleHandler.BROWSING);
      await browsing?.onHeadersReceived(details);
    } catch (error) {
      logger.error("Error in onHeadersReceived dispatch", error);
    }
  })();
}

async function onCompleted(
  details: WebRequest.OnCompletedDetailsType,
): Promise<void> {
  if (!details.tabId || details.tabId < 0) return;
  if (!(await isExtensionActive())) return;
  if (!(await AjaxHandler.isTabRecording(details.tabId))) return;

  try {
    const page = await getPageService();
    const ajax = page.getHandler<AjaxHandler>(ModuleHandler.AJAX);
    await ajax?.onCompleted(details);
  } catch (error) {
    logger.error("Error in onCompleted dispatch", error);
  }
}

async function onBookmarkCreated(
  id: string,
  bookmark: Bookmarks.BookmarkTreeNode,
): Promise<void> {
  if (!(await isExtensionActive())) return;

  try {
    const page = await getPageService();
    const browsing = page.getHandler<BrowsingHandler>(ModuleHandler.BROWSING);
    await browsing?.onBookmarkCreated(id, bookmark);
  } catch (error) {
    logger.error("Error in onBookmarkCreated dispatch", error);
  }
}

async function onBookmarkChanged(
  id: string,
  changeInfo: Bookmarks.OnChangedChangeInfoType,
): Promise<void> {
  if (!(await isExtensionActive())) return;

  try {
    const page = await getPageService();
    const browsing = page.getHandler<BrowsingHandler>(ModuleHandler.BROWSING);
    await browsing?.onBookmarkChanged(id, changeInfo);
  } catch (error) {
    logger.error("Error in onBookmarkChanged dispatch", error);
  }
}

function attachWebRequestListeners(): void {
  if (!webRequest.onBeforeRequest.hasListener(onBeforeRequest)) {
    webRequest.onBeforeRequest.addListener(
      onBeforeRequest,
      { urls: ["*://*/*"] },
      ["requestBody"],
    );
  }
  if (!webRequest.onHeadersReceived.hasListener(onHeadersReceived)) {
    webRequest.onHeadersReceived.addListener(onHeadersReceived, {
      urls: ["*://*/*"],
    });
  }
  if (!webRequest.onCompleted.hasListener(onCompleted)) {
    webRequest.onCompleted.addListener(onCompleted, { urls: ["*://*/*"] });
  }
}

function detachWebRequestListeners(): void {
  webRequest.onBeforeRequest.removeListener(onBeforeRequest);
  webRequest.onHeadersReceived.removeListener(onHeadersReceived);
  webRequest.onCompleted.removeListener(onCompleted);
}

function syncWebRequestListeners(active: boolean): void {
  if (active) attachWebRequestListeners();
  else detachWebRequestListeners();
}

// Set once a storage change reports isActive, so a slower startup read
// cannot apply a stale value after it (ADR 0046).
let activeFromChange = false;

function onStorageChanged(
  changes: Record<string, Storage.StorageChange>,
  areaName: string,
): void {
  if (areaName !== "local") return;
  const change = changes[LOCAL_STORAGE_KEYS.COORDINATOR];
  if (!change) return;
  activeFromChange = true;
  const next = change.newValue as Partial<AppStates> | undefined;
  syncWebRequestListeners(Boolean(next?.isActive));
}

export function registerCollectionEvents(): void {
  // Registered at top level so a wake never misses the first request; removed
  // below while Swash is off so requests stop waking the worker (ADR 0046).
  attachWebRequestListeners();
  if (!storage.onChanged.hasListener(onStorageChanged)) {
    storage.onChanged.addListener(onStorageChanged);
  }
  void isExtensionActive()
    .then((active) => {
      if (!activeFromChange) syncWebRequestListeners(active);
    })
    .catch((error) => {
      logger.error("Failed to read active state for webRequest sync", error);
    });

  if (!bookmarks.onCreated.hasListener(onBookmarkCreated)) {
    bookmarks.onCreated.addListener(onBookmarkCreated);
  }
  if (!bookmarks.onChanged.hasListener(onBookmarkChanged)) {
    bookmarks.onChanged.addListener(onBookmarkChanged);
  }
}
