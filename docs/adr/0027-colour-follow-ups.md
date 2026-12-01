# 0027: Mark attention, edge dark cards and derive the night sky

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [0011](0011-onboarding-and-new-tab.md), new-tab night and
  dusk colours only
- **Superseded by:** None

## Context

After [ADR 0026](0026-one-job-per-colour.md) the owner chose six follow-ups.
Soft-yellow is nearly as light as the page, dark cards were only 1.17:1
against the dark page, and the new-tab scene used fourteen purples outside
the palette.

## Decision

- **Attention mark.** Every "needs you" notice and card shows a black "!"
  mark beside its text, so colour is never the only signal. A withdrawal
  that is still processing shows a neutral chip, not soft-yellow.
- **Dark card edge.** Plain cards and popup tiles carry a 1 px light edge in
  dark theme (`--color-card-edge`, 1.6:1 against the page). Coloured cards
  and light theme have none.
- **Night sky from the palette.** The new-tab night, pre-dawn, dusk and
  evening skies are main's deeper purple (#cc88f9) scaled toward black; dawn
  and the dusk hills use its lilac; the dawn and dusk horizons blend pink,
  orange and yellow. Day keys are unchanged.
- **Glass and status values named once.** Glass tints of the bottom bar, the
  new tab and its panel, and the strong status colours live in `main.css`
  with their old values.
- **Accessibility.** The Facebook share button uses Facebook's current blue
  (#0866ff, 4.8:1 with white), withdrawal step labels stay at 14 px in narrow
  cards, and the "Ask Swash not to share my data" link has a 44 px target.

## Consequences

- The night scene is a little warmer and the dusk a little lighter than before.
- New attention elements must add the mark as well as the edge.
- Glass values still need a contrast check when changed; naming them does
  not make them safe to tune.
