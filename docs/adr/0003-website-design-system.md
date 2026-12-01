# 0003: Follow the website design system in the dashboard

- **Status:** Accepted
- **Date:** 2026-11-30
- **Supersedes:** None
- **Superseded by:** [0014](0014-off-white-dark-buttons.md), dark primary
  action colour only; [0026](0026-one-job-per-colour.md), lilac selection only

## Context

The owner asked that the dashboard redesign follow the Swash website design
system (`docs/DESIGN.md` in the website repository) as well as the approved
dashboard design in [ADR 0002](0002-five-tab-dashboard.md). The approved design
uses a lilac fill alone for the current tab and page, which is 1.6:1 against
its surface, while the website requires 3:1 for selected controls. The first
shell also reused a 20 px tall theme switch, while the website requires 44 px
targets.

## Decision

- Use the website design system for colour roles, contrast, type roles,
  spacing scale, gutters, radii, control targets, focus rings, and motion in
  every dashboard change. Keep the owner-approved canvas and lilac where the
  approved design uses them.
- Show a selected tab or page with the lilac fill plus a 2 px inset outline that
  reaches 3:1 against the surface and the fill in both themes.
- Use the website's theme control: one 44 px round button that shows a moon in
  light theme and a sun in dark theme, with `aria-pressed`.
- Keep text at 14 px or larger, controls at least 44 px tall, and gutters at
  16, 24, and 32 px below 40rem, below 64rem, and from 64rem.

## Consequences

- Each page change in the redesign is checked against both the approved design
  and the website rules.
- The dashboard differs from the approved mockup in small ways: outlined
  selection, an icon theme button, and slightly larger tab labels.
- Shared components that do not meet the rules are fixed in their own files
  when the redesign reaches them, not in the pages that use them.
