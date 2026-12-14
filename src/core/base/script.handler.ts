import { scripting, Tabs } from "webextension-polyfill";

import { executeScript } from "@/utils/browser.util";
import { Logger } from "@/utils/log.util";

export abstract class BaseScriptHandler {
  protected scripts: string[] = [];
  protected matches: string[] = ["http://*/*", "https://*/*"];
  protected contentScriptId = this.constructor.name;
  protected readonly logger = new Logger(this.constructor.name);

  protected constructor() {
    this.execute = this.execute.bind(this);
    this.logger.info(`Initialization completed`);
  }

  private async execute(
    tabId: number,
    { status, url }: Tabs.OnUpdatedChangeInfoType,
  ): Promise<void> {
    if (
      this.scripts.length > 0 &&
      status === "loading" &&
      (url?.startsWith("http") || url?.startsWith("https"))
    ) {
      try {
        await executeScript(tabId, this.scripts);
        this.logger.debug(`Executed scripts on tab ${tabId}`);
      } catch (error) {
        this.logger.error(`Script execution failed`, error);
      }
    }
  }

  public async registerContentScript() {
    if (this.scripts.length === 0) {
      this.logger.warn("No scripts to register");
      return;
    }
    try {
      const script = await scripting.getRegisteredContentScripts({
        ids: [this.contentScriptId],
      });
      if (script.length > 0) {
        const currentMatches = [...(script[0].matches ?? [])].sort().join(",");
        const desiredMatches = [...this.matches].sort().join(",");
        if (currentMatches === desiredMatches) {
          this.logger.warn("Content script already registered");
          return;
        }
        await scripting.unregisterContentScripts({
          ids: [this.contentScriptId],
        });
      }

      await scripting.registerContentScripts([
        {
          id: this.contentScriptId,
          js: this.scripts,
          matches: this.matches,
          runAt: "document_start",
        },
      ]);
      this.logger.info(`Registered content script`);
    } catch (error) {
      this.logger.error("Content script registration failed", error);
    }
  }

  public async unregisterContentScript() {
    if (this.scripts.length === 0) return;
    try {
      const script = await scripting.getRegisteredContentScripts({
        ids: [this.contentScriptId],
      });
      if (script.length === 0) return;

      await scripting.unregisterContentScripts({
        ids: [this.contentScriptId],
      });
      this.logger.info(`Unregistered content script`);
    } catch (error) {
      this.logger.error("Content script unregistration failed", error);
    }
  }

  public abstract load(syncScripts?: boolean): Promise<void> | void;
  public abstract unload(syncScripts?: boolean): Promise<void> | void;
}
