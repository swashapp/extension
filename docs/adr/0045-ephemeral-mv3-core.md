# 0045: Redesign background core for ephemeral MV3 service workers

- **Status:** Accepted
- **Date:** 2026-12-14
- **Supersedes:** None
- **Superseded by:** None

## Context

`src/core/` was ported from Manifest V2 assuming a persistent background page:
it keeps the worker alive via a 3-second `setInterval` heartbeat in
`caffeine.script.ts`, registers `tabs`, `bookmarks`, and `webRequest` listeners
asynchronously inside `bootstrap()`, polls `isReady` for 1.5 s on incoming
messages, stores runtime tab state only in RAM, and runs background
`setInterval` jobs. Whenever Chrome throttles/freezes tabs or shows restricted
pages, the MV3 service worker sleeps after 30 s and drops events such as
optional new-tab redirects, toolbar icon updates, and browsing collection.

## Decision

Rewrite `src/core/` in four backward-compatible phases on `refactor/mv3-core`
so the service worker can terminate at any time and wake cleanly for any event:

1. **Lazy single-flight runtime and explicit storage keys.** Replace `hasRun` /
   `isReady` polling with single-flight cached promises (`src/core/runtime.ts`),
   use explicit storage keys (`src/core/storage/keys.ts`) matching existing
   `storage.local` key names, make `WalletManager` default key generation lazy,
   and sync `scripting.registerContentScripts` only on install, active-state
   toggle, or configuration updates rather than every wake-up.
2. **Top-level synchronous event routers and `storage.session`.** Register
   `tabs`, `bookmarks`, and `webRequest` listeners synchronously at top level
   in `src/core/main.ts` / `src/core/events/`, keep Swash New Tab optional via
   a fast-path `storage.local` check, and store volatile per-session state
   (AJAX recording windows, pending cloud OAuth tabs) in `storage.session`.
3. **Alarms instead of `setInterval` and `caffeine.script.ts`.** Add the
   `"alarms"` permission (no store permission warning), migrate delayed-queue
   flushing and configuration refresh to `alarms.onAlarm`, and remove
   `caffeine.script.ts`.
4. **Explicit typed message router with sender allowlists.** Keep the
   `{ obj, func, params }` wire format for UI and SDK compatibility while
   replacing reflective `helpers[obj][func]` dispatch with per-sender
   allowlists (extension pages, content scripts, and `swashapp.io` SDK).

## Consequences

- Existing user storage (`storage.local` keys and IndexedDB schemas), UI pages,
  content scripts, and store update permissions stay backward compatible.
- Optional new-tab redirects, toolbar icon updates, and collection work on the
  first event even after the service worker sleeps.
- `storage.session` requires Chrome 102+ / Firefox 115+, and background
  delayed-queue flushing follows `chrome.alarms` cadence (30 s–1 min) when the
  dashboard is closed.
- The owner granted an explicit exception on `refactor/mv3-core` for the agent
  to commit and push each of the four phases.
