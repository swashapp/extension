# 0017: Use a zoom-in bonus flow, one-item data steps and chip lists

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0016](0016-round-9-fields-icons-and-pickers.md), Invite friends bonus card only
- **Superseded by:** None

## Context

In review round 10 the owner found the bonus card uninteresting and wanted it
at the top of Invite friends, asked for a livelier Your data diagram, and
better add fields on Ads and Your data. They chose each design from three or
two mockups. Banned accounts also had no message at all.

## Decision

- **Bonus card.** A full-width card first on Invite friends. Three columns
  (friend's earnings, Swash's share, the reward) joined by funnels, each
  zooming into the slice the next column splits. The last column follows the
  default link's split, or the split being edited. Narrow cards turn the
  columns into rows with downward funnels.
- **Your data steps.** Each of the four steps shows the same example item:
  as collected, with a hidden word blacked out, waiting with a countdown and
  bin, and as a coin. The cards light in turn on an eight-second loop.
- **Add fields.** The field has a leading icon and an Add pill inside it that
  takes the main-button colours once the value can be added. The hint line
  says why a value cannot be added. Items are removable chips with a count.
  Sites show without `https://`; no favicons are fetched, so excluded sites
  never reach an icon service.
- **Banned accounts.** When the user service refuses an account or device as
  banned, a red banner leads every dashboard page with the UID and wallet
  address and a support link.

## Consequences

- The bonus card still uses the website's example amounts, not the user's.
- The data-step animation runs while the page is open; reduced motion stops it.
- The banner relies on the service's error wording; a wording change there
  would hide it.
