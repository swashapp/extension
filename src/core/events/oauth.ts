import { runtime, Tabs, tabs } from "webextension-polyfill";

import { BaseError } from "@/base-error";
import { getHelpers } from "@/core/runtime";
import { SESSION_STORAGE_KEYS } from "@/core/storage/keys";
import {
  getSessionValue,
  updateSessionValue,
} from "@/core/storage/session-store";
import { SystemMessage } from "@/enums/message.enum";
import { CacheStorage } from "@/types/storage/cache.type";
import { getTabTitle } from "@/utils/browser.util";
import { Logger } from "@/utils/log.util";

export interface PendingOAuthTab {
  name: keyof CacheStorage["session"];
  ttl: number;
  // The redirect URL given to the provider; only it may hand back a token.
  redirect: string;
  expiresAt: number;
}

type PendingOAuthMap = Record<string, PendingOAuthTab>;

interface OAuthWaiter {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
  timeoutId: ReturnType<typeof setTimeout>;
  entry: PendingOAuthTab;
}

const logger = new Logger("OAuthEvents");
const waiters = new Map<number, OAuthWaiter>();

function extractAccessTokenFromUrl(url: URL): string | undefined {
  if (url.hash.includes("access_token")) {
    const params = new URLSearchParams(url.hash.substring(1));
    return params.get("access_token") || undefined;
  }
  return;
}

// A page reached in the sign-in tab must not be able to plant its own token.
function isRedirect(url: string, entry: PendingOAuthTab): boolean {
  try {
    const actual = new URL(url);
    const expected = new URL(entry.redirect);
    return (
      actual.origin === expected.origin && actual.pathname === expected.pathname
    );
  } catch {
    return false;
  }
}

function extractAccessTokenFromTitle(title: string): string | null {
  const match = title.match(/access_token=([^&]+)/);
  return match ? match[1] : null;
}

async function readOAuthTabs(): Promise<PendingOAuthMap> {
  return getSessionValue<PendingOAuthMap>(SESSION_STORAGE_KEYS.OAUTH_TABS, {});
}

async function removeOAuthTab(tabId: number): Promise<PendingOAuthTab | null> {
  const key = String(tabId);
  let removed: PendingOAuthTab | null = null;
  await updateSessionValue<PendingOAuthMap>(
    SESSION_STORAGE_KEYS.OAUTH_TABS,
    {},
    (map) => {
      if (!(key in map)) return undefined;
      removed = map[key];
      const next = { ...map };
      delete next[key];
      return next;
    },
  );
  return removed;
}

function settleWaiter(
  tabId: number,
  outcome: { token?: string; error?: Error },
): void {
  const waiter = waiters.get(tabId);
  if (!waiter) return;
  clearTimeout(waiter.timeoutId);
  waiters.delete(tabId);
  if (outcome.error) {
    waiter.reject(outcome.error);
  } else if (outcome.token !== undefined) {
    waiter.resolve(outcome.token);
  }
}

export async function waitForOAuthToken(
  tabId: number,
  entry: Omit<PendingOAuthTab, "expiresAt">,
  timeout: number = 600000,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(async () => {
      logger.error("Auth token wait timed out");
      await removeOAuthTab(tabId);
      settleWaiter(tabId, {
        error: new BaseError(SystemMessage.TIMEOUT_CLOUD_OAUTH_TOKEN),
      });
    }, timeout);

    // The tab handlers read the waiter's entry first, so a tab that
    // completes before the session write below still gets its token.
    const pending = { ...entry, expiresAt: Date.now() + timeout };
    waiters.set(tabId, { resolve, reject, timeoutId, entry: pending });

    void updateSessionValue<PendingOAuthMap>(
      SESSION_STORAGE_KEYS.OAUTH_TABS,
      {},
      // Skip the write if the tab already finished.
      (map) =>
        waiters.has(tabId) ? { ...map, [String(tabId)]: pending } : undefined,
    ).catch((error) => {
      settleWaiter(tabId, {
        error: error instanceof Error ? error : new Error(String(error)),
      });
    });
  });
}

async function completeOAuthTab(
  tabId: number,
  entry: PendingOAuthTab,
  token: string,
): Promise<void> {
  await removeOAuthTab(tabId);

  try {
    const helpers = await getHelpers();
    await helpers.cache.setSession(entry.name, token, entry.ttl);
  } catch (error) {
    logger.error("Failed to store OAuth session token", error);
  }

  try {
    await tabs.remove(tabId);
  } catch {
    // Tab may already be closed.
  }

  settleWaiter(tabId, { token });
}

async function getPendingEntry(tabId: number): Promise<PendingOAuthTab | null> {
  const entry =
    waiters.get(tabId)?.entry ?? (await readOAuthTabs())[String(tabId)];
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    await removeOAuthTab(tabId);
    settleWaiter(tabId, {
      error: new BaseError(SystemMessage.TIMEOUT_CLOUD_OAUTH_TOKEN),
    });
    return null;
  }

  return entry;
}

export async function handleOAuthTabUpdated(
  tabId: number,
  changeInfo: Tabs.OnUpdatedChangeInfoType,
): Promise<void> {
  if (changeInfo.status !== "complete") return;

  const entry = await getPendingEntry(tabId);
  if (!entry) return;

  try {
    const tab = await tabs.get(tabId);
    if (!tab?.url || !isRedirect(tab.url, entry)) return;

    const accessToken = extractAccessTokenFromUrl(new URL(tab.url));
    if (accessToken) {
      logger.debug("Auth token found in URL");
      await completeOAuthTab(tabId, entry, accessToken);
      return;
    }

    const results = await getTabTitle(tabId);
    if (runtime.lastError || !results || !results.length) return;

    const title = results[0].result || results[0];
    const titleToken = extractAccessTokenFromTitle(String(title));
    if (titleToken) {
      logger.debug("Auth token found in tab title");
      await completeOAuthTab(tabId, entry, titleToken);
    }
  } catch (error) {
    logger.error("Error during token extraction from updated tab", error);
  }
}

export async function handleOAuthTabActivated(
  activeInfo: Tabs.OnActivatedActiveInfoType,
): Promise<void> {
  const entry = await getPendingEntry(activeInfo.tabId);
  if (!entry) return;

  try {
    const tab = await tabs.get(activeInfo.tabId);
    if (tab?.url && tab.status === "complete" && isRedirect(tab.url, entry)) {
      const accessToken = extractAccessTokenFromUrl(new URL(tab.url));
      if (accessToken) {
        logger.debug("Auth token found on tab activation");
        await completeOAuthTab(activeInfo.tabId, entry, accessToken);
      }
    }
  } catch (error) {
    logger.error("Error during token extraction on activated tab", error);
  }
}

export async function handleOAuthTabRemoved(tabId: number): Promise<void> {
  const entry = await removeOAuthTab(tabId);
  if (!entry) return;

  logger.warn("Authentication tab removed before token retrieval");
  settleWaiter(tabId, {
    error: new BaseError(SystemMessage.CLOSED_TAB_BEFORE_COMPLETE),
  });
}
