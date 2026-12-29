# Architecture

## Purpose and authority

This document is a code-verified snapshot of the current Swash browser
extension. It records what exists, not why earlier choices were made. Durable
decisions belong in the [ADR index](./adr/README.md).

Runtime code remains authoritative for behavior. Update this document in the
same change whenever a material runtime, interface, data, security, operational,
or verification boundary changes.

## Build and targets

[`vite.config.ts`](../vite.config.ts) builds the extension with Vite and
`vite-plugin-web-extension`. `TARGET` selects `chrome` (default) or `firefox`.
The manifest is [`manifest/base.json`](../manifest/base.json) merged with the
target file, and its version comes from `package.json`. Both targets use
manifest version 3:

- Chrome runs [`src/core/main.ts`](../src/core/main.ts) as a module service
  worker.
- Firefox runs the same file as a module background script.

Every `build:*` script deletes `dist/` and `node_modules/.vite` first, then
writes the unpacked extension to `dist/`. [`dev/release.js`](../dev/release.js)
zips `dist/` into `releases/` with `web-ext`.

## Runtime contexts

| Context         | Entrypoint                                          | Role                                                                                                                                                                                                                                                           |
| --------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background      | [`src/core/main.ts`](../src/core/main.ts)           | Builds the managers and services, handles install, update and startup, and dispatches every message.                                                                                                                                                           |
| Popup           | [`src/ui/popup.html`](../src/ui/popup.html)         | On/off switch, balance, one Swash Earn offer, and links into the dashboard.                                                                                                                                                                                    |
| Dashboard       | [`src/ui/dashboard.html`](../src/ui/dashboard.html) | Onboarding, v3 upgrade, and the account pages, routed with a `HashRouter`.                                                                                                                                                                                     |
| New tab         | [`src/ui/new-tab.html`](../src/ui/new-tab.html)     | Replaces new browser tabs only while Swash is active and the full-page ads preference is on (top-level `tabs` router in [`src/core/events/tabs.ts`](../src/core/events/tabs.ts)). Opens in a fresh tab in the same place, so the search field gets the cursor. |
| Dynamic content | `src/core/scripts/{content,ajax,ads,sdk}.script.ts` | Registered at runtime with `scripting.registerContentScripts` on all `http` and `https` pages.                                                                                                                                                                 |
| In-page SDK     | `src/core/scripts/inpage/sdk.script.ts`             | Web-accessible only to `https://swashapp.io/*` and `https://*.swashapp.io/*`; embedded by the SDK content script.                                                                                                                                              |

The UI uses React 18, react-router-dom 6, and CSS modules. Shared controls are
native elements ([ADR 0054](adr/0054-native-controls-instead-of-mui.md)). Dashboard
routes come from [`src/ui/data/sidebar-links.ts`](../src/ui/data/sidebar-links.ts);
every internal address is defined in [`src/paths.ts`](../src/paths.ts) and is
used by the popup, the new-tab page, and the background.

The dashboard shell in [`src/ui/pages/dashboard.tsx`](../src/ui/pages/dashboard.tsx)
renders a top bar, the section title with its page switch, the routed page, a
250×250 ad slot, and a five-tab bar. `NavSections` in `sidebar-links.ts` maps
each address to its section, and the lit tab is derived from the current
address. Routes render only after the app stage is known; unknown addresses
redirect to Wallet (`/earnings`), or to onboarding during the onboarding
stage. The shell also reads the coordinator's `isActive` setting, which is the
member's consent in this browser
([ADR 0055](adr/0055-swash-on-means-consent.md)). While it is off, every page
except Your data shows a notice that links to Your data, where the Privacy settings
switch can turn it back on after the consent text. The toolbar popup turns it off
itself, and opens Your data with `?turn-on` to turn it on. The dashboard, the popup,
and the new-tab page read the setting through `useActive`, which follows a change made
on another page. The last onboarding step asks the same question. The shell also
counts unanswered profile questions for the Wallet reminder, the Profile count, and the Account dot. Onboarding
and the v3 upgrade land on Wallet; the sign-up flows include a skippable
"About you" step with the profile questions. The step reads the answers when
it opens and moves on when all seven are answered
([ADR 0038](adr/0038-skip-about-you-when-profile-complete.md)).

