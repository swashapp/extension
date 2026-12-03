# 0037: Match the dock to the Swash mobile app

- **Status:** Accepted
- **Date:** 2026-12-03
- **Supersedes:** [0009](0009-glass-dock-both-themes.md), dock values only
- **Superseded by:** None

## Context

The light dock from [ADR 0009](0009-glass-dock-both-themes.md) was white at
about 55% with a white edge. On the light grey page it was hard to tell apart
from the page. The Swash mobile app has since taken the extension's dock and
tuned it: a thinner tint, so the blurred page shows through, inside a visible
edge, with a solid fill on phones that cannot blur. The owner asked for the
extension dock to match the app in both themes.

## Decision

- The dock uses the mobile app's glass values (its `BottomBar.kt`,
  `DockGlass.kt` and `Color.kt`):
  - Light: white at 15% at the top to 35% at 70% height, the backdrop
    blurred 20 px, saturated 180% and brightened 4%, a 16% ink edge, a
    white top line and a 60% white bottom line. Hover uses the layer grey.
  - Dark: #3a3a3a at 28% to #1a1a1a at 20% at 70% height, saturated 200%,
    a 32% white edge, a 25% white top line and an 8% white bottom line.
- One difference from the app: the dark backdrop is dimmed to 55%, not 70%.
  At 70%, labels fell to 3.3:1 over a bright card; at 55% the worst case
  measured is 4.83:1.
- With reduced transparency, the dock uses the app's solid fill: white to
  #e6e6e6 in light, #3a3a3a to #262626 in dark. The app's light end,
  #e6e8e7, leans green; the extension uses the neutral grey.
- Labels, the selected tab, shadows and layout do not change.

## Consequences

- The light dock stands out on the light page, and both apps look alike.
- More of the page shows through the dock, so label contrast depends on the
  backdrop dimming; check it again when the dock or bright cards change.
- The mobile app is asked to take the same two changes: 55% dark dimming
  and the neutral #e6e6e6.
