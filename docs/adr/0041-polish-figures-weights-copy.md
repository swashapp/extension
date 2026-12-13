# 0041: One figure format, weights up to 600, plain copy

- **Status:** Accepted
- **Date:** 2026-12-09
- **Supersedes:** None
- **Superseded by:** [0042](0042-website-type-shape-and-motion.md), link
  timing only

## Context

A polish audit of the redesign (PLAN step 41) found small leftovers.
Balances showed as "1284.52 SWASH" beside "$6.42". Fourteen rules used weight
700, two small labels were uppercase with wide tracking, and some copy ended
in exclamation marks or promised to "earn endlessly". Every link had
`transition: all` with its own curve. The owner chose to fix all of these and
to keep the palette, dock, art and layout.

## Decision

- Show SWASH figures with grouped thousands, such as `1,284.52`, through one
  helper, `formatFigure`. It keeps the value's own decimals and changes only
  displayed text. Inputs, comparisons and API values stay raw.
- Interface text uses weights 400, 500 and 600. Weight 700 is not used in
  dashboard, popup or new-tab rules.
- Small labels are sentence case, without wide tracking.
- Interface copy has no exclamation marks and no hype words. The version
  label has no trailing period. Search placeholders name what they search.
- Links change only their color, over 160 ms with `--ease-standard`.

## Consequences

- Figures read the same on every page, and large balances are easier to
  read.
- New figure displays must call `formatFigure`.
- The changed copy needs owner review, like the earlier draft copy.
- Values that center something on the 4 px grid, such as the stepper line
  and the phone flag sprite, stay off the grid on purpose.