## Message dispatch

UI pages and content scripts call the background through
[`src/helper.ts`](../src/helper.ts). `helper("<obj>").<func>(...params)` sends
`{ obj, func, params }` with `runtime.sendMessage`. The background router in
[`src/core/events/messages.ts`](../src/core/events/messages.ts) validates the
message shape, classifies the sender (`extension`, `swash-content`, or
`content`), and enforces an explicit per-sender method allowlist before calling
the target helper through [`getHelpers()`](../src/core/runtime.ts).

The SDK content script (`src/core/scripts/sdk.script.ts`) registers only on
`https://swashapp.io/*` and `https://*.swashapp.io/*`, verifies `event.source`
and `event.origin` before forwarding `window.postMessage` requests, and is
restricted by the background router to the explicit SDK allowlist (no wallet
private key, backup, restore, or withdrawal methods).

## Managers, services, and stages

[`getHelpers()`](../src/core/runtime.ts) initializes the background singletons
once per service worker lifetime via a single-flight promise (retrying if an
earlier attempt rejects) and awaits `PageService.init()`:

- Managers in [`src/core/managers`](../src/core/managers): cache,
  configuration, image, message, preferences, privacy, and wallet, plus the
  [`AppCoordinator`](../src/core/app-coordinator.ts).
- Services in [`src/core/services`](../src/core/services): ads, backup, cloud,
  data, earn, page, payment, restore, and user.
- Dynamic content scripts are synced via `scripting.registerContentScripts` on
  install, update, browser startup, `isActive` changes, and configuration
  updates rather than on every service worker wake-up.
- Periodic work (configuration refresh and delayed data-queue flushing) runs
  through `browser.alarms`
  ([`src/core/events/alarms.ts`](../src/core/events/alarms.ts)) instead of
  `setInterval` or keep-alive pings.

The coordinator stores the app stage: `initial`, `onboarding`, `migrating`, or
`ready`. A fresh install sets `onboarding`. An update from a version below
3.0.0 backs up and clears local storage, restores the backup, and sets
`migrating` or `onboarding` from the migration status. Whenever the stage is
not `ready`, the coordinator opens the onboarding or upgrade page in a new tab.

`isActive` starts off, and only the consent answer turns it on. It is stored in the
browser only ([ADR 0055](adr/0055-swash-on-means-consent.md)).

## Data collection pipeline

Collection rules live in [`src/core/data/modules`](../src/core/data/modules)
(beauty, general, music, news, search, shopping, social). The page service
loads handlers that use `webRequest`, `bookmarks`, tab events, and the dynamic
content scripts. The `webRequest` listeners in
[`src/core/events/collection.ts`](../src/core/events/collection.ts) are
registered at top level and removed while Swash is off
([ADR 0046](adr/0046-detach-webrequest-while-off.md)). The data service
applies the privacy manager's masks and domain filters, then sends each
message to its configured stream endpoint either at once or through a delayed queue.
Privacy masking resolves JSONPath selectors to JSON Pointers with script
evaluation disabled ([ADR 0052](adr/0052-disable-jsonpath-script-evaluation.md)).
The delay is a user preference; updates from versions
below 3.1.5 cap it at one hour.

## Storage

- `browser.storage.local`: each manager extends
  [`BaseStorageManager`](../src/core/base/storage.manager.ts) and stores one
  explicit key from [`src/core/storage/keys.ts`](../src/core/storage/keys.ts)
  (preserving the existing key names).
- The wallet manager stores the wallet private key there as the raw string
  value; it does not override serialization.
- `browser.storage.session`: ephemeral per-session runtime state (AJAX recording
  windows, matched tab map, pending cloud OAuth tabs) via
  [`src/core/storage/session-store.ts`](../src/core/storage/session-store.ts).
- IndexedDB through `jsstore` ([`database.service.ts`](../src/core/base/database.service.ts)):
  the `messages` queue and per-module `stats`.
