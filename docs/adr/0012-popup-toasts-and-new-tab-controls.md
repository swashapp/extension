# 0012: Restyle the popup, toasts and new-tab controls

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** None
- **Superseded by:** [0013](0013-round-8-controls-and-motion.md), popup; [0021](0021-stacked-toasts-compact-hints-and-wallet-ad.md), toast layout only
  layout only

## Context

In review round 7 the owner still disliked the new-tab Customize dialog, found
the shortcut icons unattractive, and asked for the extension popup and the
toast notifications to be redesigned. They compared mockups for each.

## Decision

- **Customize: a side panel.** A glass panel opens on the right of the new
  tab, and the page stays visible so every change shows at once. One page,
  no tabs: background (Swash scene, photo, or a colour), search engine,
  clock, and which parts of the page to show.
- **Shortcut icons: app icons.** Each shortcut is a large white rounded
  square, with the site icon filling it where the icon allows, and its name
  below.
- **Popup: mini dashboard.** The mint balance card, a "Swash is on" switch
  card, six tiles for Wallet, Earn more, Donations, Your data, Account and
  Help, and the 320×100 ad at the bottom.
- **Toasts: top-right cards.** A coloured icon tile (mint for success, soft
  red for errors), a short title, one line of detail, a close button and a
  timer line, in both themes.

## Consequences

- Which parts of the new tab show is a per-device setting kept in the page's
  local storage, because the stored new-tab preferences belong to `src/core`.
- Site icons still come from the favicon service; small icons are shown at
  a higher requested size so they stay sharp when they fill the square.
