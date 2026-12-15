import { tabs } from "webextension-polyfill";

import { AppCoordinator } from "@/core/app-coordinator";
import { BaseStorageManager } from "@/core/base/storage.manager";
import { InitialFilters } from "@/core/data/initial-filters";
import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { MatchType } from "@/enums/pattern.enum";
import { FilterStorage, PrivacyStorage } from "@/types/storage/privacy.type";
import { getExtensionURL, setBrowserIcon } from "@/utils/browser.util";
import { match } from "@/utils/filter.util";

function createFilter(url: string): FilterStorage {
  return {
    value: `*://${new URL(url).host}/*`,
    type: MatchType.Wildcard,
    immutable: false,
  };
}

export class PrivacyManager extends BaseStorageManager<PrivacyStorage> {
  private static instance: PrivacyManager;

  private constructor(protected coordinator: AppCoordinator) {
    super(
      {
        filters: InitialFilters,
        masks: [],
      },
      LOCAL_STORAGE_KEYS.PRIVACY,
    );
    this.onActiveChange = this.onActiveChange.bind(this);
  }

  private updateAppIcon(url?: string) {
    const isInactive =
      !url ||
      !this.coordinator.get("isActive") ||
      match(url, this.get("filters"));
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
    this.logger.debug(`App icon set to ${status}`);
  }

  private async onActiveChange() {
    this.logger.debug("Processing active state change");
    const activeTabs = await tabs.query({ active: true, currentWindow: true });
    this.updateAppIcon(activeTabs?.[0]?.url);
  }

  protected async init() {
    this.logger.debug("Starting initialization");
    await super.init();
    await this.refreshBuiltInFilters();

    this.coordinator.subscribe("isActive", this.onActiveChange);

    const activeTabs = await tabs.query({ active: true, currentWindow: true });
    const activeUrl = activeTabs?.[0]?.url;
    this.updateAppIcon(activeUrl);
    this.logger.info("Initialization completed");
  }

  // Built-in filters follow the shipped list, so fixes reach existing installs.
  private async refreshBuiltInFilters() {
    const stored = this.get("filters").filter((fl) => fl.immutable);
    if (JSON.stringify(stored) === JSON.stringify(InitialFilters)) return;
    await this.updateValue("filters", (filters) => [
      ...InitialFilters,
      ...filters.filter((fl) => !fl.immutable),
    ]);
    this.logger.info("Built-in filters refreshed");
  }

  public static async getInstance(
    coordinator: AppCoordinator,
  ): Promise<PrivacyManager> {
    if (!PrivacyManager.instance) {
      const instance = new PrivacyManager(coordinator);
      await instance.init();
      PrivacyManager.instance = instance;
    }
    return PrivacyManager.instance;
  }

  public getFilters(): string[] {
    this.logger.debug("Retrieving non immutable filters");
    return this.get("filters")
      .filter((fl) => !fl.immutable)
      .map((fl) => fl.value);
  }

  public async addFilter(url: string): Promise<void> {
    this.logger.debug("Adding filter");
    const filter = createFilter(url);
    await this.updateValue("filters", (filters) =>
      filters.some((fl) => fl.value === filter.value)
        ? filters
        : [...filters, filter],
    );
  }

  public async removeFilter(url: string) {
    this.logger.debug("Removing filter");
    const filter = createFilter(url);
    await this.updateValue("filters", (filters) =>
      filters.filter(
        (fl) =>
          fl.value !== filter.value ||
          fl.type !== filter.type ||
          fl.immutable !== filter.immutable,
      ),
    );
  }

  public async addMask(mask: string) {
    this.logger.debug("Adding mask");
    await this.updateValue("masks", (masks) =>
      [...new Set([...masks, mask])].sort(),
    );
    this.logger.info("Mask added");
  }

  public async removeMask(mask: string) {
    this.logger.debug("Removing mask");
    await this.updateValue("masks", (masks) =>
      masks.filter((item) => item !== mask).sort(),
    );
    this.logger.info("Mask removed");
  }
}
