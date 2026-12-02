# 0031: Raise the connection notice from any page and stop toast floods

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [0029](0029-connection-notice.md), notice raised by the
  account call only
- **Superseded by:** [0034](0034-outage-streak-and-stored-ban.md), first
  error raises the notice

## Context

On a flaky network the owner saw a flood of "Something unexpected happened"
toasts. The API service's exception handler turned fetch's network
`TypeError` into that generic message, so the dashboard could not tell it was
a connection problem. The connection notice listened only to the account
call, which can be answered from cache while every other call fails, and
each failing call queued its own toast.

## Decision

- The API service reports a network failure as "Could not connect. Check
  your internet connection".
- Any request that fails with a connection error, on any main page, raises
  the shell's notice instead of a toast. The notice has a third kind,
  "Swash can't connect" (network), next to offline and server errors.
- Onboarding, a ban, the popup and the new tab have no notice and keep
  their toasts.
- Going offline shows the offline notice at once, from the browser's
  `offline` event, because many answers come from the background's cache
  and no request may fail. Coming back online retries.
- A repeated toast does not add a card: the first one shows a "×N" badge
  with the count (owner).

## Consequences

- One explanation per outage, wherever it starts.
- The notice lives in a small module-level listener set; only the dashboard
  shell subscribes.
- Repeated identical messages anywhere in the extension show as one toast
  with a count.
