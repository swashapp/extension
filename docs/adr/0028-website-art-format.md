# 0028: Show illustrations in the website's art field

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [0013](0013-round-8-controls-and-motion.md), ad drawings
  coloured per type only
- **Superseded by:** [0030](0030-one-art-level.md), art field only

## Context

The owner rejected the dashboard's illustrations, Invite friends' above all,
and asked for the website's format. The art itself was already ported from
the website, but each page framed it differently: translucent white frames
on coloured cards, white circles on Help, tiles coloured per ad type, three
corner sizes, and Invite friends still used the old two-portrait drawing.

## Decision

- Every illustration sits in one art field, as on the website: mint with
  12 px corners, #193c30 in dark theme (`--color-art-field`), the art
  contained in it. Coloured cards keep the mint field in both themes. On a
  mint card or the onboarding panel the art sits straight on the mint, like
  the website hero.
- Help's topic icons, the ad-type drawings and every card illustration use
  that field.
- Invite friends' bonus card and Earn more's Invite friends card use the
  website's invite artwork, copied unchanged. "Ways to earn" stays a text
  list (owner).

## Consequences

- Illustrations read as one family across the dashboard and the website.
- New art must use `.card-art` or `--color-art-field`, not its own frame.
- Ported art files must be updated when the website changes them.
