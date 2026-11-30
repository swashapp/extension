# Contributing

Keep changes focused, compatible, and reviewable. Routine pull requests start
from `main` and target `main`.

## Before changing code

1. Read [`AGENTS.md`](AGENTS.md), even when supervising an AI agent.
2. Read the current outcome and handoff in [`docs/PLAN.md`](docs/PLAN.md).
3. Read relevant accepted decisions in
   [`docs/adr/README.md`](docs/adr/README.md), then confirm the current structure
   in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and the code.
4. Check `git status` and preserve unrelated work already in the checkout.
5. Use a test account and a separate browser profile if loading the extension is
   needed. Never copy private keys, backups, credentials, or user data into
   code, documentation, issues, or fixtures.

Create a focused branch from the latest `main`:

```bash
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c <type>/<short-name>
```

## Change discipline

- Make the smallest coherent change that satisfies the requirement.
- Preserve existing message, storage, manifest permission, page address, and
  service contracts unless the change explicitly revises them.
- Review the background dispatcher and every sender when adding or changing a
  helper method, content script, or SDK message.
- Keep addresses in `src/paths.ts` stable; keep old addresses as redirects when
  renaming a page.
- Update [`docs/PLAN.md`](docs/PLAN.md) when behavior, interfaces, data,
  architecture, security, operations, or verification materially changes.
- Record a durable architectural decision as a new ADR. Accepted ADRs are
  immutable; follow the supersession process in the
  [ADR index](docs/adr/README.md).
- Link to an authoritative record instead of repeating its content across files.

AI agents may prepare changes and verification results, but they must not create
commits or push branches. A human contributor owns the Git history and remote
operations.

## Verification

Run the safe baseline from the repository root:

```bash
yarn build:prod
yarn eslint "src/**/*.{ts,tsx}"
yarn prettier --check <changed files>
git diff --check
```

Format only files changed by the pull request, then inspect the diff:

```bash
yarn prettier --write README.md CONTRIBUTING.md
```

Replace those paths with the files you changed. Check every new local link and
heading anchor manually.

Do not use `yarn lint:code` or `yarn format` as checks because both rewrite
files. The repository has no automated tests: for UI changes, check the affected
pages in a browser at phone and desktop widths, in light and dark themes, and
report what you could not check. Do not load the extension against production
services with a real account, run `release*`, `pack*`, or `subgraph:*`
commands, or call external services without explicit authorization.

Report exactly what ran and what did not. Passing the baseline does not prove
message-dispatch safety, content-script behavior on real sites, manifest
permission effects, storage migration, external-service behavior, or
store-release behavior.

## Commit messages

Use a Conventional Commit header:

```text
<type>(<optional-scope>): <imperative summary>
```

Use one of `feat`, `fix`, `refactor`, `chore`, `test`, `docs`, or `perf`. Keep
the summary concise, lowercase, in the imperative mood, and without a trailing
period. Use a repository area such as `core`, `ui`, `manifest`, or `subgraph`
as the optional scope, and omit it when the change spans several.

Examples:

```text
fix(ui): keep the lit tab in sync with the address
docs: record runtime boundaries
```

Explain motivation and compatibility consequences in the optional body. Mark a
breaking change with a `BREAKING CHANGE:` footer and include migration guidance.

## Pull requests

Open the pull request against `main` and include:

- the outcome and reason for the change;
- behavior, interface, data, security, or operational consequences;
- verification commands and results;
- known gaps or checks that require an authorized environment;
- links to updated plan or ADR records when applicable.

The repository has no CI workflow, so reviewers rely on the reported
verification.
