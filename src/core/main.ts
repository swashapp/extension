import { satisfies } from "compare-versions";
import { Runtime, runtime, storage } from "webextension-polyfill";

import { registerAlarmEvents } from "@/core/events/alarms";
import { registerCollectionEvents } from "@/core/events/collection";
import { registerTabEvents } from "@/core/events/tabs";
import { getHelpers, syncAlarms, syncContentScripts } from "@/core/runtime";
import { AppStages } from "@/enums/app.enum";
import { OnInstalledReason } from "@/enums/event.enum";
import { SystemMessage } from "@/enums/message.enum";
import { HelperMessage } from "@/types/app.type";
import { getAppVersion, notify } from "@/utils/browser.util";
import { Logger } from "@/utils/log.util";

const logger = new Logger("Main");

async function onInstall(info: Runtime.OnInstalledDetailsType) {
  if (info.reason === OnInstalledReason.INSTALL) {
    logger.info("Processing installation flow");
    const helpers = await getHelpers();
    await helpers.coordinator.set("stage", AppStages.ONBOARDING);
    await syncContentScripts();
    await syncAlarms();
    notify(
      "default",
      SystemMessage.WELCOME_TO_INSTALLED_SWASH,
      "Welcome to Swash 👋",
    );
  } else if (info.reason === OnInstalledReason.UPDATE) {
    logger.info("Processing extension update flow");
    const previousVersion = info.previousVersion || "0.0.0";
    let helpers;

    if (satisfies(previousVersion, "<3.0.0")) {
      logger.info("Processing migration flow");
      const data = await storage.local.get();
      delete data._backup;
      await storage.local.clear();
      await storage.local.set({ _backup: data });
      logger.info("Legacy data backed up");

      helpers = await getHelpers();
      try {
        await helpers.restore.fromBackup(JSON.stringify(data));
        const status = await helpers.user.getMigrationStatus();
        logger.info("User migration status checked", status);

        if (status.migratable) {
          await helpers.coordinator.set("stage", AppStages.MIGRATING);
        } else {
          await helpers.cache.setTempEmail(status.email);
          await helpers.coordinator.set("stage", AppStages.ONBOARDING);
        }
      } catch (error) {
        logger.error("User migration status check failed", error);
        await helpers.coordinator.set("stage", AppStages.MIGRATING);
      }
    } else {
      helpers = await getHelpers();
    }

    if (satisfies(previousVersion, "<3.1.5")) {
      if (((await helpers.preferences.get("delay")) as number) > 3600000)
        await helpers.preferences.set("delay", 3600000);
    }
    await syncContentScripts();
    await syncAlarms();
    notify(
      "default",
      SystemMessage.WELCOME_TO_UPDATED_SWASH,
      `Swash updated to ${getAppVersion()} 🚀`,
    );
  } else {
    logger.info("Processing browser update flow");
    await syncContentScripts();
    await syncAlarms();
  }
}

async function onStartup() {
  logger.info("Processing startup flow");
  const helpers = await getHelpers();
  await helpers.cache.clearVolatileData();
  await syncContentScripts();
  await syncAlarms();
}

runtime.onInstalled.addListener(onInstall);
runtime.onStartup.addListener(onStartup);
registerTabEvents();
registerCollectionEvents();
registerAlarmEvents();

runtime.onMessage.addListener(async (message: HelperMessage) => {
  const helpers = await getHelpers();

  if (!Object.keys(helpers).includes(message.obj)) return true;
  logger.debug("Received a message", message);

  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  return helpers[message.obj][message.func](...message.params);
});
