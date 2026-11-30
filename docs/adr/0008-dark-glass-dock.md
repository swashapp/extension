# 0008: Use deeper charcoal and a glass dock in dark theme

- **Status:** Superseded
- **Date:** 2026-11-30
- **Supersedes:** [0007](0007-brand-colour-fields.md)
- **Superseded by:** [0009](0009-glass-dock-both-themes.md)

## Context

After [ADR 0007](0007-brand-colour-fields.md), the owner found the dark theme
"still boring" because the dock blended into the cards. They compared tinted
pages (plum, midnight blue) and coloured docks (mint, lilac, off-white, one
colour per section) and rejected them. They kept neutral charcoal and chose a
lighter glass dock with a lilac edge.

## Decision

- Brand colours from ADR 0007 stay, the same in both themes:
  - Selection uses lilac #d4aeed with ink #22102e and a #7a46a6 outline.
  - Money and done use mint #b5e8d0 with ink #142b1c.
  - Attention uses yellow #fbe159 with ink #141414.
  - Feature cards may use mint, yellow, lilac, or soft yellow (#f0f2a2).
  - Coloured cards keep the light theme's ink, controls, and primary action.
- Dark theme greys, still neutral: canvas #1a1a1a, surface #272727,
  secondary surface #323232, separator #474747, secondary text #c7c7c7, and
  control outline #8f8f8f.
- Dark theme dock: grey glass (#4a4a4a at 86% opacity with an 18 px
  background blur), a faint highlight on its top edge, a deeper shadow, and a
  thin lilac edge. Its labels are #e6e6e6, and the open tab keeps the lilac
  selection. When the system asks for reduced transparency, the dock is solid
  #3d3d3d.
- The light theme is unchanged.
- ADR 0007's exception to [ADR 0003](0003-website-design-system.md) for
  saturated fields stays. All other ADR 0003 rules stay.

## Consequences

- The dock separates from the cards without adding a tint to the page.
- The page and cards are a little deeper, so the bright brand cards stand out
  more.
- Background blur costs some drawing work while the page scrolls. Browsers
  without it show the semi-transparent grey, which still reads as a dock.
