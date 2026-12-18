# 0033: Show a ban from any call and purge the cached account

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** None
- **Superseded by:** [0034](0034-outage-streak-and-stored-ban.md), ban kept
  in page state only

## Context

The owner banned a test account on the server. The background caches the
account details for an hour, so the dashboard's account check could keep
succeeding: no banned notice, while every other call was refused with the
ban message as a toast.

## Decision

- When any Swash service call is refused for a ban, the background clears
  the cached account details, so the next account check asks the service
  (owner).
- Any dashboard page's refused call shows the banned notice at once, as the
  account call did, and the matching toasts are left out. Onboarding, the
  popup and the new tab keep their toasts.
- The ban check lives in `utils/ban.util.ts`, shared by the background and
  the dashboard.

## Consequences

- A ban shows on the first refused call, not up to an hour later.
- Lifting a ban needs no purge: a refused account call is never cached.
- A new ban message from the service needs adding to `ban.util.ts`.
