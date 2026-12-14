import {
  bookmarks,
  Bookmarks,
  WebRequest,
  webRequest,
} from "webextension-polyfill";

import { AjaxHandler } from "@/core/handlers/ajax.handler";
import { BrowsingHandler } from "@/core/handlers/browsing.handler";
import { getPageService, isExtensionActive } from "@/core/runtime";
import { ModuleHandler } from "@/enums/handler.enum";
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

export function registerCollectionEvents(): void {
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
  if (!bookmarks.onCreated.hasListener(onBookmarkCreated)) {
    bookmarks.onCreated.addListener(onBookmarkCreated);
  }
  if (!bookmarks.onChanged.hasListener(onBookmarkChanged)) {
    bookmarks.onChanged.addListener(onBookmarkChanged);
  }
}
