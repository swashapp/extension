# 0039: Capture marketing screenshots with mock data

- **Status:** Accepted
- **Date:** 2026-12-06
- **Supersedes:** None
- **Superseded by:** None

## Context

The website shows dashboard screenshots. After each redesign they were shot by
hand or with scratch scripts outside the repository, so they were hard to
redo. The owner asked for one command that repeats them.

A loaded build talks to production Swash services, and the dashboard needs an
account to show anything. Screenshots must not show real accounts or data.

## Decision

Keep a capture script in `dev/capture/`, run with `yarn capture:screens`
(build, then capture) or `yarn capture:dist` (capture the current `dist/`).

- It loads `dist/` in Playwright's Chromium with a throwaway profile, deleted
  afterwards.
- Every non-local host is unresolvable, and every page request that is not
  extension-local is aborted, so nothing reaches a Swash or third-party
  service.
- A script injected into the dashboard answers its helper messages with
  fictional data from `dev/capture/mock-data.js`. The background never answers
  the dashboard.
- Images go to the git-ignored `captures/` folder, or to `CAPTURE_OUT`.
- `playwright` is a dev dependency, pinned to the website's version.
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE` can point at another Chromium build,
  as in the website repository.

## Consequences

- Updated screenshots take one command after a redesign.
- `capture*` scripts load the extension, so they are side-effecting and need
  the owner's approval like `run*`. `capture:screens` also rewrites `dist/`.
- The mock data must follow the helper methods the pages call. A page that
  calls a new method shows its empty state until the mock answers it.
- The background still runs in the capture browser, without network. Its
  errors are not shown in the images.
- Playwright adds a large dev dependency and needs a matching Chromium build.
