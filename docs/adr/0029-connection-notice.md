# 0029: Keep the UID and explain a service outage

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** None
- **Superseded by:** [0031](0031-connection-errors-from-any-page.md), notice
  raised by the account call only; [0032](0032-connection-notice-attention.md),
  colour

## Context

In the owner's live check the Swash service answered 503. The dashboard
waited for the account call before showing any page, so every page stayed
blank, the UID was missing and the only explanation was a generic toast. A
ban with a message the dashboard does not recognise failed the same way.

## Decision

- The dashboard sets its stage even when the account call fails, so pages
  always load.
- Any failed account call fills the UID from the saved account details or the
  local wallet address, as a recognised ban already did.
- A server error, timeout or failed fetch shows one neutral notice under the
  page title: "You're offline" when the browser is offline, otherwise "Swash
  can't reach its servers". It has Try again, retries when the browser comes
  back online, and reloads the open page once the service answers.
- While the notice shows, matching error toasts are left out.
- The notice uses the plain card surface, not attention yellow or error red,
  because the user has nothing to fix (ADR 0026).

## Consequences

- A user can always copy the UID for support, even during an outage.
- Errors are classified by message text from `api.service.ts`; a new message
  there needs adding to `connection-notice.tsx`.
- Pages still show their own empty or "unavailable" states under the notice.
