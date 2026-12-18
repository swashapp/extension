# 0010: Use brand-tone lead cards, activity lists, steppers and a data flow

- **Status:** Accepted
- **Date:** 2026-11-30
- **Supersedes:** None
- **Superseded by:** [0026](0026-one-job-per-colour.md), lead-card tones only

## Context

In review round 6 the owner found several pages flat (Invite friends, "Swash
is on", Profile), the History table dull, the donate dialog plain, and asked
for a short explanation of how browsing data is collected and sent. They
compared two mockups for each and chose the options below.

## Decision

- **Brand-tone lead cards.** A page's lead card may use a brand tone other
  than mint, and the card may carry a website illustration, within the tones
  of [ADR 0009](0009-glass-dock-both-themes.md): Invite friends' bonus card is
  lilac with art and "Ways to earn" is soft yellow; "Swash is on" is lilac;
  Profile opens with a yellow progress card with art and "Why Swash asks" is
  lilac. Profile fields are no longer filled yellow.
- **History as an activity list.** Each report shows rows grouped by month,
  with a coloured icon per report type, a title, the date, the amount, and a
  status chip where one exists. Column sorting is dropped. The rows-per-page
  choice and numbered pages stay.
- **Steppers for amounts.** Amount fields use the delay control's minus and
  plus buttons, with a separate Max button where one applies (withdraw and
  one-off donation amounts).
- **Donate dialog with choice cards.** The charity logo sits beside the
  title, and the donation type is two large radio cards instead of a
  segmented switch.
- **Data flow.** "Waiting to be sent" opens with four short steps: browse,
  private parts hidden, wait for the chosen delay, sent and paid.

## Consequences

- Pages carry more colour, so each tone needs a reason; mint still means
  money and done, yellow still means it needs you.
- Readers can no longer sort History columns.
- The data-flow wording is a draft until the owner approves it, and it must
  stay true to what `src/core` actually collects and removes.
