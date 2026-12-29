// Stands in for webextension-polyfill, which throws outside an extension.
// Any other use logs an error, so the harness fails the test.
function namespace(name: string, known: Record<string, unknown> = {}): object {
  return new Proxy(known, {
    get: (target, key) =>
      target[key as string] ??
      (() => {
        const message = `Unexpected browser API call: ${name}.${String(key)}`;
        console.error(message);
        throw new Error(message);
      }),
  });
}

// Records a call with the helper calls, as `browser.<api>.<method>`.
function recorded(name: string, value?: unknown) {
  return async (...params: unknown[]) => {
    const state = window as Window & {
      __uiHelperCalls?: { name: string; params: unknown[] }[];
    };
    (state.__uiHelperCalls ??= []).push({ name: `browser.${name}`, params });
    return value;
  };
}

export const action = namespace("action");
export const notifications = namespace("notifications");
// The pages need every site, so the grant dialog closes on its own.
export const permissions = namespace("permissions", {
  // A test sets `__uiNoSiteAccess` for a browser that has not given it yet.
  getAll: async () => ({
    origins: (window as Window & { __uiNoSiteAccess?: boolean })
      .__uiNoSiteAccess
      ? []
      : ["<all_urls>"],
  }),
});
// In-page fixtures set `__uiInpage`: the modules `page.getModules` answers,
// and `hold` to keep that answer until the page calls `__uiInpageRelease()`.
// `answers` replies to other `page` calls by their params joined with `:`,
// such as `getAdSlot:240:400`; an `{ error }` answer rejects the call.
type InpageState = {
  modules: unknown[];
  hold?: boolean;
  answers?: Record<string, unknown>;
};

async function sendMessage(message: {
  obj?: string;
  params?: unknown[];
}): Promise<unknown> {
  const state = window as Window & {
    __uiInpage?: InpageState;
    __uiInpageRelease?: () => void;
  };
  if (!state.__uiInpage) {
    const text = "Unexpected browser API call: runtime.sendMessage";
    console.error(text);
    throw new Error(text);
  }
  await recorded("runtime.sendMessage")(message);
  if (message.obj !== "page") return;
  if (message.params?.[0] !== "getModules") {
    const answer = state.__uiInpage.answers?.[(message.params ?? []).join(":")];
    if (answer && typeof answer === "object" && "error" in answer)
      throw new Error(String(answer.error));
    return answer;
  }
  if (state.__uiInpage.hold)
    await new Promise<void>((done) => (state.__uiInpageRelease = done));
  return state.__uiInpage.modules;
}

export const runtime = namespace("runtime", {
  getManifest: () => ({ name: "Swash", version: "0.0.0" }),
  getURL: (path: string) => `chrome-extension://synthetic${path}`,
  sendMessage,
});
export const scripting = namespace("scripting");
type StorageListener = (changes: object, area: string) => void;
const storageListeners = new Set<StorageListener>();
// The helper stub calls it when a coordinator value changes, as Chrome does.
(
  window as Window & { __uiStorageChange?: (changes: object) => void }
).__uiStorageChange = (changes) =>
  storageListeners.forEach((listener) => listener(changes, "local"));

export const storage = namespace("storage", {
  onChanged: {
    addListener: (listener: StorageListener) => storageListeners.add(listener),
    removeListener: (listener: StorageListener) =>
      storageListeners.delete(listener),
  },
});
export const tabs = namespace("tabs", {
  create: recorded("tabs.create", { id: 2 }),
  query: async () => [{ id: 1 }],
  update: recorded("tabs.update", { id: 1 }),
});
export const windows = namespace("windows", { getAll: async () => [] });
export default {
  action,
  notifications,
  permissions,
  runtime,
  scripting,
  storage,
  tabs,
  windows,
};
