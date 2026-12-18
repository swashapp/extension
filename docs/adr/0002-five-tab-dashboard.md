# 0002: Reorganize the dashboard around five tabs

- **Status:** Accepted
- **Date:** 2026-11-30
- **Supersedes:** None
- **Superseded by:** None

## Context

The owner reported three dashboard problems, all confirmed in the code:

- Pages are hidden behind in-page tabs and buttons. Tab state is component
  state, three routes have no menu entry, and the lit menu item is the last one
  clicked rather than the current address.
- The menu is a flat list named after features. "Settings" holds five unrelated
  things and no preference.
- Large windows stretch cards, fields, and buttons because the content column
  has no maximum width.

The owner approved a clickable design on 2026-11-30 after several rounds that
compared navigation ideas on laptop and phone widths.

## Decision

- Group the dashboard into five sections: Wallet (Overview, History), Earn more
  (Overview, Ads, Invite friends), Donations, Your data, and Account (Overview,
  Profile). Help opens from a "?" button in the top bar. Retire "Settings" as a
  name.
- Show the five sections as a tab bar: a floating bar at the bottom centre on
  laptops, and a bar attached to the bottom edge below 48rem. Remove the
  sidebar.
- Show the section name as the page title, with a switch for its pages. Each
  page and switch choice is a route. The lit tab always comes from the address.
- Keep in-page tabs only for History report types and the withdraw method, and
  keep both in the address. No page may be reachable only through a tab, tile,
  or button.
- Cap content at 84rem, keep fields and buttons from stretching, and keep text
  near 65 characters.
- Keep pages as plain cards with one job each. Do not add explanatory
  step diagrams.
- Keep today's addresses in `src/paths.ts`; keep old ones as redirects if any
  are renamed.
- Open on Wallet instead of Profile, and keep collecting the profile answers
  through a skippable onboarding step, a Wallet reminder, and a "needs you" dot.

## Consequences

- Every page is reachable from the menu, and reload, Back, and links keep the
  reader in place.
- The popup, new-tab page, and background keep working because addresses stay
  stable.
- Profile answers may arrive less often because the app no longer opens on the
  form; the reminders must make up for that.
- The work touches every dashboard page and lands in steps; see the
  [active plan](../PLAN.md).
