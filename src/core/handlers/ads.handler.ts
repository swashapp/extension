import { BaseModuleHandler } from "@/core/base/module.handler";
import { PreferenceManager } from "@/core/managers/preference.manager";
import { getHelpers } from "@/core/runtime";
import { ModuleHandler } from "@/enums/handler.enum";
import { PlatformOS } from "@/enums/platform.enum";
import { InMemoryModules } from "@/types/handler/module.type";
import { ModuleConfiguration } from "@/types/storage/configuration.type";
import { isTimeAfter } from "@/utils/date.util";
import { wildcard } from "@/utils/pattern.util";

export class AdsHandler extends BaseModuleHandler<ModuleHandler.ADS> {
  constructor(
    onDiskModules: ModuleConfiguration,
    os: PlatformOS,
    private preferences: PreferenceManager,
  ) {
    super(ModuleHandler.ADS, onDiskModules, os);
    this.contentScriptId = "AdsHandler";
    this.scripts = ["/core/scripts/ads.script.js"];

    this.getModules = this.getModules.bind(this);
    this.getAdSlot = this.getAdSlot.bind(this);
  }

  public async load(syncScripts: boolean = true) {
    if (syncScripts) await this.registerContentScript();
  }

  public async unload(syncScripts: boolean = true) {
    if (syncScripts) await this.unregisterContentScript();
  }

  public async getModules(url: string) {
    const modules: InMemoryModules<ModuleHandler.ADS>[] = [];

    const { status, filters } = this.preferences.get("ads");
    const { endsAt, urls } = filters;

    if (!status.integrated || isTimeAfter(endsAt) || urls.length === 0) {
      return modules;
    }

    for (const module of this.modules) {
      let excluded = false;

      for (const item of new Set([...module.url_excludes, ...filters.urls])) {
        if (wildcard(url, item)) {
          excluded = true;
        }
      }

      if (!excluded) {
        for (const item of module.url_matches) {
          if (wildcard(url, item)) {
            const items = module.items.filter(function (item) {
              return item.is_enabled && wildcard(url, item.url_match);
            });

            modules.push({ ...module, items: items });
          }
        }
      }
    }

    return modules;
  }

  // ads.script.ts asks for a slot per placement; the ads service owns zones.
  public async getAdSlot(width: number, height: number) {
    return (await getHelpers()).ads.getAdSlot(width, height);
  }
}
