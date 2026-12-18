# 0006: Use neutral greys and a neutral control outline in dark theme

- **Status:** Superseded
- **Date:** 2026-11-30
- **Supersedes:** [0005](0005-neutral-dark-theme.md)
- **Superseded by:** [0007](0007-brand-colour-fields.md)

## Context

[ADR 0005](0005-neutral-dark-theme.md) made the dark theme's greys neutral but
kept the website's control outline, #8b998f, which leans green. The owner
asked for the control outline to be neutral too.

## Decision

- Dark theme greys: canvas #1f1f1f, surface #2a2a2a, secondary surface
  #343434, separator #4a4a4a, and secondary text #c7c7c7.
- Dark theme control outline (fields, switches, tab groups, secondary
  buttons): #8f8f8f.
- Money and done cards keep the deeper mint, #275a45.
- The light theme keeps the website's values, including its control outline.
- All other rules from [ADR 0003](0003-website-design-system.md) stay.

## Consequences

- The dark theme has no tint outside the mint, lilac, and yellow roles.
- The control outline reaches at least 3:1 on every dark surface: 5.1:1 on
  the page, 4.4:1 on cards, and 3.9:1 on secondary surfaces.
