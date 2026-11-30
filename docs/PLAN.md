# Active Project Plan

- **Status:** Governance bootstrap complete
- **Date:** 2026-11-30
- **Decision:** [ADR 0001](adr/0001-agent-governance.md)

## Outcome

Make the Swash extension repository safe to hand between human contributors,
AI sessions, and different agent clients without relying on prior chat context.

## Decision

Adopt one canonical agent policy, one living execution and handoff plan, short
immutable decision records, a code-verified architecture baseline, and refreshed
human onboarding. Keep the authority boundaries defined by
[ADR 0001](adr/0001-agent-governance.md). This is the extension's version of the
governance already used in `users-services-v3`.

Defer a roadmap, planning sessions, evidence records, documentation automation,
package scripts, hooks, pull-request templates, and CI changes until project
needs justify them.

## Deliverables

- [x] Add `AGENTS.md` as the canonical repository agent contract and
      `CLAUDE.md` as a reference-only client adapter.
- [x] Add this living plan and the compact numbered ADR workflow.
- [x] Keep the canonical policy's Communication, Clarification, Git, and
      Delegation sections byte-for-byte identical to the `users-services-v3`
      policy, except the Git section's scope examples, which name this
      repository's areas.
- [x] Keep its six core Implementation rules and replace the service-specific
      safeguards with wallet, user-data, message-dispatch, page-address, and
      side-effect safeguards for the extension.
- [x] Record the code-verified build, runtime contexts, message dispatch,
      stages, data pipeline, storage, integrations, and operational boundaries
      in [`ARCHITECTURE.md`](ARCHITECTURE.md).
- [x] Refresh [`README.md`](../README.md) and add
      [`CONTRIBUTING.md`](../CONTRIBUTING.md) around the real extension, safe
      setup, verified commands, branch workflow, and authoritative records.

## Verification

- [x] Format only the changed Markdown files with Prettier.
- [x] Run `git diff --check`.
- [x] Verify every changed local link and heading anchor and the ADR index
      entry.
- [x] Reconfirm documentation claims against the manifests, background
      entrypoint, managers, services, scripts, package scripts, and Vite
      configuration.
- [x] Run `yarn build:prod` and non-mutating ESLint after landing.
- [x] Confirm the final diff contains no credentials, tokens, private keys,
      user data, or copied environment values.
- [x] Compare the complete Communication, Clarification, Git, and Delegation
      sections byte for byte with the `users-services-v3` policy; the only
      difference is the Git section's scope examples.

Passing these checks does not establish message-dispatch safety, content-script
behavior on real sites, manifest permission effects, storage migration,
external-service behavior, or store-release behavior.

## Current state

The governance documents are in place. The change does not alter the
manifest, permissions, message interface, storage format, page addresses,
package scripts, or runtime behavior.

While verifying the architecture, a security risk was found in the message
path: the SDK content script is registered on every `http` and `https` page and
forwards any `window.postMessage` data unchanged to the background dispatcher,
which calls any helper method without an allowlist. Its remediation is outside
this documentation change and is the first next step below.

## Future direction

Use this plan for the next material implementation and create ADRs only when a
decision needs durable rationale. Add roadmap, planning-session, evidence, or
automated documentation layers only when parallel outcomes, recurring priority
reviews, external-system evidence, or repeated documentation drift demonstrate
the need.

## Consequences

- A new agent has a deterministic reading path and a single current handoff.
- Decisions remain reviewable in Git without turning the plan into a history log.
- Contributors must keep the plan, architecture facts, ADR index, and affected
  onboarding links synchronized when their authoritative content changes.
- Documentation integrity is policy-enforced in this pass; no automated checker
  or CI gate prevents future drift.
- The message-dispatch risk remains until the separate remediation is done.

## Next steps

1. In a separate security change, restrict what web pages can reach through the
   SDK content script: accept only the SDK's own messages from Swash origins,
   and add a per-sender allowlist of helper methods in the background
   dispatcher. Confirm with a focused check that a page cannot read the wallet
   or start a payment.
2. Decide the lockfile authority and track it, remove the empty tracked `.env`,
   and remove the unused `.parcelrc` and `.terserrc`.
3. Record the dashboard redesign (five-tab navigation, regrouped pages, layout
   limits) here before continuing it. Its first step is built but not merged.
   Add an ADR for the navigation decision.
4. Reconsider the deferred governance layers when one of the triggers in
   **Future direction** occurs.
