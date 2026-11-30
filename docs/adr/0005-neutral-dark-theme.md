# 0005: Use neutral greys in the dashboard dark theme

- **Status:** Superseded
- **Date:** 2026-11-30
- **Supersedes:** [0004](0004-lighter-dark-theme.md)
- **Superseded by:** [0006](0006-neutral-dark-controls.md)

## Context

[ADR 0004](0004-lighter-dark-theme.md) chose option A's lighter charcoal with
option B's mint. Option A's greys leaned slightly green, taken from the
website's greys, and with the brighter mint the owner found the dark theme
"so tinted".

## Decision

- Keep option A's lightness with neutral greys: canvas #1f1f1f, surface
  #2a2a2a, secondary surface #343434, separator #4a4a4a, and secondary text
  #c7c7c7.
- Keep option B's mint, #275a45, for money and done cards.
- All other rules from [ADR 0003](0003-website-design-system.md) stay.

## Consequences

- The dark theme has no green tint outside the mint, lilac, and yellow roles.
- The control boundary keeps the website's value (#8b998f), which still
  reaches 3:1 on the new greys.
