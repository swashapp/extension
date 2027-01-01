# 0043: Show one offer in Wallet, the popup and Earn more

- **Status:** Accepted
- **Date:** 2026-12-13
- **Supersedes:** [0026](0026-one-job-per-colour.md), orange as a card
  colour, for the Swash Earn banner only;
  [0015](0015-popup-hero-tiles.md), the offer line between the tile rows
  only
- **Superseded by:** [0056](0056-placeholders-while-loading.md), the empty offer
  part while loading only

## Context

The owner approved mockups that bring Swash Earn offers into the extension:
`sheet-offers-final.html` (Wallet card, popup line) and option 11, "One at
a time", of `sheet-earn-more-calm.html` (Earn more). The client already
calls the earner offers endpoint, the offer link endpoint and the withdrawal
information, through the background helpers any extension page can reach.
In the earn service code, the earner offers call already filters by the
country of the caller's IP. It does not filter by device. `platforms` holds
`desktop`, `android`, `ios` or `all`; `devices` is free text per provider.
`amount` is a dollar figure with two decimals, or "Multi Reward". The
withdrawal minimum is set per network token. The client has no SWASH price;
only the balance and its dollar value.

## Decision

- **One rule, three places.** `useOffers` loads the offers and the
  withdrawal information once per page and applies the pure rules in
  `src/utils/offer.util.ts`. Offers are kept when `platforms` is empty or
  names `desktop` or `all` and the reward is a dollar figure above zero.
  The lead offer has the highest `popularity`.
- **First withdrawal.** The minimum is the lowest token minimum. Below it,
  the gap is converted to dollars at `balanceInUSD / balance`; the smallest
  reward that covers it is "Covers the rest". Otherwise, or when the price
  is unknown, the lead offer shows its first category. At or above the
  minimum, the lead offer shows its first category.
- **Fallback.** When offers fail or none are left, Wallet shows the orange
  Swash Earn banner and the popup and Earn more stay as before. While
  anything loads, the offer part renders nothing.
- **Opening.** An offer's link comes from the offer link call and opens in
  a new tab with `tabs.create`; only `http` and `https` links open. The
  popup closes after, as its tiles do.
- **Colour.** Orange returns for the Swash Earn banner only, as in the
  approved mockup. Offer rewards use the mint pill; progress uses green.
- **Popup.** A 44 px offer line sits between the large and small tiles, as
  a 44 px control. Below the minimum, the Wallet tile reads "{gap} SWASH to
  go", the Wallet card's wording, so it fits on one line.
- **Earn more.** The Offers card shows one white offer card with dots and
  "Previous offer" and "Next offer" arrows over up to three offers, lead
  first, wrapping at the ends. It never moves on its own. A step rises the
  new offer in with the dialog rise, off under reduced motion.

## Consequences

- People see a concrete next step to their first withdrawal without
  leaving Swash, and one rule decides the offer everywhere.
- Offer images load from the providers' servers. The manifest sets no
  `img-src`, so extension pages allow them.
- A balance of 0 has no price, so new accounts never see "Covers the rest".
- Device filtering relies on `platforms` alone. If the earn service changes
  its fields or stops filtering by country, the rules need a successor.
- Each place adds the offers call (cached for three minutes in the
  background) and the withdrawal information call (cached for five).
