/* eslint-disable @typescript-eslint/no-explicit-any */
// In-memory stand-in for `webextension-polyfill`, aliased in vitest.config.ts.
// It models what the background core relies on: events that wake the worker,
// storage that survives a worker restart, and the browser's webRequest filter.

type Listener = (...args: any[]) => any;

const allEvents: FakeEvent[] = [];

export class FakeEvent {
  private readonly listeners: Listener[] = [];

  constructor() {
    allEvents.push(this);
  }

  addListener(listener: Listener): void {
    if (!this.listeners.includes(listener)) this.listeners.push(listener);
  }

  removeListener(listener: Listener): void {
    const index = this.listeners.indexOf(listener);
    if (index >= 0) this.listeners.splice(index, 1);
  }

  hasListener(listener: Listener): boolean {
    return this.listeners.includes(listener);
  }

  hasListeners(): boolean {
    return this.listeners.length > 0;
  }

  get size(): number {
    return this.listeners.length;
  }

  /** Calls every listener and waits for any promises they return. */
  async dispatch(...args: any[]): Promise<any[]> {
    return Promise.all([...this.listeners].map((l) => l(...args)));
  }

  clear(): void {
    this.listeners.length = 0;
  }
}

// --- webRequest: the browser applies the filter before calling a listener ---

type RequestFilter = { urls?: string[]; types?: string[] };

function escapeRegExp(value: string): string {
  return value.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}

function globToRegExp(glob: string): RegExp {
  return new RegExp("^" + glob.split("*").map(escapeRegExp).join(".*") + "$");
}

/** Chrome match-pattern semantics, enough for the patterns modules use. */
export function urlMatchesPattern(url: string, pattern: string): boolean {
  if (pattern === "<all_urls>") {
    return /^(https?|wss?|ftp|file):\/\//i.test(url);
  }
  const parts = pattern.match(/^([^:]+):\/\/([^/]+)(\/.*)?$/);
  if (!parts) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const [, scheme, host, path = "/*"] = parts;
  const urlScheme = parsed.protocol.slice(0, -1);
  if (
    scheme === "*"
      ? !["http", "https"].includes(urlScheme)
      : scheme !== urlScheme
  ) {
    return false;
  }
  const hostname = parsed.hostname;
  if (host !== "*") {
    if (host.startsWith("*.")) {
      const base = host.slice(2);
      if (hostname !== base && !hostname.endsWith(`.${base}`)) return false;
    } else if (hostname !== host) {
      return false;
    }
  }
  return globToRegExp(path).test(`${parsed.pathname}${parsed.search}`);
}

export class FakeWebRequestEvent extends FakeEvent {
  private readonly filters = new Map<Listener, RequestFilter>();

  override addListener(listener: Listener, filter?: RequestFilter): void {
    super.addListener(listener);
    this.filters.set(listener, filter ?? {});
  }

  override removeListener(listener: Listener): void {
    super.removeListener(listener);
    this.filters.delete(listener);
  }

  /** Delivers a request only to listeners whose filter matches it. */
  override async dispatch(details: any): Promise<any[]> {
    const results: any[] = [];
    for (const [listener, filter] of [...this.filters]) {
      if (filter.types?.length && !filter.types.includes(details.type))
        continue;
      if (
        filter.urls?.length &&
        !filter.urls.some((p) => urlMatchesPattern(details.url, p))
      ) {
        continue;
      }
      results.push(await listener(details));
    }
    return results;
  }

  override clear(): void {
    super.clear();
    this.filters.clear();
  }
}

// --- storage: values are copied, as the real API serializes them ---

const copy = <T>(value: T): T =>
  value === undefined ? value : structuredClone(value);

class FakeStorageArea {
  readonly data = new Map<string, any>();

  constructor(
    private readonly areaName: string,
    private readonly onChanged: FakeEvent,
  ) {}

  async get(keys?: string | string[] | Record<string, any> | null) {
    const result: Record<string, any> = {};
    if (keys === null || keys === undefined) {
      for (const [k, v] of this.data) result[k] = copy(v);
      return result;
    }
    if (typeof keys === "string") keys = [keys];
    if (Array.isArray(keys)) {
      for (const k of keys)
        if (this.data.has(k)) result[k] = copy(this.data.get(k));
      return result;
    }
    for (const [k, fallback] of Object.entries(keys)) {
      result[k] = this.data.has(k) ? copy(this.data.get(k)) : fallback;
    }
    return result;
  }

