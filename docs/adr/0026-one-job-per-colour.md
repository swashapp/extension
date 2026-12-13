# 0026: Give each colour one job

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [0003](0003-website-design-system.md), lilac selection
  only; [0009](0009-glass-dock-both-themes.md), colour roles only;
  [0010](0010-dashboard-patterns-round-6.md), lead-card tones only;
  [0011](0011-onboarding-and-new-tab.md), onboarding panel tone only;
  [0013](0013-round-8-controls-and-motion.md), lilac switches and the yellow
  running step only; [0016](0016-round-9-fields-icons-and-pickers.md), lilac
  selection rings and hover only
- **Superseded by:** [0043](0043-one-offer-in-wallet-popup-and-earn-more.md),
  orange for the Swash Earn banner only

## Context

A review found that onboarding changed panel colour at each step and that
pages used too many colours. The owner named lilac and its use for selection
as the main problem. Pale cool palettes were rejected as "nude and cold". The
owner chose main's colours with one job each, after comparing renders of
every page in both themes.

## Decision

- **Selected is graphite:** tabs, the bottom bar, switches, checkboxes,
  picked options and focus rings use jet black in light and off-white
  (#f0f0f0, the dark main-button colour) in dark. Coloured cards keep the
  light values in both themes.
- **Swash is soft-green** (mint, unchanged): the balance, a page's main card,
  "Swash is on", the onboarding panel at every step, and illustrations.
- **Needs you is soft-yellow** (#f0f2a2), only for what the person must act
  on. Because it is nearly as light as the page, attention cards, notices,
  chips and dots carry a #8a8c1c edge (3.1:1 on the fill, 3.6:1 on white).
  A running withdrawal step is neutral, not yellow.
- **Objects are purple and pink** (#d4aeed, #ffc5c5): feature cards,
  picture frames, icon tiles and chart parts. Never a state.
- **Status stays as before:** success and danger pairs. Errors gain a red
  (#ff6258) edge so they never read as a pink object.
- Lime, orange and main's yellow (#fbe159) are no longer card colours.
- The extension keeps its own neutral dark theme and off-white main buttons
  ([ADR 0014](0014-off-white-dark-buttons.md)) instead of the website's
  green-tinted dark greys and mint button. The new-tab scene keeps its own
  sky colours as an illustration.
- Palette hex values live once in `src/ui/styles/main.css`;
  `yarn lint:palette` fails when one is written elsewhere.

## Consequences

- Each colour reads the same on every page, and lilac no longer competes
  with mint for attention.
- Soft-yellow alone is too faint to signal; any new attention element must
  use `--color-warning-line` as well.
- Selected tabs look like the black main buttons; the pill shape and place
  tell them apart.
- The extension no longer follows the website's lilac and yellow roles.
