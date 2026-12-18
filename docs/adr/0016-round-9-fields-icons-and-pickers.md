# 0016: Use accent-edge fields, one icon family and round 9 pickers

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** [0013](0013-round-8-controls-and-motion.md), pickers only
- **Superseded by:** [0017](0017-round-10-bonus-flow-data-steps-and-lists.md), Invite friends bonus card only; [0018](0018-round-11-theme-everywhere-and-calmer-new-tab.md), theme icons only; [0026](0026-one-job-per-colour.md), lilac selection rings and hover only

## Context

In review round 9 the owner asked for clearer field states, consistent icons,
a picture of how referral bonuses are shared, white edges on the new tab,
and different pickers for the photo background, the search engine and the
ongoing donation share. They chose the pickers from mockups or options.

## Decision

- **Fields.** Hover tints the field. Focus turns the field's own edge into a
  2 px `--color-focus` line with a soft halo, instead of a ring 3 px
  outside it. Errors use the same treatment in red. This covers text,
  number, select, phone and the new-tab search.
- **Icons.** Functional icons form one outline family: 24 px grid, 2 px
  round strokes, colour from `currentColor` rules (DESIGN.md "Icons and
  decorative elements"). Icons loaded as `<img>` keep a baked colour.
- **New tab.** Glass parts have white edges; selection rings stay lilac.
  Search engines are square favicon tiles in one row with the name on hover.
  The Photo tile shows a small copy of the last photo the new tab showed,
  kept in that page's local storage, and a picture icon until then.
- **Ongoing donation share.** One split bar (shared `SplitBar`, also used by
  Invite friends), 25% steps from 25% to 100%, with a worked 10 SWASH
  example.
- **Invite friends.** An animated card shows how a bonus is shared, using the
  website's worked example, and follows the user's split.
- **Header buttons.** Help turns lilac on hover; the theme button uses the
  main-button pair (black in light theme, white in dark).

## Consequences

- Engine icons come from the same favicon service as shortcuts, so the
  panel makes up to four small image requests to it; an engine's initial
  shows if one fails.
- The photo thumbnail stores about 10 KB per device and never leaves it.
- Unused icon files in `public/images/icons` were not redrawn.
