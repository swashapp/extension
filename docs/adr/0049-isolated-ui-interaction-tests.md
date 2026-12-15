# 0049: Run UI interaction tests in a throwaway harness

- **Status:** Accepted
- **Date:** 2026-12-15
- **Supersedes:** None
- **Superseded by:** None

## Context

UI interactions need regression tests. The built extension contacts production services, so verification must use an isolated harness.

## Decision

Use the existing Playwright, Vite and Vitest dependencies. Copy UI test inputs into a temporary directory, replace the extension helper with a rejecting or synthetic stub, and block browser requests outside the local harness. Run the UI suite in a separate CI job with Chromium.

## Consequences

The tests exercise real React interactions without loading the extension. CI must install Chromium. Tests cannot establish browser extension, service or provider behavior.
