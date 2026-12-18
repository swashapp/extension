// The fake browser must be one instance shared by tests and by every module
// copy that `vi.resetModules()` creates, so it lives on globalThis.
import * as impl from "./browser-impl";

type FakeBrowserModule = typeof impl;
const holder = globalThis as unknown as {
  __swashFakeBrowser?: FakeBrowserModule;
};
const shared: FakeBrowserModule = (holder.__swashFakeBrowser ??= impl);

export const {
  FakeEvent,
  FakeWebRequestEvent,
  urlMatchesPattern,
  EXTENSION_ID,
  EXTENSION_ORIGIN,
  runtime,
  setManifestVersion,
  extensionSender,
  contentSender,
  deliverMessage,
  storage,
  tabs,
  putTab,
  windows,
  webRequest,
  bookmarks,
  scripting,
  alarms,
  fireDueAlarms,
  iconCalls,
  action,
  notificationCalls,
  notifications,
  downloads,
  clearListeners,
  resetBrowser,
} = shared;

export default shared.default;
