# 0044: No Wallet ad beside a latest withdrawal

- **Status:** Accepted
- **Date:** 2026-12-14
- **Supersedes:** [0021](0021-stacked-toasts-compact-hints-and-wallet-ad.md),
  the 320×100 Wallet ad beside a latest withdrawal only
- **Superseded by:** None

## Context

The owner asked for no ad on Wallet while the "Latest withdrawal" card
shows.

## Decision

With a latest withdrawal, Wallet shows no ad. Without one, it shows the
300×250 ad as before. The ad still waits for the first withdrawal check, so
it never shows and then goes.

## Consequences

- People who withdraw see fewer ads on Wallet.
- Wallet's shorter column ends with the withdrawal card when one exists.
