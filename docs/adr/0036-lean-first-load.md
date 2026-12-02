# 0036: Keep rarely used code out of the first load

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** None
- **Superseded by:** None

## Context

The owner asked for a performance check. A bundle check found that the
dashboard entry carried MUI Select, Menu, Popover and the input variants
(about 75 KB) only because it imported one counting helper from the profile
form. Wallet, the first page, and Settings also loaded the phone dialog with
its country library and flag sheet (about 56 KB of script and 49 KB of
styles), which opens rarely. In the harness, pages made no duplicate account
or balance calls and showed no long tasks.

## Decision

- Shared helpers that the shell needs live in plain modules, not in
  component files that bring their own dependencies.
- Dialogs with heavy libraries load when they open. The phone dialog is
  the first.

## Consequences

- The dashboard opens with less script to parse.
- The first open of the phone dialog waits for one local chunk.
