# 0013: Use lilac switches, status steppers, a calmer popup and entry motion

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0012](0012-popup-toasts-and-new-tab-controls.md), popup
  layout only
- **Superseded by:** [0015](0015-popup-hero-tiles.md) for the popup layout
  and [0016](0016-round-9-fields-icons-and-pickers.md) for the pickers; [0026](0026-one-job-per-colour.md), lilac switches and the yellow running step only; [0028](0028-website-art-format.md), ad drawings coloured per type only; [0042](0042-website-type-shape-and-motion.md), page and board entry motion only

## Context

In review round 8 the owner found the black and white switches plain, the
withdrawal stepper hard to read, the popup busy, and the app static. They
also asked for clearer pickers in the new-tab Customize panel and the
ongoing donation dialog.

## Decision

- **Switches are lilac when on** (`--color-switch-on`, #7a46a6 in light and
  on coloured cards, #d4aeed in dark), keeping a 3:1 boundary. Dense lists
  use a 40×24 `size="small"` switch beside 15 px labels.
- **Steppers show status.** Done steps are green, the current step yellow
  (red with a cross if it failed), later steps outlined. Lines run under the
  markers so they always join.
- **Popup:** the balance card holds the on/off switch, Help is a header
  icon, and five plain icons (Wallet, Earn, Donate, Data, Account) replace
  the six coloured tiles. The ad stays at the bottom.
- **Pickers show what they pick.** Customize shows eleven colours and
  "More", and search engines as tiles with a brand-coloured letter. Ongoing
  donation shares are tiles with a ring showing the share.
- **Entry motion.** Pages fade and rise on route change, board cards follow
  one another, dialogs rise, the Customize panel slides in, and multi-step
  forms slide the active step in. Animations use `backwards` fill so no
  transform stays on the page. Reduced motion turns all of it off.

## Consequences

- Toasts and the rest of ADR 0012 are unchanged.
- `react-swipeable-views` is no longer used but is still a dependency.
- Engine letter badges replace the stored wordmark logos only in the panel.
