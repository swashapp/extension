# 0047: Test the background core with Vitest and browser fakes

- **Status:** Accepted
- **Date:** 2026-12-15
- **Supersedes:** None
- **Superseded by:** [0048](0048-every-change-comes-with-tests.md) in part (test scope and CI triggers)

## Context

The repository had no automated tests and no CI. The background core is about
to be rewritten for ephemeral MV3 service workers (PR #188), and its risk
sits in browser behavior: listeners lost when the worker stops, storage that
survives it, the webRequest filter, and the message trust boundary. Review
found several data-loss and security issues that only a runnable check could
have caught early.

## Decision

- Use Vitest 2 on the existing Vite 5 setup, with its own
  [`vitest.config.ts`](../../vitest.config.ts) and tests under `test/`.
- Alias `webextension-polyfill` to in-memory fakes in
  [`test/fakes`](../../test/fakes): events, `storage.local` and
  `storage.session` with `onChanged`, alarms, tabs, `scripting`, and
  `webRequest` with the browser's URL and type filter.
- Run the real core: JsStore runs on `fake-indexeddb`, and `restartWorker()`
  drops every listener and module state while storage, alarms, tabs and
  registered scripts survive, as when the browser stops a service worker.
- Every `fetch` in tests goes to a router that throws on unknown URLs, so tests
  never reach the production endpoints in `src/paths.ts`.
- CI runs install with a frozen lockfile, tests, ESLint, Prettier on test
  files, and the production build on every pull request and on `main`.
- A change to the core lands with tests. A rewrite starts with tests that pin
  current behavior; behavior the rewrite fixes is marked `it.fails` and flips
  in the commit that fixes it, so no test goes from passing to failing.

## Consequences

- Message dispatch, storage compatibility, privacy filtering and the delayed
  queue get regression checks that run in about a second.
- Fakes can drift from real browsers. Wake-up behavior, permission prompts,
  content scripts on real sites and store releases still need manual checks.
- `tsc` is not in CI until its two existing errors are fixed.
