# 0007: Use main's brand colours as card fields in both themes

- **Status:** Superseded
- **Date:** 2026-11-30
- **Supersedes:** [0006](0006-neutral-dark-controls.md)
- **Superseded by:** [0008](0008-dark-glass-dock.md)

## Context

The owner found the redesigned dashboard's colours unattractive next to
`main`, which uses full mint, yellow, and lilac fields that stay bright in the
dark theme. The website design system ([ADR 0003](0003-website-design-system.md))
keeps saturated fields to a page's hero. The owner compared two mockups on the
real pages, brand fields and colour accents, and chose brand fields.

## Decision

- Selection (tabs, tab bar, choices): main's lilac #d4aeed with ink #22102e
  and a #7a46a6 outline, in both themes.
- Money and done cards: main's mint #b5e8d0 with ink #142b1c, in both themes.
- Attention notices and chips: main's yellow #fbe159 with ink #141414, in both
  themes.
- Feature cards may use a brand tone: mint, yellow (#fbe159), lilac
  (#d4aeed), or soft yellow (#f0f2a2). Earn more gives each way to earn its
  own tone, and the ongoing donation card is lilac.
- Coloured cards keep the light theme's ink, controls, and primary action in
  both themes, so text and buttons on them stay dark.
- Dark theme greys and the neutral control outline from
  [ADR 0006](0006-neutral-dark-controls.md) stay: canvas #1f1f1f, surface
  #2a2a2a, secondary surface #343434, separator #4a4a4a, secondary text
  #c7c7c7, control outline #8f8f8f.
- This is an owner-approved exception to ADR 0003's rule on saturated fields.
  All other ADR 0003 rules stay.

## Consequences

- The dashboard looks closer to `main` and to the Swash brand in both themes.
- In the dark theme, bright cards stand out strongly against charcoal; text on
  them must use the card's own dark ink.
- More saturated fields make it harder to show what matters most, so new
  coloured cards need a reason, not decoration alone.
