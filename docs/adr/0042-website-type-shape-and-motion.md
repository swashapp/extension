# 0042: Take the website's type weight, corners and motion timing

- **Status:** Accepted
- **Date:** 2026-12-13
- **Supersedes:** [0041](0041-polish-figures-weights-copy.md), link timing
  only; [0013](0013-round-8-controls-and-motion.md), page and board entry
  motion only
- **Superseded by:** None

## Context

[ADR 0003](0003-website-design-system.md) has the extension follow the
website design system. The website refined its foundations in its ADR 0048
(lighter headings, four corner steps, hover timing, press and lift
feedback). Under its ADR 0034, each product adopts them through its own
primitives and its own record. Colours are already shared and do not change.
The extension had about twenty corner sizes, many in rem, which grow 12.5%
on very wide screens. Hover ran at 160 ms. The owner first asked for the
foundations only: apps operate, landing pages present. On 2026-12-13 the
owner chose to bring the website's three motions to every product as well:
the theme circle reveal, the page cross-fade and the first-load rise.

## Decision

- **Corners.** Four px tokens in `main.css`: `--radius-small` 10 px for
  nested surfaces and thumbnails, `--radius-tile` 16 px for tiles, menus and
  panels, `--radius-card` 20 px for cards, and `--radius-frame` 28 px for
  dialogs, the Customize panel and the onboarding panel. Controls and chips
  stay pills; round marks stay circles.
- **Type.** Headings of 18 px and larger use weight 500, and every heading
  balances its lines. Action labels, row titles at body size, small labels
  and figures keep 600 ([ADR 0041](0041-polish-figures-weights-copy.md)).
- **Feedback.** Hover runs over `--hover` (220 ms) with `--ease-standard`.
  Buttons change colour on hover and press to `scale(0.97)`; they no longer
  lift. Clickable cards lift 2 px with `--shadow-float`. Movement is off
  under reduced motion; nothing is hidden.
- **Theme switch.** The new theme opens as a circle from the theme button
  in a 550 ms view transition, on the dashboard, popup, onboarding and new
  tab. The top bar and dock open with the page.
- **Page switch.** Dashboard pages cross-fade over 280 ms in a same-document
  view transition, with the top bar and dock held still. The router is a
  plain `HashRouter`, so a wrapper hands the app the new address inside the
  transition through React Router's `UNSAFE_LocationContext`. Changes
  within a page (`?tab=`) and redirects switch at once.
- **Reveal.** One `rise-in`: 700 ms, 14 px, steps of 80 ms. The title block
  (title, then page switch) rises once per dashboard load, and the popup's
  parts rise each time it opens. Dialogs keep their short rise on the same
  keyframes. Page changes and board cards no longer rise.
- **Rules.** Every motion uses `--ease-standard`, except the theme reveal,
  which takes the website's in-out curve: a circle's area grows with the
  square of its radius, so the shared curve would cover half the page at once. Reduced motion turns every
  rise, reveal and cross-fade off and nothing stays hidden; browsers without
  view transitions switch at once.
- **Exceptions.** The dock keeps its corners, matched to the mobile app
  ([ADR 0037](0037-dock-like-the-app.md)). The new-tab glass, its shortcut
  tiles and the add-site preview keep their icon shapes. Chart parts
  ([ADR 0025](0025-bonus-chart-split-ribbons.md)), the checkbox, the split
  bar marks and the segmented tab group keep their structural corners. The
  switch and the dock's selection keep their state timing. Page layouts,
  the website's rotating hero word and its smooth in-page scrolling are not
  taken. The new tab has no title block, so it gains only the theme reveal.

## Consequences

- Corners and hover read the same in the extension and on the website, and
  corners no longer grow on wide screens.
- Cards grow from 16 to 20 px corners and dialogs from 24 to 28 px; nested
  insets shrink from 12 to 10 px.
- New corners and hover transitions must use the tokens.
- Theme and page changes read as on the website. The first page shows its
  title block rising; later pages arrive by cross-fade alone.
- `UNSAFE_LocationContext` may change in a React Router upgrade; the page
  cross-fade then needs a data router or the router's own transition hook.
- A page whose code has not loaded yet cross-fades to an empty body first.
- When the website changes these values again, this record needs a
  successor.
