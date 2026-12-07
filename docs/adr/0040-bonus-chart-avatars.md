# 0040: Show the people in the bonus chart

- **Status:** Accepted
- **Date:** 2026-12-06
- **Supersedes:** None
- **Superseded by:** None

## Context

The website's referral chart now shows a small drawn person beside the
slices that belong to the referrer and the friend. The owner asked for the
same avatars in the extension's "How the bonus is shared" chart
([ADR 0025](0025-bonus-chart-split-ribbons.md)), drawn from the shared art
([ADR 0030](0030-one-art-level.md)).

## Decision

- The avatar is the website's: a 40×40 drawing shown at 26 px, a paper
  circle with a person symbol, hidden from assistive technology.
- "You", the person who shares the link, is the long-haired `human-long`
  symbol; "Your friend" and "They keep" (the friend's earnings) are `human`.
- It sits before the slice label and hides when the slice's content box is
  narrower than 4.5rem, so labels keep their room.
- It uses the art colour tokens, which stay the same in both themes.

## Consequences

- The chart says whose money each slice is without reading the labels.
- The `human-long` symbol joins the ported art and must follow the website's
  copy when it changes.
