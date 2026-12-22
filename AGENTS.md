# Repository Agent Rules

These rules apply to every agent, subagent, and chat operating in this
repository. Nested instruction files may add local detail but must not weaken
these rules. Higher-priority platform instructions still apply.

This file is the canonical agent policy. Client-specific entrypoints may
reference it but must not duplicate or weaken it.

## Communication

- Keep user-facing responses as short as the task allows.
- Lead with the outcome, decision, or required action.
- Highlight only important sections with compact headings or bold text.
- Skip preambles, routine recaps, filler, and step-by-step narration.
- Keep required progress updates to one short, useful sentence.

## Clarification

- Treat a request as ambiguous when reasonable interpretations would materially
  change scope, behavior, data, interfaces, risk, or an irreversible action.
- Resolve ambiguity before changing files or external state.
- Use the product's interactive choice prompt with two or three mutually
  exclusive options. Put the recommended option first and state each trade-off
  in one short sentence.
- Do not make the user type a choice manually or present a manual numbered
  choice list in chat.
- If an interactive choice prompt is unavailable, pause material action and
  state briefly that an interactive choice is required.
- Do not ask when repository evidence can answer the question safely.

## Startup order

Before changing the repository:

1. Read this file.
2. Read the active handoff in [`docs/PLAN.md`](docs/PLAN.md).
3. Read the [ADR index](docs/adr/README.md) and any ADRs relevant to the task.
4. Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the verified current
   system shape.
5. Inspect the relevant code, tests, configuration, and history before relying
   on documentation claims.

## Planning and decisions

- Record every implementation plan in [`docs/PLAN.md`](docs/PLAN.md) before
  implementation. Keep it concise and ADR-structured.
- Every plan must state its outcome, deliverables, current state, future
  direction, consequences, and concrete next steps.
- Update `docs/PLAN.md` in the same change set when work materially changes
  behavior, interfaces, data, architecture, security, operations, or the
  verification contract. Routine edits that do not affect those areas do not
  require plan churn.
- Before suggesting a commit, ensure the plan reflects the commit candidate and
  the next work.
- Never leave the plan's next steps empty. If no work remains, say so explicitly
  and identify the next review point.
- Keep record authority separate: the plan owns current execution and handoff,
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) owns code-verified current
  facts, and ADRs own durable rationale and trade-offs. Link authoritative
  content instead of repeating it.
- Record every material product, architecture, technical, or process decision as
  a numbered ADR under [`docs/adr`](docs/adr/README.md).
- Keep ADRs short. Use the repository ADR template and update the ADR index.
- Do not rewrite an accepted decision. Add a superseding ADR and link both
  records.

## Implementation

- Make the smallest change that fully satisfies the agreed outcome.
- Avoid unrelated refactors, speculative abstractions, and premature features.
- Prefer efficient, established project patterns over new dependencies.
- Preserve compatibility unless an approved plan or ADR states otherwise.
- Validate behavior in proportion to risk. Report anything not verified.
- Never trade correctness, security, data integrity, or trustworthiness for a
  smaller diff.
- Preserve unrelated and concurrent work. Never discard changes you do not own.
- Treat the wallet private key, backups, restore and merge flows, master
  passwords, withdrawals, phone and email verification, profile answers, and
  collected browsing data as security-sensitive.
- Treat the background message dispatcher in `src/core/main.ts` as a trust
  boundary. Any content script or extension page can reach it, so review every
  sender and every helper method a change exposes.
- Preserve onboarding, v3 migration, wallet assignment, privacy masking, domain
  exclusion, and send-delay boundaries unless an approved plan and focused
  verification establish a replacement.
- Keep `src/paths.ts` routes stable. The popup, new-tab page, background, and
  installed extensions open dashboard pages through them. Keep old paths as
  redirects when renaming.
- Passing automated checks does not by itself prove message-dispatch safety,
  content-script behavior on real sites, manifest permission effects, storage
  migration, external-service behavior, or store-release behavior.

## Secrets and side effects

- Never read, print, copy, summarize, or place secret values from environment
  files, credentials, tokens, private keys, backups, logs, browser storage, or
  external systems into prompts, documentation, commands, or output.
- Never expose authorization headers, passwords, private keys, verification
  codes, phone numbers, email addresses, wallet identifiers, collected browsing
  data, or other user data discovered during repository work.
