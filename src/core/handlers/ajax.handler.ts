import { tabs, Tabs, WebRequest } from "webextension-polyfill";

import { BaseModuleHandler } from "@/core/base/module.handler";
import { DataService } from "@/core/services/data.service";
import { SESSION_STORAGE_KEYS } from "@/core/storage/keys";
import {
  getSessionValue,
  setSessionValue,
  updateSessionValue,
} from "@/core/storage/session-store";
import { ModuleHandler } from "@/enums/handler.enum";
import { PlatformOS } from "@/enums/platform.enum";
import { InMemoryModules } from "@/types/handler/module.type";
import { ModuleConfiguration } from "@/types/storage/configuration.type";
import { createMessageHeader } from "@/utils/message.util";
import { matchesWebRequestFilter, wildcard } from "@/utils/pattern.util";

type RecordingMap = Record<string, number>;
type TabMatchMap = Record<string, boolean>;

export class AjaxHandler extends BaseModuleHandler<ModuleHandler.AJAX> {
  constructor(
    onDiskModules: ModuleConfiguration,
    os: PlatformOS,
    protected data: DataService,
  ) {
    super(ModuleHandler.AJAX, onDiskModules, os);
    this.contentScriptId = "AjaxHandler";
    this.scripts = ["/core/scripts/ajax.script.js"];

    this.getModules = this.getModules.bind(this);
    this.record = this.record.bind(this);
  }

  private matchesAnyModule(url?: string): boolean {
    if (!url) return false;
    return Array.from(this.modules).some((collector) =>
      collector.url_matches.some((pattern) => wildcard(url, pattern)),
    );
  }

  private async setTabMatch(tabId: number, url?: string): Promise<void> {
    const matched = this.matchesAnyModule(url);
    await updateSessionValue<TabMatchMap>(
      SESSION_STORAGE_KEYS.AJAX_TABS,
      {},
      (current) => ({
        ...current,
        [String(tabId)]: matched,
      }),
    );
  }

  public static async isTabRecording(tabId: number): Promise<boolean> {
    const key = String(tabId);
    const recording = await getSessionValue<RecordingMap>(
      SESSION_STORAGE_KEYS.AJAX_RECORDING,
      {},
    );
    const expiresAt = recording[key];
    if (!expiresAt) return false;

    if (Date.now() > expiresAt) {
      await updateSessionValue<RecordingMap>(
        SESSION_STORAGE_KEYS.AJAX_RECORDING,
        {},
        (current) => {
          if (!(key in current) || Date.now() <= current[key]) return undefined;
          const next = { ...current };
          delete next[key];
          return next;
        },
      );
      return false;
    }

    return true;
  }

  public static async clearTabSession(tabId: number): Promise<void> {
    const key = String(tabId);
    await Promise.all([
      updateSessionValue<RecordingMap>(
        SESSION_STORAGE_KEYS.AJAX_RECORDING,
        {},
        (current) => {
          if (!(key in current)) return undefined;
          const next = { ...current };
          delete next[key];
          return next;
        },
      ),
      updateSessionValue<TabMatchMap>(
        SESSION_STORAGE_KEYS.AJAX_TABS,
        {},
        (current) => {
          if (!(key in current)) return undefined;
          const next = { ...current };
          delete next[key];
          return next;
        },
      ),
    ]);
  }

  public async handleTabCreated(tab: Tabs.Tab): Promise<void> {
    if (tab.id === undefined) return;
    await this.setTabMatch(tab.id, tab.url);
  }

  public async handleTabUpdated(tabId: number, url?: string): Promise<void> {
    if (!url) return;
    await this.setTabMatch(tabId, url);
  }

  public async onCompleted(
    details: WebRequest.OnCompletedDetailsType,
  ): Promise<void> {
    const tabId = details.tabId;
    if (!tabId || tabId < 0) return;
    if (!(await AjaxHandler.isTabRecording(tabId))) return;

    // The tab's page is checked for exclusion too, not only the request host.
    let pageUrl: string | undefined;
    try {
      pageUrl = (await tabs.get(tabId))?.url;
    } catch {
      return;
    }

    const enabledTabs = await getSessionValue<TabMatchMap>(
      SESSION_STORAGE_KEYS.AJAX_TABS,
      {},
    );
    let isMatchedTab = enabledTabs[String(tabId)];
    if (isMatchedTab === undefined) {
      isMatchedTab = this.matchesAnyModule(pageUrl);
      await this.setTabMatch(tabId, pageUrl);
    }
    if (!isMatchedTab) return;

    const {
      frameId,
      fromCache,
      initiator,
      method,
      parentFrameId,
      requestId,
      statusCode,
      statusLine,
      timeStamp,
      type,
      url,
    } = details;

    for (const module of this.modules) {
      for (const item of module.items) {
        if (item.hook !== "webRequest") continue;
        const filter = item.filter ?? module.filter;
        if (!matchesWebRequestFilter(url, type, filter)) continue;

        await this.data.collect(
          {
            origin: url,
            header: createMessageHeader("ajax", item.name, module),
            data: {
              out: {
                frameId,
                fromCache,
                initiator,
                method,
                parentFrameId,
                requestId,
                statusCode,
                statusLine,
                tabId,
                timeStamp,
                type,
                url,
              },
              schems: [
                { jpath: "$.documentId", type: "id" },
                { jpath: "$.documentLifecycle", type: "text" },
                { jpath: "$.frameId", type: "id" },
                { jpath: "$.frameType", type: "text" },
                { jpath: "$.fromCache", type: "text" },
                { jpath: "$.initiator", type: "url" },
                { jpath: "$.method", type: "text" },
                { jpath: "$.parentDocumentId", type: "id" },
                { jpath: "$.parentFrameId", type: "id" },
                { jpath: "$.requestId", type: "id" },
                { jpath: "$.statusCode", type: "text" },
                { jpath: "$.statusLine", type: "text" },
                { jpath: "$.tabId", type: "id" },
                { jpath: "$.timeStamp", type: "time" },
                { jpath: "$.type", type: "text" },
                { jpath: "$.url", type: "url" },
              ],
            },
          },
          pageUrl,
        );
      }
    }
  }

  public async load(syncScripts: boolean = true) {
    if (syncScripts) await this.registerContentScript();
  }

  public async unload(syncScripts: boolean = true) {
    if (syncScripts) await this.unregisterContentScript();
    await Promise.all([
      setSessionValue(SESSION_STORAGE_KEYS.AJAX_RECORDING, {}),
      setSessionValue(SESSION_STORAGE_KEYS.AJAX_TABS, {}),
    ]);
  }

  public async getModules(url: string) {
    const modules: InMemoryModules<ModuleHandler.AJAX>[] = [];
    for (const module of this.modules) {
      for (const item of module.url_matches) {
        if (wildcard(url, item)) {
          modules.push(module);
          break;
        }
      }
    }
    return modules;
  }

  // `page` is the sender's tab, which the dispatcher takes from the browser.
  public async record(duration: number, page?: { id?: number; url?: string }) {
    if (page?.id !== undefined) {
      const tabId = page.id;
      const expiresAt = Date.now() + duration;
      await updateSessionValue<RecordingMap>(
        SESSION_STORAGE_KEYS.AJAX_RECORDING,
        {},
        (current) => ({
          ...current,
          [String(tabId)]: expiresAt,
        }),
      );
      await this.setTabMatch(tabId, page.url);
    }
  }
}
