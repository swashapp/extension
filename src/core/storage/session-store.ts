import { Storage, storage } from "webextension-polyfill";

import { Mutex } from "@/core/base/mutex.lock";
import { Any } from "@/types/any.type";

const fallbackStore = new Map<string, Any>();
const keyMutexes = new Map<string, Mutex>();

function getKeyMutex(key: string): Mutex {
  let mutex = keyMutexes.get(key);
  if (!mutex) {
    mutex = new Mutex();
    keyMutexes.set(key, mutex);
  }
  return mutex;
}

function getSessionArea(): Storage.StorageArea | undefined {
  return (storage as unknown as { session?: Storage.StorageArea }).session;
}

export async function getSessionValue<T>(key: string, fallback: T): Promise<T> {
  const session = getSessionArea();
  if (!session) {
    return (fallbackStore.has(key) ? fallbackStore.get(key) : fallback) as T;
  }

  const data = await session.get(key);
  return (key in data ? data[key] : fallback) as T;
}

export async function setSessionValue<T>(key: string, value: T): Promise<void> {
  const session = getSessionArea();
  if (!session) {
    fallbackStore.set(key, value);
    return;
  }

  await session.set({ [key]: value });
}

export async function updateSessionValue<T>(
  key: string,
  fallback: T,
  updater: (current: T) => T | undefined,
): Promise<T> {
  const mutex = getKeyMutex(key);
  await mutex.lock();
  try {
    const current = await getSessionValue<T>(key, fallback);
    const next = updater(current);
    if (next !== undefined) {
      await setSessionValue(key, next);
      return next;
    }
    return current;
  } finally {
    mutex.unlock();
  }
}