- Do not load the built extension in a browser, run `web-ext`, sign in with an
  account, run a release or subgraph command, or call an external service
  unless the user explicitly authorizes the exact activity and it uses isolated
  non-production accounts and data.
- The service endpoints in `src/paths.ts` are production endpoints. A loaded
  build, even a development build, talks to production Swash services.
- Treat `run*`, `capture*`, `release*`, `pack*`, `subgraph:*`, `format`,
  `lint:code`, and `clean*` as side-effecting. `capture*` loads the built
  extension with mock data and no network
  ([ADR 0039](docs/adr/0039-mock-data-screen-captures.md)). `format` and
  `lint:code` rewrite files; `release*` and `pack*` write archives to
  `releases/`; `subgraph:deploy*` publishes to a graph node.
- Every `build:*` script deletes and rewrites `dist/`. Tell the user before
  running one when `dist/` may hold a build they use.
- Render UI for verification only with a throwaway harness outside the
  repository that stubs `@/helper`, or with explicit authorization to load the
  extension.
- Do not use production credentials or production data for verification.

## Verification

The normal non-production baseline is:

```sh
pnpm test
pnpm build:prod
pnpm eslint "src/**/*.{ts,tsx}" "test/**/*.ts"
pnpm prettier --check <changed files>
```

- Use the direct ESLint command above for a non-mutating check. Do not use
  `pnpm lint:code` for verification because the package script applies fixes
  and its unquoted glob skips nested files.
- `pnpm test` runs the Vitest suite against in-memory browser fakes
  ([ADR 0047](docs/adr/0047-vitest-and-browser-fakes.md)). It never loads the
  extension or calls a service. Report what the fakes cannot cover.
- Every change that adds or changes behavior comes with tests in the same
  commit, in any area ([ADR 0048](docs/adr/0048-every-change-comes-with-tests.md)).
  A bug fix adds a test that fails without the fix. Changes to documentation,
  comments, formatting or configuration only need no test.
- Test at the lowest level that catches the failure: a unit test for pure
  logic, and a worker test through the fakes for background behavior.
- Ask for tests before accepting a change, a pull request, or delegated work
  that lacks them. Do not suggest a commit for an untested behavior change.
- When a change cannot be tested with the fakes, say why in the pull request,
  add a focused check, and report what it could not cover.
- When a change rewrites existing behavior, first commit tests that pin the
  current behavior. Mark behavior the change fixes with `it.fails` and flip it
  in the commit that fixes it. No test may go from passing to failing at any
  commit.
- Code outside `src/core` has little test coverage yet. Add tests for the
  code a change touches when it runs in Node, such as utilities and pure
  logic. Verify UI with a focused check, such as a stubbed UI harness, and
  report what it could not cover.
- `pnpm tsc --noEmit -p .` is a useful focused check, but it fails on existing
  errors. Compare its output with the base branch instead of expecting a pass.
- Format only changed files by passing their explicit paths to
  `pnpm prettier --write`. Do not run `pnpm format`.
- Run `git diff --check` before handoff.
- Add focused verification when the changed risk is not covered by the baseline.
- Do not claim an unrun check passed. State blockers and unverified behavior.

## Git and commit messages

- Agents must never create or amend commits, tags, or pushes. Do not run
  `git commit`, use a commit API, or perform an equivalent UI action.
- Agents may only suggest a commit message after completing and validating a
  coherent change.
- Use `type(scope): subject`, where `type` is one of `feat`, `fix`, `refactor`,
  `chore`, `test`, `docs`, or `perf`.
- Infer `scope` from the top-level changed area, such as `core`, `ui`,
  `manifest`, or `subgraph`. Omit it when the change spans several.
- Keep the subject under 70 characters, imperative, and lowercase except for
  proper nouns.
- After the subject, add a blank line and a bullet list of the most important
  changes or concerns.
- Keep each bullet to one simple line under about 20 words. Avoid sub-clauses.
- Use lowercase except for proper nouns throughout the message. Keep body
  bullets in simple present with simple sentences.
- Never add co-author trailers or agent attribution.

Example:

```text
docs: add repository agent governance

- define concise communication and clarification rules
- add living plan and ADR workflow
- prohibit agent-created commits
```

## Delegation

- A delegating agent remains responsible for every subagent's compliance.
- Give subagents bounded ownership and require them to preserve unrelated work.
- Review delegated output against this file before accepting it.
