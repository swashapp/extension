# 0019: Frame the data steps as a hint and restyle waiting items

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0017](0017-round-10-bonus-flow-data-steps-and-lists.md), data-step styling only
- **Superseded by:** [0021](0021-stacked-toasts-compact-hints-and-wallet-ad.md), data-step layout only; [0024](0024-waiting-item-draining-pill.md), item timer only

## Context

In review round 12 the owner found that the four data steps looked like
controls rather than an explanation, and that the waiting items still had the
old accordion look.

## Decision

- **Data steps.** They sit in a dashed "How it works" frame marked "Example
  item, not your data". Example cards are flat with dashed edges; the steps
  have no fill and no lit outline. The small mask, countdown and coin motions
  stay.
- **Waiting items.** Each item is a row on the layer colour: a brand-tone
  category tile with an outline icon, the site and module, a chevron that
  opens the data (readable fields or code, ADR 0017), a countdown ring with
  the time left, and the shared remove button. The list is a `<ul>`; the
  old MUI accordion, stream icons and `TimeProgressBar` are no longer used.
- **Invite friends.** The funnels fade further.

## Consequences

- The coloured stream icons in `public/images/icons/streams` were unused and
  are deleted.
