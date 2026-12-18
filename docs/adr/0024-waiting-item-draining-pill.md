# 0024: Show a waiting item's time as a draining pill

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0019](0019-your-data-hint-frame-and-waiting-items.md), item timer only
- **Superseded by:** None

## Context

The owner found the small countdown ring on waiting items dull. Of four
mockups they chose a draining pill, but without the words "Sends in" on every
row, which would repeat down a long list.

## Decision

Each item shows a fixed-width pill with only the minutes and seconds. A lilac
fill drains from right to left as the time runs out and turns soft red in the
last 30 seconds. "Sends in" stays as screen-reader text and a tooltip. The
fill moves by `transform: scaleX` with a one-second linear transition, so it
stays on the compositor.

## Consequences

- The ring styles are gone from the waiting items.
