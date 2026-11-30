# 0014: Use off-white main buttons in the dark theme

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0003](0003-website-design-system.md), dark primary
  action colour only
- **Superseded by:** None

## Context

ADR 0003 follows the website design system, which sets the dark-theme
primary action to mint (#b5e8d0) with black text. In the dashboard, mint is
also the balance and lead-card field, so mint buttons made dark pages read
as mint everywhere. The owner asked why and chose off-white.

## Decision

In the dark theme, main buttons are off-white (#f0f0f0) with black text,
and #d6d6d6 on hover. This mirrors the light theme's black buttons. The
light theme, secondary buttons and the rest of ADR 0003 are unchanged.

## Consequences

- Mint stays a brand field colour, not an action colour, in the dashboard.
- The dashboard's dark buttons now differ from the website's; the website
  keeps its own rule.
- Black text measures 16.2:1 on #f0f0f0 and 12.7:1 on hover. The button
  measures 13.1:1 against the dark card surface.
