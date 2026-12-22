## Summary

<!-- What changes and why. -->

## Tests

Every change that adds or changes behavior comes with tests
([ADR 0048](../docs/adr/0048-every-change-comes-with-tests.md)).

- [ ] Added or updated tests for each behavior this changes
- [ ] A bug fix has a test that fails without the fix
- [ ] Rewritten behavior was pinned by tests first; `it.fails` tests flip in the
      commit that fixes them
- [ ] `pnpm test` passes at every commit
- [ ] No test needed: documentation, comments, formatting or configuration only

<!-- If the fakes cannot reach this change, say why and name the focused check. -->

## Verification

- [ ] `pnpm build:prod`
- [ ] `pnpm eslint "src/**/*.{ts,tsx}" "test/**/*.ts"`
- [ ] `pnpm prettier --check <changed files>`
- [ ] `git diff --check`

## Not verified

<!-- Real-browser, permission, real-site or service behavior this did not check. -->
