# 0017: Use a zoom-in bonus flow, one-item data steps and chip lists

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0016](0016-round-9-fields-icons-and-pickers.md), Invite friends bonus card only
- **Superseded by:** [0019](0019-your-data-hint-frame-and-waiting-items.md), data-step styling only; [0025](0025-bonus-chart-split-ribbons.md), bonus chart funnels only

## Context

In review round 10 the owner found the bonus card uninteresting and wanted it
at the top of Invite friends, asked for a livelier Your data diagram, and
better add fields on Ads and Your data, and formatted collected data. They
chose each design from mockups. Banned accounts also had no message at all.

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
- **Collected data.** A waiting item opens on readable fields (what was
  collected, the profile values sent with it, the time and privacy level);
  a Code tab shows the exact item as styled JSON with a copy button. The
  chosen tab is remembered in the page's local storage.
  `react-json-view-lite` is no longer used and is removed.
- **Banned accounts.** When the user service refuses an account or device as
  banned, a red banner leads every dashboard page with the UID and wallet
  address and a support link.

## Consequences

- The bonus card still uses the website's example amounts, not the user's.
- The data-step animation runs while the page is open; reduced motion stops it.
- The banner relies on the service's error wording; a wording change there
  would hide it.
