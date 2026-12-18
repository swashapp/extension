import { storage } from "webextension-polyfill";

import { Mutex } from "@/core/base/mutex.lock";
import { Any } from "@/types/any.type";
import { Logger } from "@/utils/log.util";
import { copy } from "@/utils/object.util";

export abstract class BaseStorageManager<T> {
  private _cache!: T;
  private readonly name: string;
  private readonly initialData: T | (() => T);
  // Serializes read-modify-write so concurrent changes do not lose each other.
  private readonly writeMutex = new Mutex();
  protected readonly logger = new Logger(this.constructor.name);

  private set cache(value: T) {
    this._cache = this.deserialize(copy(value));
  }

  private get cache(): T {
    return this.deserialize(copy(this._cache));
  }

  private async locked<R>(task: () => Promise<R>): Promise<R> {
    await this.writeMutex.lock();
    try {
      return await task();
    } finally {
      this.writeMutex.unlock();
    }
  }

  private async write(data: T) {
    await storage.local.set({ [this.name]: this.serialize(data) });
    this.cache = data;
  }

  protected constructor(value: T | (() => T), storageKey?: string) {
    this.name =
      storageKey ?? this.constructor.name.replace("Manager", "").toLowerCase();
    this.initialData = value;
    this.logger.info("Initialization completed");
  }

  protected serialize(cache: T): Any {
    return cache as Any;
  }

  protected deserialize(storageData: Any): T {
    return storageData as T;
  }

  protected async init(): Promise<void> {
    this.logger.debug("Start init process");
    await this.create(this.initialData);
    this.logger.debug("Init process completed");
  }

  protected async create(value: T | (() => T)): Promise<void> {
    this.logger.debug(`Fetch local storage data`);
    const local = await storage.local.get(this.name);
    if (!(this.name in local)) {
      this.logger.info(`No storage record, creating new record`);
      const resolved =
        typeof value === "function" ? (value as () => T)() : value;
      await this.setAll(resolved);
      this.logger.info("Storage record created");
    } else {
      this.logger.info(`Storage record exists, loading data`);
      this.cache = local[this.name];
    }
  }

  public get<K extends keyof T>(
    key?: T extends string ? undefined : K,
  ): T extends string ? T : T[K] {
    const data = this.cache;

    if (typeof data === "string") return data as Any;
    return data[key as K] as T extends string ? T : T[K];
  }

  public getAll(): T {
    return this.cache;
  }

  public async set<K extends keyof T>(
    keyOrValue: T extends string ? T : K,
    value?: T extends string ? undefined : T[K],
  ): Promise<void> {
    await this.locked(async () => {
      if (typeof this.cache === "string") {
        this.logger.debug("Update record");
        await this.write(keyOrValue as T);
      } else {
        if (value === undefined || value === null) return;
        this.logger.debug(`Update record at key ${String(keyOrValue)}`);
        await this.write({ ...this.cache, [keyOrValue as K]: value });
      }
    });
  }

  // Reads the current value and writes the result in one locked step.
  protected async updateValue<K extends keyof T>(
    key: K,
    updater: (current: T[K]) => T[K],
  ): Promise<void> {
    await this.locked(async () => {
      const cache = this.cache;
      this.logger.debug(`Update record at key ${String(key)}`);
      await this.write({ ...cache, [key]: updater(cache[key]) });
    });
  }

  public async setAll(value?: T): Promise<void> {
    if (value === undefined || value === null) return;
    await this.locked(() => this.write(value));
  }
}