- Page `localStorage`: the UI theme choice.

## External integrations

Endpoints are constants in [`src/paths.ts`](../src/paths.ts) and point to
production Swash services. API definitions live in
[`src/core/data/apis`](../src/core/data/apis):

- user, payment, and earn APIs through the API gateway;
- ads through the ads gateway and the website ad view;
- collected data through the stream gateway;
- backups to Dropbox and Google Drive through OAuth tab flows.

The [`subgraph`](../subgraph) directory is a separate The Graph project with
its own `subgraph:*` scripts. It is not part of the extension build.

## Operational side effects

The following are not safe read-only verification steps:

- loading `dist/` in a browser or running `web-ext` runs the background against
  production services and real browsing;
- `capture*` loads `dist/` in Playwright's Chromium with mock dashboard data,
  no network beyond localhost and a throwaway profile, and writes images to
  `captures/` ([ADR 0039](adr/0039-mock-data-screen-captures.md));
- signing in, verifying, withdrawing, donating, backing up, or merging changes
  real account state;
- `release*` and `pack*` write archives to `releases/`;
- `subgraph:deploy*` publishes to a graph node;
- `format` and `lint:code` rewrite files, and `build:*` and `clean*` delete
  `dist/`.

## Tests and verification boundary

`pnpm test` runs Vitest over `test/` with in-memory fakes for the browser APIs,
`fake-indexeddb` for JsStore, and a network router that refuses unknown URLs
([ADR 0047](adr/0047-vitest-and-browser-fakes.md)). The suites under
[`test/core`](../test/core) cover install, update and 2.x migration, worker
restarts, message dispatch and sender trust, collection, privacy filters and
masks, the delayed queue and its failure policy, alarms, the toolbar icon, the
new tab, content scripts, URL pattern matching, and session state.
[`test/fakes`](../test/fakes) holds the fakes and their own tests.
`pnpm test:ui` copies UI test inputs to a temporary directory and runs
Playwright against a local Vite harness with a stubbed extension helper and
blocked external browser requests ([ADR 0049](adr/0049-isolated-ui-interaction-tests.md)).
The suite exercises verification, backup restore and privacy controls.
[`test/ui/global-setup.ts`](../test/ui/global-setup.ts) starts one Vite server
for all UI test files. [`test/ui/harness.ts`](../test/ui/harness.ts) starts the
browser, blocks requests outside the server for the whole browser context,
fails a test on an uncaught page error or `console.error`, and closes its pages.
It replaces `@/helper`, Recaptcha and `webextension-polyfill` with stubs in
`test/ui`; an unstubbed helper or browser call fails the test.
`test/ui/dashboard.html` loads the real dashboard router. Pages in
`test/ui/inpage` load the real content and ad scripts against synthetic HTML;
scripts under `src/core/scripts` keep the real `src/helper.ts`, and the browser
stub answers their `runtime.sendMessage` calls.
[`test/ui/main.tsx`](../test/ui/main.tsx) maps each URL hash to a fixture.
Arguments after `pnpm test:ui` pass to Vitest. Local runs need
`pnpm playwright install chromium`, or `UI_TEST_CHROMIUM` set to a Chromium
or Chrome executable.
CI installs Chromium and runs this suite in a separate job.
[`.github/workflows/test.yaml`](../.github/workflows/test.yaml) runs a
frozen-lockfile install, the tests, ESLint, Prettier on test files, and the
production build for pull requests into `main` and pushes to `main`. Every
behavior change comes with tests
([ADR 0048](adr/0048-every-change-comes-with-tests.md)); the pull request
template asks for them. The rest of the baseline is in
[`AGENTS.md`](../AGENTS.md#verification). `tsc --noEmit` exits 0 but is not in CI
yet.

`pnpm-lock.yaml` is tracked, so installs are reproducible
([ADR 0053](adr/0053-use-pnpm-through-corepack.md)). No source file reads
environment variables except `TARGET` in the Vite configuration.

Passing the baseline does not establish message-dispatch safety, content-script
behavior on real sites, manifest permission effects, storage migration,
external-service behavior, or store-release behavior.
