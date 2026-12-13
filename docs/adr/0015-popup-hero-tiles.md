# 0015: Lead the popup with Wallet and Earn more tiles

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0013](0013-round-8-controls-and-motion.md), popup
  layout only
- **Superseded by:** [0043](0043-one-offer-in-wallet-popup-and-earn-more.md),
  the offer line between the tile rows only

## Context

The owner still disliked the popup after round 8 (balance card with the
switch, then a row of five plain icons). They compared three mockups: a
list, a large power button, and two hero tiles.

## Decision

The popup uses the two hero tiles:

- Wallet (mint) shows the balance and opens Wallet; Earn more (lilac)
  opens Earn more.
- Donations, Your data and Account follow as three small tiles.
- On/off is a slim bar with a status dot and the switch.
- Help stays an icon in the header, and the 320×100 ad stays at the bottom.

## Consequences

- The balance is part of a button, so its whole text is that button's
  accessible name ("Wallet 1284.52 SWASH · about $6.42").
- The rest of ADR 0013 is unchanged.
