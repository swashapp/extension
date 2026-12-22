# 0053: Use pnpm through Corepack

- **Status:** Accepted
- **Date:** 2026-12-22
- **Supersedes:** None
- **Superseded by:** None

## Context

The Swash JavaScript repositories used Yarn 1.22.22, which receives no feature
work. Its flat `node_modules` lets code import packages that `package.json`
does not declare, and each checkout keeps a full copy of every package. The
owner chose to move all eight repositories to one pnpm version.

pnpm 12 needs a recent Corepack: 0.34.0 cannot start it, and 0.37.0 can.

## Decision

- Pin pnpm 12.30.1 in `packageManager` and `engines`, and run it through
  Corepack locally and in CI.
- Track `pnpm-lock.yaml`, converted from `yarn.lock` so versions do not change
  in the same step. Install with `--frozen-lockfile` in CI.
- Keep the default strict `node_modules` layout and declare every imported
  package.
- Keep pnpm settings, overrides, and the dependency build-script policy in
  `pnpm-workspace.yaml`. Dependency install scripts stay blocked unless they are
  allowed there.

## Consequences

- Undeclared imports fail at compile time instead of depending on hoisting.
- Checkouts share package files through one pnpm store.
- Developers with an older Corepack must update it before they can install.
- A dependency that needs its install script must be reviewed and allowed.
- A library that relies on hoisting can fail when bundled or run, so dependency
  changes need a production build and the UI tests.
