# 0001: Establish repository agent governance

- **Status:** Accepted
- **Date:** 2026-11-30
- **Supersedes:** None
- **Superseded by:** None

## Context

Work on the Swash browser extension spans human contributors, separate AI
sessions, and different agent clients. Chat history is not a durable source of
project state, and duplicated instructions or undocumented decisions can drift.
The extension holds a wallet private key and collects browsing data, so agents
need explicit boundaries for user data, side effects, and production services.
The repository needs a small authoritative record system without changing
runtime behavior or adding automation before it is justified.

## Decision

- Make [`AGENTS.md`](../../AGENTS.md) the sole repository-wide agent policy.
- Keep client adapters reference-only; [`CLAUDE.md`](../../CLAUDE.md) contains
  only `@AGENTS.md`.
- Require agents to read the policy, [active plan](../PLAN.md), relevant ADRs,
  [architecture baseline](../ARCHITECTURE.md), and then relevant code in that
  order.
- Use the active plan as the single current execution and cross-session handoff
  record. Update it for material behavior, interface, data, architecture,
  security, operational, or verification changes, not as a session diary.
- Use the architecture baseline for code-verified current facts and numbered
  ADRs for durable rationale and trade-offs.
- Treat accepted ADR decision text as immutable. Change a decision with a new
  numbered ADR and reciprocal `Supersedes` and `Superseded by` metadata.
- Keep wallet, user-data, secret-handling, side-effect, compatibility,
  verification, delegation, and Git boundaries in the canonical policy.
- Keep the Communication, Clarification, Git, and Delegation sections of the
  policy identical to the other Swash repositories that use this governance,
  except examples that name this repository's own areas.
- Defer roadmap, planning-session, evidence, documentation-checker, package
  script, hook, pull-request-template, and CI layers until demonstrated needs
  justify them.

## Consequences

- New sessions can reconstruct the current objective, repository shape,
  decisions, verification limits, and next action from versioned files.
- Each material change carries a small documentation-maintenance cost.
- Git history retains previous plan states while ADRs retain durable decisions.
- Compliance and documentation integrity remain policy-enforced; this decision
  adds no automated check or CI gate.
- No manifest, permission, message interface, storage format, package script,
  hook, CI workflow, or runtime behavior changes.
