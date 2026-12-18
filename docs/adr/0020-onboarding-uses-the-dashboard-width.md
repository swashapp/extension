# 0020: Give onboarding the dashboard's width

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0011](0011-onboarding-and-new-tab.md), onboarding width only
- **Superseded by:** None

## Context

The dashboard is capped at 84rem plus gutters and centred, while onboarding
filled the screen. On wide screens its brand panel sat at the far left and the
form far to the right. The owner asked for the same width as the rest of the
app.

## Decision

The onboarding split screen is capped at the dashboard's width (84rem plus
2rem gutters) and centred. Below that width nothing changes; phones keep the
stacked layout.

## Consequences

- On screens wider than about 1,580 px the page canvas shows on both sides of
  onboarding, as it does around the dashboard.
