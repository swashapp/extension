import { Storage, storage } from "webextension-polyfill";

import { Any } from "@/types/any.type";

const fallbackStore = new Map<string, Any>();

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
