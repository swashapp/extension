# 0032: Show the connection notice in the attention yellow

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** [0029](0029-connection-notice.md), neutral card colour
- **Superseded by:** None

## Context

ADR 0029 put the connection notice on the plain card surface because the
user has nothing to fix. The owner found it too quiet: an outage blocks most
of the dashboard, so the notice has to draw the eye.

## Decision

- The notice uses the shared attention card (`surface-card is-attn`):
  soft-yellow with the #8a8c1c edge, light controls in both themes, as
  "Swash is off" and "Finish your profile" do (ADR 0026, ADR 0027).
- Its icon sits in a black circle, like the attention mark.
- The banned notice keeps the error red as the strongest notice.

## Consequences

- Every "something blocks you" state in the dashboard now reads as yellow.
- Text and button keep the coloured-card contrast: about 8:1 for the body
  text and 5.7:1 for the button edge.
