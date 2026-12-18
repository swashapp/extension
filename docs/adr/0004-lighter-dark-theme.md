# 0004: Use a lighter dark theme in the dashboard

- **Status:** Superseded
- **Date:** 2026-11-30
- **Supersedes:** None
- **Superseded by:** [0005](0005-neutral-dark-theme.md)

## Context

[ADR 0003](0003-website-design-system.md) adopted the website's colour roles,
including its dark canvas (#141414) and surface (#232323). After reviewing the
built dashboard, the owner found the dark theme "so dark and heavy" with no
colour to soften it, and chose from three rendered options on 2026-11-30.

## Decision

- The dashboard's dark theme uses a lighter charcoal: canvas #1f2120, surface
  #2a2c2b, secondary surface #343736, separator #4a4f4c, and secondary text
  #c4ccc7 (option A).
- Money and done cards use a deeper mint, #275a45 (option B's balance colour),
  with the existing light mint ink.
- All other ADR 0003 rules stay: contrast, type, spacing, targets, focus, and
  motion. The page background is the new `--color-canvas` token.

## Consequences

- The dashboard's dark theme no longer matches the website's dark values; the
  light theme still does.
- Older components that use `.bg-white` or `.bg-lightest-grey` in dark theme,
  including the popup and the new-tab page, take the new charcoal too.
- Text and control contrast stay at or above 4.5:1 and 3:1.
