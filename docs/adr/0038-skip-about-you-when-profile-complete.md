# 0038: Skip "About you" when the profile is complete

- **Status:** Accepted
- **Date:** 2026-12-05
- **Supersedes:** None
- **Superseded by:** None

## Context

Sign-up and account setup end with a skippable "About you" step that asks the
seven profile questions. The answers live on the Swash server, so an account
can already have all seven when it reaches the step. The owner asked that the
step show only when the profile is not complete.

The onboarding page cannot drop the step from its page list during sign-up.
Changing that list re-renders the page while the sign-up wait step is open,
and that step runs sign-up again whenever its action changes.

## Decision

The "About you" step reads the profile answers itself when it opens, behind a
spinner. When all seven are answered, it moves on to the last step. When any
are open, or the read fails, it shows the questions. The read runs once, even
when the onboarding page re-renders.

## Consequences

- People with a complete profile no longer see questions they have answered.
- The sign-up steps in the side panel show "About you" for the moment the
  read takes.
- When the profile is not complete, the step reads it twice: once for the
  check and once to fill the form.
- A failed read keeps the step, so profile answers are still collected, as
  [ADR 0002](0002-five-tab-dashboard.md) requires.
