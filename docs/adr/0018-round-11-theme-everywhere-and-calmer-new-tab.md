# 0018: Put the theme button everywhere and calm the new tab

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0016](0016-round-9-fields-icons-and-pickers.md), theme icons only; [0011](0011-onboarding-and-new-tab.md), new-tab header buttons only
- **Superseded by:** None

## Context

In review round 11 the owner asked for the theme button in the popup and the
new tab, a better moon, a lighter dark scene, fewer new-tab buttons, a grid or
list for charities and more space under the dashboard header.

## Decision

- **Theme.** The popup and the new tab get the theme button. Its icons are the
  website header's Material DarkMode and LightMode outlined shapes. A theme
  change in one open page reaches the others at once through the `storage`
  event.
- **New tab.** The full-screen and Hide buttons are removed. The scene dims
  the sky by 20% and the hills by 30% in the dark theme, so the time of day
  still reads. Remote shortcut icons are kept in local storage for a week.
- **Charities.** A grid or list switch beside the search; the choice is kept in
  the page's local storage.
- **Dashboard header.** From 40rem, 16px more under the top bar and 12px more
  under the page title; phones keep the tighter spacing.

## Consequences

- Cached icons can be up to a week old after a site changes its icon.
- Removing Hide also removes the only way to clear the new tab in one click;
  Customize still hides each part.
