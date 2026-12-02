# 0034: Wait for five failures, remember bans and share the notice place

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [0031](0031-connection-errors-from-any-page.md), notice on
  the first connection error; [0033](0033-ban-from-any-call.md), ban kept
  only in page state
- **Superseded by:** None

## Context

The owner found the connection notice too eager: one failed call should not
claim an outage. Their ban test showed the banned notice vanish on refresh,
because the calls a banned account makes after a refresh can all succeed or
come from cache. The connection notice also sat below the page title while
the banned notice sat above it.

## Decision

- `helper()` records every request. The connection notice shows after five
  failed requests in a row with no answer in between (owner); any answer,
  even an error from the service, resets the count. Earlier failures show
  as toasts with a repeat badge. Going offline still shows it at once.
- When a call is refused for a ban, the background stores the ban and that
  call's path. The dashboard reads it on every load, so the notice stays
  until the same call succeeds again, which clears it (owner).
- Both app-wide notices sit in one place, above the page title.

## Consequences

- Short server hiccups show as a toast, not an outage notice.
- A ban stays visible across refreshes and lifts by itself.
- The streak is per page load; a dashboard page with fewer than five
  requests may show only toasts during an outage.
