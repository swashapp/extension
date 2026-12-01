# 0025: Join the bonus chart with split ribbons

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0017](0017-round-10-bonus-flow-data-steps-and-lists.md), bonus chart funnels only
- **Superseded by:** None

## Context

The owner found the straight funnels in the Invite friends bonus chart out of
place in the rounded design. Of three mockups (curved band, thin paths, split
ribbons) they chose split ribbons, on the condition that the ribbons meet the
rounded slices without visible defects at the corners. The chart already
highlights the path to your reward on hover, and your friend's path when their
slice is hovered.

## Decision

Each slice that the next column splits sends one curved ribbon to every slice
it feeds. The source edge is divided by the money share (75/25, then your
share and your friend's), and each ribbon is coloured from its source slice to
its target slice. Ribbons attach only to the straight part of a slice edge,
inset by the slice's corner radius, so they never cross a rounded corner. They
are drawn in one SVG behind the slices from measured slice positions, kept up
to date with a `ResizeObserver`, so they follow the narrow layout (rows,
ribbons running down) and the slice size transition. On hover, ribbons off the
highlighted path fade.

## Consequences

- The ribbons depend on measured layout, so the chart now runs a small
  observer while it is on screen.
- The thin ribbon from Swash's slice to the referral reward is honest to the
  25% share, but only a few pixels wide.
- Hover uses CSS `:has()`; browsers without it still show the full chart.
