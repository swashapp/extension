import { AppCoordinator } from "@/core/app-coordinator";
import { BaseStorageManager } from "@/core/base/storage.manager";
import { InitialConfiguration } from "@/core/data/initial-configuration";
import { ensureConfigRefreshAlarm } from "@/core/events/alarms";
import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { GetAppConfigRes } from "@/types/api/app.type";
import {
  ConfigurationStorage,
  ConfigurationStorageSchema,
} from "@/types/storage/configuration.type";

export class ConfigurationManager extends BaseStorageManager<ConfigurationStorage> {
  private static instance: ConfigurationManager;
  private updater:
    | ((last_version: string) => Promise<GetAppConfigRes>)
    | undefined;

  private constructor(protected coordinator: AppCoordinator) {
    super(InitialConfiguration, LOCAL_STORAGE_KEYS.CONFIGURATION);
  }

  public override async init() {
    await super.init();
    await this.update(InitialConfiguration);
  }

  private async update(config: ConfigurationStorage) {
    const { success, error } = ConfigurationStorageSchema.safeParse(config);
    if (!success) {
      this.logger.error("Invalid configuration", error);
      return;
    }

    if (BigInt(config.version) <= BigInt(this.get("version"))) {
      this.logger.warn("Configuration is already up to date");
      return;
    }

    const { last_revision } = this.get("update");
    config.update.last_revision = last_revision;

    await this.coordinator.set("isOutOfDate", true);
    await this.setAll(config);
    await this.coordinator.set("isOutOfDate", false);
    await ensureConfigRefreshAlarm(config.update.interval);
    this.logger.info("Configuration updated");
  }

  public async checkForUpdates(): Promise<void> {
    this.logger.debug("Start configuration update process");
    if (!this.updater) {
      this.logger.warn("Updater not defined");
      return;
    }

    const update = this.get("update");
    try {
      const data = await this.updater(update.last_revision);
      if (!data?.config || !data?.version) {
        this.logger.info("No new configuration available");
        return;
      }

      if (BigInt(data.version) <= BigInt(update.last_revision)) {
        this.logger.warn(
          `New revision ${data.version} is not greater than last_revision ${update.last_revision}`,
        );
        return;
      }

      // Store the revision only once the config is applied, so a failed
      // update is fetched again on the next check.
      await this.update(data.config);
      await this.set("update", {
        ...this.get("update"),
        last_revision: `${data.version}`,
      });
      this.logger.debug("Stored updated last_revision");
    } catch (error) {
      this.logger.error("Configuration update failed", error);
    }
  }

  public static async getInstance(
    coordinator: AppCoordinator,
  ): Promise<ConfigurationManager> {
    if (!ConfigurationManager.instance) {
      const instance = new ConfigurationManager(coordinator);
      await instance.init();
      ConfigurationManager.instance = instance;
    }
    return ConfigurationManager.instance;
  }

  public setUpdater(
    updater: (last_version: string) => Promise<GetAppConfigRes>,
  ) {
    this.updater = updater;
    this.logger.debug("Updater function set");
  }
}
