# 0048: Every change comes with tests

- **Status:** Accepted
- **Date:** 2026-12-15
- **Supersedes:** [0047](0047-vitest-and-browser-fakes.md) in part (test scope
  and CI triggers)
- **Superseded by:** None

## Context

[ADR 0047](0047-vitest-and-browser-fakes.md) added Vitest and browser fakes and
asked for tests with changes to the background core. Rebuilding PR #188 with
tests in every commit exposed problems that review had missed in the old
core, such as a start that never recovered after a failure, and a race in
which two overlapping flushes could send one delayed message twice. Code outside the
core still changes without tests. CI now runs only for pull requests into
`main` and pushes to `main`, so stacked branches rely on local runs.

## Decision

- Every change that adds or changes behavior comes with tests in the same
  commit, in any area. A bug fix adds a test that fails without the fix.
- Changes to documentation, comments, formatting or configuration only need
  no test.
- Test at the lowest level that catches the failure: a unit test for pure
  logic, and a worker test through the fakes for background behavior.
- Reviewers and agents ask for tests before accepting a change, a pull request
  or delegated work that lacks them.
- When the fakes cannot reach a change, the pull request says why and names
  the focused check used instead.
- A pull request template asks for the tests and for `yarn test`.
- CI runs for pull requests into `main` and pushes to `main`. Run `yarn test`
  by hand on branches that target other branches.

## Consequences

- Each change carries its own regression check, and review can ask for a
  missing test instead of hunting for one.
- Small changes take longer. UI code has no test harness in the repository
  yet, so most UI changes still rely on focused checks.
- Tests can only be as faithful as the fakes. Real-browser checks stay
  required for wake-up, permissions, real sites and store releases.
