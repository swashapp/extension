# 0046: Detach webRequest listeners while Swash is off

- **Status:** Accepted
- **Date:** 2026-12-15
- **Supersedes:** None
- **Superseded by:** None

## Context

[ADR 0045](0045-ephemeral-mv3-core.md) registers the `webRequest` listeners at
the top level of the service worker so collection works on the first event
after a wake. The browser then starts the worker for every request in every
tab, even when Swash is off and the handlers return at once. Before ADR 0045,
turning Swash off removed those listeners.

## Decision

Keep the top-level registration. When the worker starts and reads
`isActive === false`, remove the `onBeforeRequest`, `onHeadersReceived`, and
`onCompleted` listeners. Add or remove them on every `storage.local` change to
the coordinator record, so every path that changes `isActive` is covered.
`tabs` and `bookmarks` listeners stay registered: OAuth and the toolbar icon
need `tabs` while Swash is off, and bookmark events are rare.

## Consequences

- With Swash off, page loads no longer start the worker.
- While Swash is off, the first wake after a restart can still see a few
  requests before the removal; they are ignored, and nothing is collected while
  off anyway.
- The browser behavior relied on (removing a listener stops wake-ups for that
  event) must be confirmed in Chrome and Firefox before release.
