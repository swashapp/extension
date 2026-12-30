# 0056: Show placeholders while Wallet and the popup load

- **Status:** Accepted
- **Date:** 2026-12-29
- **Supersedes:** [0043](0043-one-offer-in-wallet-popup-and-earn-more.md), the
  empty offer part while loading, in Wallet and the popup only
- **Superseded by:** None

## Context

Offers, the ad and the latest withdrawal arrive after the page. The offer and the
withdrawal showed nothing until then and pushed the content below them down. The ad
showed a spinner. The owner asked for skeleton loading.

## Decision

- Wallet and the popup show gray shapes, in the size of the content, for the offer
  and the ad. Wallet also shows them for the latest withdrawal.
- Every other page with an ad gets the same ad placeholder.
- The withdrawal placeholder has no words, because an ad takes its place when there
  is no withdrawal.
- A placeholder goes away when its request fails.
- The shapes pulse slowly. They stay still under reduced motion, and screen readers
  skip them.

## Consequences

- In the popup, content moves up when no offer is left or an ad size has no ad.
