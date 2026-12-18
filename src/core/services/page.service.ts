import { scripting } from "webextension-polyfill";

import { Mutex } from "@/core/base/mutex.lock";
import { BaseScriptHandler } from "@/core/base/script.handler";
import { AdsHandler } from "@/core/handlers/ads.handler";
import { AjaxHandler } from "@/core/handlers/ajax.handler";
import { BrowsingHandler } from "@/core/handlers/browsing.handler";
import { ContentHandler } from "@/core/handlers/content.handler";
import { SdkHandler } from "@/core/handlers/sdk.handler";
import { ModuleHandler, OtherHandler } from "@/enums/handler.enum";
import { Any } from "@/types/any.type";
import { Managers } from "@/types/app.type";
import { getSystemInfo } from "@/utils/browser.util";
import { Logger } from "@/utils/log.util";

import { DataService } from "./data.service";

const TEMPORARY_SCRIPT_IDS = ["AdsHandler", "AjaxHandler", "ContentHandler"];

export class PageService {
  private temporary: Record<string, BaseScriptHandler> = {};
  private permanent: Record<string, BaseScriptHandler> = {};
  private readonly lifecycleMutex = new Mutex();
  private initialized = false;
  private readonly logger = new Logger(this.constructor.name);

  constructor(
    protected managers: Managers,
    protected data: DataService,
  ) {
    this.logger.info("Starting initialization");

    this.onActiveChange = this.onActiveChange.bind(this);
    this.permanent[OtherHandler.SDK] = new SdkHandler();

    this.logger.info("Initialization completed");

    return new Proxy(this, {
      get: (target, prop) => {
        if (prop in target) {
          const value = (target as Any)[prop];
          if (typeof value === "function") {
            return value.bind(target);
          }
          return value;
        }

        if (
          typeof prop === "string" &&
          (prop in target.temporary || prop in target.permanent)
        ) {
          let handler = target.temporary[prop];
          if (!handler) handler = target.permanent[prop];

          return (methodName: string, ...args: Any[]) => {
            const method = (handler as Any)[methodName];
            if (typeof method === "function") return method(...args);
          };
        }
        return undefined;
      },
    });
  }

  public getHandler<T extends BaseScriptHandler>(
    key: ModuleHandler | OtherHandler,
  ): T | undefined {
    return (this.temporary[key] ?? this.permanent[key]) as T | undefined;
  }

  public async init(options: { syncScripts?: boolean } = {}): Promise<void> {
    const { syncScripts = false } = options;

    await this.lifecycleMutex.lock();
    try {
      if (this.initialized) return;
      this.initialized = true;

      this.logger.debug("Launching permanent handlers");
      await Promise.all(
        Object.entries(this.permanent).map(async ([key, handler]) => {
          this.logger.debug(`Loading permanent handler: ${key}`);
          await handler.load(syncScripts);
          this.logger.debug(`Permanent handler loaded: ${key}`);
        }),
      );
      this.logger.info("Permanent handlers launched");

      this.managers.coordinator.subscribe(
        "isOutOfDate",
        async (value, oldValue) => {
          if (value !== oldValue && !value) {
            await this.lifecycleMutex.lock();
            try {
              this.logger.info("Updating configuration");
              await this.shutdown(true);
              if (this.managers.coordinator.get("isActive")) {
                await this.launch(true);
              }
              this.logger.info("Configuration updated");
            } finally {
              this.lifecycleMutex.unlock();
            }
          }
        },
      );

      this.managers.coordinator.subscribe("isActive", this.onActiveChange);

      if (this.managers.coordinator.get("isActive")) {
        await this.launch(syncScripts);
      } else if (syncScripts) {
        await this.unregisterTemporaryScripts();
      }
    } finally {
      this.lifecycleMutex.unlock();
    }
  }

  public async syncContentScripts(): Promise<void> {
    await this.lifecycleMutex.lock();
    try {
      await Promise.all(
        Object.values(this.permanent).map((handler) =>
          handler.registerContentScript(),
        ),
      );

      if (this.managers.coordinator.get("isActive")) {
        if (Object.keys(this.temporary).length === 0) {
          await this.launch(true);
        } else {
          await Promise.all(
            Object.values(this.temporary).map((handler) =>
              handler.registerContentScript(),
            ),
          );
        }
      } else {
        await this.unregisterTemporaryScripts();
      }
    } finally {
      this.lifecycleMutex.unlock();
    }
  }

  private async onActiveChange(active: boolean): Promise<void> {
    await this.lifecycleMutex.lock();
    try {
      if (active) {
        this.logger.debug("Launching temporary handlers");
        await this.launch(true);
        this.logger.info("Temporary handlers launched");
      } else {
        this.logger.debug("Shutting down temporary handlers");
        await this.shutdown(true);
        this.logger.info("Temporary handlers shutdown completed");
      }
    } finally {
      this.lifecycleMutex.unlock();
    }
  }

  private async unregisterTemporaryScripts(): Promise<void> {
    try {
      const existing = await scripting.getRegisteredContentScripts({
        ids: TEMPORARY_SCRIPT_IDS,
      });
      if (existing.length === 0) return;

      await scripting.unregisterContentScripts({
        ids: existing.map((script) => script.id),
      });
      this.logger.info("Unregistered temporary content scripts");
    } catch (error) {
      this.logger.error(
        "Temporary content script unregistration failed",
        error,
      );
    }
  }

  private async launch(syncScripts: boolean): Promise<void> {
    const { osName } = await getSystemInfo();

    this.temporary[ModuleHandler.ADS] = new AdsHandler(
      this.managers.configs.get("modules"),
      osName,
      this.managers.preferences,
    );
    this.temporary[ModuleHandler.AJAX] = new AjaxHandler(
      this.managers.configs.get("modules"),
      osName,
      this.data,
    );
    this.temporary[ModuleHandler.BROWSING] = new BrowsingHandler(
      this.managers.configs.get("modules"),
      osName,
      this.data,
    );

    this.temporary[ModuleHandler.CONTENT] = new ContentHandler(
      this.managers.configs.get("modules"),
      osName,
    );

    await Promise.all(
      Object.entries(this.temporary).map(async ([key, handler]) => {
        this.logger.debug(`Loading temporary handler: ${key}`);
        await handler.load(syncScripts);
        this.logger.debug(`Temporary handler loaded: ${key}`);
      }),
    );
  }

  private async shutdown(syncScripts: boolean): Promise<void> {
    await Promise.all(
      Object.entries(this.temporary).map(async ([key, handler]) => {
        this.logger.debug(`Unloading temporary handler: ${key}`);
        await handler.unload(syncScripts);
        this.logger.debug(`Temporary handler unloaded: ${key}`);
      }),
    );
    this.temporary = {};
  }
}
