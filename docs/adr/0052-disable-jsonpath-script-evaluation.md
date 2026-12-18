# 0052: Disable script evaluation in collection JSONPath

- **Status:** Accepted
- **Date:** 2026-12-18
- **Supersedes:** None
- **Superseded by:** None

## Context

The background worker resolves JSONPath selectors before masking collected
data. The selectors can arrive in content-script messages or configuration.
Built-in selectors use field names and array wildcards.

## Decision

Use JSONPath Plus with `eval: false` when resolving collection selectors.

## Consequences

Field and wildcard selectors still return JSON Pointers. Selectors that
require script evaluation cause collection to fail before the message can be
queued or published. Configuration must use selectors that work without it.
