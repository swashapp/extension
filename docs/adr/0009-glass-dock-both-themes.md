# 0009: Use a glass dock in both themes

- **Status:** Accepted
- **Date:** 2026-11-30
- **Supersedes:** [0008](0008-dark-glass-dock.md)
- **Superseded by:** [0026](0026-one-job-per-colour.md), colour roles only;
  [0037](0037-dock-like-the-app.md), dock values only

## Context

[ADR 0008](0008-dark-glass-dock.md) gave the dark theme a mostly solid grey
dock with a lilac edge. The owner asked for a truly glassy dock in both
themes. A clear dock lets bright cards show through, so its labels need
protection to stay readable.

## Decision

- Brand colours stay, the same in both themes:
  - Selection uses lilac #d4aeed with ink #22102e and a #7a46a6 outline.
  - Money and done use mint #b5e8d0 with ink #142b1c.
  - Attention uses yellow #fbe159 with ink #141414.
  - Feature cards may use mint, yellow, lilac, or soft yellow (#f0f2a2).
  - Coloured cards keep the light theme's ink, controls, and primary action.
- Dark theme greys stay neutral: canvas #1a1a1a, surface #272727, secondary
  surface #323232, separator #474747, secondary text #c7c7c7, and control
  outline #8f8f8f. The light theme greys are unchanged.
- The dock is glass in both themes, with a 24 px background blur, extra
  saturation, a highlight on its top edge, and a soft shadow:
  - Light: white at 55% opacity, the backdrop brightened by 8%, a faint lilac
    edge, and #2b302d labels.
  - Dark: #262626 at 48% opacity, the backdrop dimmed to 60%, a lilac edge,
    and #f0f0f0 labels.
  - The open tab keeps the solid lilac selection.
  - With reduced transparency, the dock is solid: the card surface in light,
    #3d3d3d in dark.
- Dock labels must reach 4.5:1 against the real pixels behind them, measured
  over bright cards, not only against the page.
- ADR 0007's exception to [ADR 0003](0003-website-design-system.md) for
  saturated fields stays. All other ADR 0003 rules stay.

## Consequences

- The dock reads as one floating glass element in both themes and picks up
  the colour of what scrolls under it.
- Label contrast now depends on the backdrop filter. Browsers without
  `backdrop-filter` show the plain tint, which is less readable over bright
  cards; current Chrome, Edge, Firefox, and Safari support it.
- Blur costs some drawing work while the page scrolls.
