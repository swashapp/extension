import { alarms, Alarms } from "webextension-polyfill";

import { Mutex } from "@/core/base/mutex.lock";
import {
  getConfigManager,
  getHelpers,
  isExtensionActive,
} from "@/core/runtime";
import { Logger } from "@/utils/log.util";

export const ALARM_NAMES = {
  CONFIG_REFRESH: "swash:config-refresh",
  FLUSH_DELAYED_QUEUE: "swash:flush-delayed-queue",
} as const;

const MIN_PERIOD_MINUTES = 1;
const MIN_DELAY_MS = 30000;
const logger = new Logger("AlarmEvents");
const flushAlarmMutex = new Mutex();

export async function ensureConfigRefreshAlarm(
  intervalMs: number,
): Promise<void> {
  const periodInMinutes = Math.max(MIN_PERIOD_MINUTES, intervalMs / 60000);
  const existing = await alarms.get(ALARM_NAMES.CONFIG_REFRESH);
  if (existing && existing.periodInMinutes === periodInMinutes) return;

  await alarms.create(ALARM_NAMES.CONFIG_REFRESH, { periodInMinutes });
  logger.debug(`Scheduled config refresh alarm every ${periodInMinutes}m`);
}

export async function ensureFlushAlarm(active: boolean): Promise<void> {
  await flushAlarmMutex.lock();
  try {
    if (!active) {
      await alarms.clear(ALARM_NAMES.FLUSH_DELAYED_QUEUE);
      logger.debug("Cleared delayed flush alarm");
      return;
    }

    const existing = await alarms.get(ALARM_NAMES.FLUSH_DELAYED_QUEUE);
    if (existing) return;

    await alarms.create(ALARM_NAMES.FLUSH_DELAYED_QUEUE, {
      periodInMinutes: MIN_PERIOD_MINUTES,
    });
    logger.debug("Scheduled delayed flush alarm");
  } finally {
    flushAlarmMutex.unlock();
  }
}

export async function scheduleDelayedFlush(delayMs: number): Promise<void> {
  await flushAlarmMutex.lock();
  try {
    const targetWhen = Date.now() + Math.max(MIN_DELAY_MS, delayMs);
    const existing = await alarms.get(ALARM_NAMES.FLUSH_DELAYED_QUEUE);
    if (existing && existing.scheduledTime <= targetWhen) return;

    await alarms.create(ALARM_NAMES.FLUSH_DELAYED_QUEUE, {
      when: targetWhen,
      periodInMinutes: MIN_PERIOD_MINUTES,
    });
  } finally {
    flushAlarmMutex.unlock();
  }
}

async function onAlarm(alarm: Alarms.Alarm): Promise<void> {
  try {
    switch (alarm.name) {
      case ALARM_NAMES.CONFIG_REFRESH: {
        const configs = await getConfigManager();
        await configs.checkForUpdates();
        break;
      }
      case ALARM_NAMES.FLUSH_DELAYED_QUEUE: {
        if (!(await isExtensionActive())) {
          // Swash is off: stop waking the worker every minute.
          await ensureFlushAlarm(false);
          return;
        }
        const helpers = await getHelpers();
        await helpers.data.sendDelayed();
        break;
      }
      default:
        break;
    }
  } catch (error) {
    logger.error(`Alarm handler failed for ${alarm.name}`, error);
  }
}

export function registerAlarmEvents(): void {
  if (!alarms.onAlarm.hasListener(onAlarm)) {
    alarms.onAlarm.addListener(onAlarm);
  }
}
