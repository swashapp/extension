# 0023: Load pages on demand, share data and bundle the font

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** None
- **Superseded by:** None

## Context

A harness review found growing CPU and memory on Your data, idle repaints on
Wallet, repeated background requests, unlimited toasts, an 815 KB dashboard
download and a font fetched from Google. The owner chose to fix all 13 items.

## Decision

- **Pages on demand.** Dashboard pages and onboarding are `React.lazy` routes
  behind `Suspense`; once the first page shows, the rest preload in idle time.
  The UI imports the empty account from `core/data/initial-account.ts`, which
  keeps cron-parser out of the UI bundle.
- **Shared data.** A `BalanceProvider` in the dashboard makes one balance
  request for every place that shows it; stage and account details load once,
  not on each page change.
- **Your data.** Expired items leave the list and stop their timers; new items
  are polled every 2 s, paused while the tab is hidden.
- **Motion.** Long-running animations use transform and opacity only (the
  pending step pulse); the countdown rings have no restarted transition; one
  star in three twinkles.
- **Toasts.** At most three at a time.
- **Font.** Space Grotesk ships in `public/fonts` with its SIL OFL 1.1 licence
  and is preloaded; Google Fonts is no longer used.
- **Glass dock.** Kept as is: with and without the blur, scrolling measured the
  same (8.3 ms frames) on the test machine.

## Consequences

- A page opened for the first time before the idle preload finishes shows a
  blank main area for the moment its file loads.
- The font adds about 53 KB to the extension package.
- The blur's cost on low-end machines is still unmeasured.
