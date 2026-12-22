# 0054: Native controls instead of MUI

- **Status:** Accepted
- **Date:** 2026-12-22
- **Supersedes:** None
- **Superseded by:** None

## Context

The UI used MUI 5 and Emotion for about a dozen controls: button, dialog, select,
text field, checkbox, switch, slider, tabs, table, and spinner. Every one of them
was restyled in CSS modules, often with `!important` against MUI's own styles.
The library made up about a third of the script each page loads first, and MUI 5
no longer gets new features. The owner chose to remove it.

## Decision

- Build the shared controls on native elements and CSS modules. Add no other
  component library.
- Keep the look, the component names, and the keyboard behavior.
- The select stays a button with a list, because a native `<select>` cannot show
  icons and captions. Its list opens with the Popover API, so no dialog or card
  cuts it off.
- The dialog is a `div` with `role="dialog"` that keeps the focus inside and
  returns it when it closes. It is not a `<dialog>`: that opens in the top layer,
  above the toasts that report errors from inside a dialog.
- [`test/ui/controls.test.ts`](../../test/ui/controls.test.ts) holds the keyboard,
  focus, and dismissal behavior. These tests were written against MUI first and
  pass on both, except the one for a list that follows its scrolled page.

## Consequences

- The first load of the new tab, the dashboard, and the popup needs 26 to 34%
  less script.
- Styles no longer depend on the order in which Emotion adds its own.
- Focus handling and list placement are now code in this repository, and new
  controls must handle them too.
- The Popover API needs Chrome 114 or Firefox 125. In an older browser the list
  still opens, but a card or dialog can cut it off.
- A page stays usable behind an open select list, so a press outside the list also
  reaches what is under it.
