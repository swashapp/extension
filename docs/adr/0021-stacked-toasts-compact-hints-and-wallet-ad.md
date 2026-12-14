# 0021: Stack toasts, shorten the data hint and size the Wallet ad

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0012](0012-popup-toasts-and-new-tab-controls.md), toast layout only; [0019](0019-your-data-hint-frame-and-waiting-items.md), data-step layout only
- **Superseded by:** [0022](0022-data-hint-as-numbered-path.md), data hint only;
  [0044](0044-wallet-ad-beside-withdrawal.md), Wallet ad
  beside a withdrawal only

## Context

In review round 13 the owner asked for stacked toasts whose timers keep
running out of focus with only the top one counting, a smaller "How it works",
a theme button in onboarding, search focus and outside-click closing on the
new tab, and a larger Wallet ad when there is no withdrawal to show.

## Decision

- **Toasts.** react-toastify's `stacked` mode, which puts the newest toast in
  front (`newestOnTop` is off: with it the oldest showed in front). Only the
  top toast runs its timer; the container pauses the others with
  `toast.pause` and plays the next when the top one closes, and re-applies
  this after the entry animation and after hover. `pauseOnFocusLoss` is off.
  While collapsed, toasts behind take the front toast's height; the timer is a
  rounded bar inside the card.
- **Data hint.** "How it works" is one compact row of four steps (icon, title,
  one short line) in the dashed frame; the example cards are gone.
- **Onboarding.** The theme button sits beside the logo in the brand panel,
  in dark ink on the light panel colour.
- **New tab.** The search field has `autoFocus`; a press outside the
  Customize panel closes it (not inside dialogs it opened, nor on the
  Customize button, which now toggles it).
- **Wallet ad.** With no latest withdrawal the shorter column shows a 300×250
  ad instead of 320×100. The size waits for the first withdrawal check. A
  size with no ad zone now leaves the slot empty instead of a lasting spinner.

## Consequences

- The 300×250 ad needs a zone named `300x250` on the ad server; without one
  the slot stays empty.
- Chrome keeps the cursor in the address bar when a new tab opens; the search
  field gets focus once the page itself has focus.