  async set(items: Record<string, any>): Promise<void> {
    const changes: Record<string, any> = {};
    for (const [k, v] of Object.entries(items)) {
      changes[k] = { oldValue: copy(this.data.get(k)), newValue: copy(v) };
      this.data.set(k, copy(v));
    }
    await this.onChanged.dispatch(changes, this.areaName);
  }

  async remove(keys: string | string[]): Promise<void> {
    const changes: Record<string, any> = {};
    for (const k of typeof keys === "string" ? [keys] : keys) {
      if (!this.data.has(k)) continue;
      changes[k] = { oldValue: copy(this.data.get(k)) };
      this.data.delete(k);
    }
    if (Object.keys(changes).length) {
      await this.onChanged.dispatch(changes, this.areaName);
    }
  }

  async clear(): Promise<void> {
    const keys = [...this.data.keys()];
    await this.remove(keys);
  }
}

// --- the browser ---

export const EXTENSION_ID = "swash-test-extension";
export const EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}/`;

let nextTabId = 1;
const tabStore = new Map<number, any>();

export const runtime = {
  id: EXTENSION_ID,
  lastError: undefined as any,
  onInstalled: new FakeEvent(),
  onStartup: new FakeEvent(),
  onMessage: new FakeEvent(),
  getURL: (path: string) => `${EXTENSION_ORIGIN}${path.replace(/^\//, "")}`,
  getManifest: () => ({ name: "Swash", version: manifestVersion }),
  getPlatformInfo: async () => ({ os: "mac", arch: "arm64" }),
  /** Delivers a message like the browser: the first non-undefined reply wins. */
  sendMessage: async (message: any) =>
    deliverMessage(message, extensionSender()),
};

let manifestVersion = "3.2.0";
export function setManifestVersion(version: string): void {
  manifestVersion = version;
}

export function extensionSender(page = "ui/dashboard.html") {
  return { id: EXTENSION_ID, url: `${EXTENSION_ORIGIN}${page}` };
}

export function contentSender(url: string, tabId = 1) {
  return { id: EXTENSION_ID, url, tab: { id: tabId, url } };
}

/** Sends a message from a given sender and returns the reply or the error. */
export async function deliverMessage(message: any, sender: any): Promise<any> {
  const replies = await runtime.onMessage.dispatch(copy(message), sender);
  const reply = replies.find((r) => r !== undefined);
  return copy(await reply);
}

const storageOnChanged = new FakeEvent();
export const storage = {
  onChanged: storageOnChanged,
  local: new FakeStorageArea("local", storageOnChanged),
  session: new FakeStorageArea("session", storageOnChanged),
};

export const tabs = {
  onCreated: new FakeEvent(),
  onUpdated: new FakeEvent(),
  onActivated: new FakeEvent(),
  onRemoved: new FakeEvent(),
  async create(props: {
    url?: string;
    active?: boolean;
    index?: number;
    windowId?: number;
  }) {
    const tab = {
      id: nextTabId++,
      url: props.url,
      active: props.active ?? true,
      status: "complete",
      index: props.index,
      windowId: props.windowId ?? 1,
    };
    storeTab(tab);
    return copy(tab);
  },
  async get(tabId: number) {
    const tab = tabStore.get(tabId);
    if (!tab) throw new Error(`No tab with id: ${tabId}`);
    return copy(tab);
  },
  async query(query: { active?: boolean } = {}) {
    return [...tabStore.values()]
      .filter((t) => query.active === undefined || t.active === query.active)
      .map(copy);
  },
  async update(tabId: number, props: { url?: string }) {
    const tab = tabStore.get(tabId);
    if (!tab) throw new Error(`No tab with id: ${tabId}`);
    Object.assign(tab, props);
    return copy(tab);
  },
  async remove(tabId: number) {
    tabStore.delete(tabId);
  },
};

export function putTab(tab: {
  id: number;
  url?: string;
  active?: boolean;
  pendingUrl?: string;
  status?: string;
}) {
  storeTab({ windowId: 1, status: "complete", active: true, ...tab });
  nextTabId = Math.max(nextTabId, tab.id + 1);
}

// A window has one active tab: activating a tab deactivates the others.
function storeTab(tab: any) {
  if (tab.active) {
    for (const other of tabStore.values()) {
      if (other.id !== tab.id && other.windowId === tab.windowId) {
        other.active = false;
      }
    }
  }
  tabStore.set(tab.id, tab);
}

export const windows = {
  async getCurrent() {
    return { id: 1, focused: true };
  },
  async getAll() {
    return [{ id: 1, focused: true }];
  },
  async update(id: number) {
    return { id, focused: true };
  },
  async create() {
    return { id: 2, focused: true };
  },
};

export const webRequest = {
  onBeforeRequest: new FakeWebRequestEvent(),
  onHeadersReceived: new FakeWebRequestEvent(),
  onCompleted: new FakeWebRequestEvent(),
};

export const bookmarks = {
  onCreated: new FakeEvent(),
  onChanged: new FakeEvent(),
};

const registeredScripts = new Map<string, any>();
export const scripting = {
  async registerContentScripts(scripts: any[]) {
    for (const s of scripts) {
      if (registeredScripts.has(s.id)) {
        throw new Error(`Duplicate script ID '${s.id}'`);
      }
      registeredScripts.set(s.id, copy(s));
    }
  },
  async getRegisteredContentScripts(filter: { ids?: string[] } = {}) {
    return [...registeredScripts.values()]
      .filter((s) => !filter.ids || filter.ids.includes(s.id))
      .map(copy);
  },
  async unregisterContentScripts(filter: { ids?: string[] } = {}) {
    for (const id of filter.ids ?? [...registeredScripts.keys()]) {
      registeredScripts.delete(id);
    }
  },
  async executeScript(details: any) {
    const tab = tabStore.get(details?.target?.tabId);
    return [{ result: tab?.title ?? "" }];
  },
};

const alarmStore = new Map<string, any>();
export const alarms = {
  onAlarm: new FakeEvent(),
  async create(
    name: string,
    info: { when?: number; delayInMinutes?: number; periodInMinutes?: number },
  ) {
    const scheduledTime =
      info.when ??
      Date.now() + (info.delayInMinutes ?? info.periodInMinutes ?? 0) * 60000;
    alarmStore.set(name, {
      name,
      scheduledTime,
      periodInMinutes: info.periodInMinutes,
    });
  },
  async get(name: string) {
    return copy(alarmStore.get(name));
  },
  async getAll() {
    return [...alarmStore.values()].map(copy);
  },
  async clear(name: string) {
    return alarmStore.delete(name);
  },
  async clearAll() {
    alarmStore.clear();
    return true;
  },
};

/** Fires every alarm due by `now`, as the browser would. */
export async function fireDueAlarms(now = Date.now()): Promise<string[]> {
  const fired: string[] = [];
  for (const alarm of [...alarmStore.values()]) {
    if (alarm.scheduledTime > now) continue;
    fired.push(alarm.name);
    if (alarm.periodInMinutes) {
      alarm.scheduledTime = now + alarm.periodInMinutes * 60000;
    } else {
      alarmStore.delete(alarm.name);
    }
    await alarms.onAlarm.dispatch(copy(alarm));
  }
  return fired;
}

export const iconCalls: any[] = [];
export const action = {
  setIcon: async (details: any) => {
    iconCalls.push(copy(details));
  },
};

export const notificationCalls: any[] = [];
export const notifications = {
  create: async (...args: any[]) => {
    notificationCalls.push(copy(args));
    return "notification";
  },
  onClicked: new FakeEvent(),
};

export const downloads = {
  download: async () => 1,
};

/**
 * Simulates the browser stopping the service worker: every listener and all
 * in-memory module state are gone; storage, alarms, tabs and registered
 * content scripts survive. Re-import the background entry point afterwards.
 */
export function clearListeners(): void {
  for (const event of allEvents) event.clear();
}

/** Resets the whole fake browser between tests. */
export function resetBrowser(): void {
  clearListeners();
  storage.local.data.clear();
  storage.session.data.clear();
  tabStore.clear();
  nextTabId = 1;
  registeredScripts.clear();
  alarmStore.clear();
  iconCalls.length = 0;
  notificationCalls.length = 0;
  manifestVersion = "3.2.0";
  runtime.lastError = undefined;
}

const browser = {
  runtime,
  storage,
  tabs,
  windows,
  webRequest,
  bookmarks,
  scripting,
  alarms,
  action,
  notifications,
  downloads,
};

export default browser;
