# Active Project Plan

## Active work: new-tab greetings, 2027-01-01

- **Outcome:** the new-tab greeting fits the time more closely and changes each day.
- **Decision:** the owner approved the list on 2027-01-01 and kept "Good night".
- **Deliverables:**
  - [x] Eight time slots instead of four, on the local clock, with three messages each.
  - [x] The message is a different one the next day, and the same in every tab of a slot.
- **Current state:** committed on `feat/consent-and-new-tab`, in review.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, all 1383 Vitest tests, all 252 Chromium
  UI tests, and the Chrome production build pass.
- **Not verified:** a loaded extension, and Firefox.
- **Consequences:** the plain greetings show about one day in three. The scene keeps its
  own timing.
- **Future direction:** none planned.
- **Next steps:** the owner reviews the change and tries it in a loaded build.

## Active work: data-sharing consent, 2026-12-28

- **Outcome:** Swash collects in a browser only after the member accepts the
  partner's consent text there, and the member can withdraw at any time.
- **Decision:** [ADR 0055](adr/0055-swash-on-means-consent.md).
- **Deliverables:**
  - [x] The consent text as the last onboarding step, with the approved wording.
  - [x] The same text before Swash is turned on again, from Your data, the toolbar
        popup, and the v3 upgrade.
  - [x] Privacy settings card with the "Swash is on" or "Swash is off" switch
        and a note about collecting, selling, and sharing.
  - [x] The agreement line and both answers stay on screen while the consent text
        scrolls, and a 1366 × 650 window shows all of it.
  - [x] Open pages follow a change made in the popup or another tab, and show no state
        before the setting is known.
- **Current state:** implemented on `feat/consent-and-new-tab`, in review. It needs no
  user service change, so the owner closed the `users-services-v3` pull request.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, all 1362 Vitest tests, all 236
  Chromium UI tests, and the Chrome production build pass. Screenshots of the
  onboarding step, Privacy settings, and the v3 upgrade were reviewed in light theme.
- **Not verified:** this version in a loaded extension, Firefox, and dark theme.
- **Delivery:** the owner asked on 2026-12-29 for separate commits for consent, Your
  data, and the new-tab cursor; repository rules stay unchanged.
- **Future direction:** none planned. The owner decided on 2026-12-29 that existing
  members are not asked.
- **Consequences:** members who had Swash on keep it on without the new text.
- **Next steps:** review, merge, publish, and send the partner a screenshot before
  2027-01-22. The owner discusses the Privacy settings card with the partner.

## Active work: waiting items on Your data, 2026-12-29

- **Outcome:** a member can read everything Swash sends with a waiting item.
- **Deliverables:**
  - [x] A waiting item opens on "Details", with the exact data under "Raw" (before:
        "Readable" and "Code").
  - [x] "Sent with it" lists everything sent about the member and the device: browser,
        anonymous ID, session ID, and version were missing, and the device showed as
        JSON. Its pills list the member first, then the device, then the identifiers.
- **Current state:** implemented on `feat/consent-and-new-tab`, in review.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, and all Vitest and Chromium UI tests
  pass.
- **Not verified:** this version in a loaded extension, Firefox, and dark theme.
- **Consequences:** none for stored or sent data; only the page changes.
- **Future direction:** none planned.
- **Next steps:** review and merge with the consent change.

## Active work: cursor in the new-tab search field, 2026-12-29

- **Outcome:** a new tab opens with the cursor in the Swash search field, not in the
  address bar.
- **Deliverables:**
  - [x] The background opens the page in a fresh tab in the same place and closes the
        empty one. Chromium keeps the cursor in the address bar when it moves the empty
        tab instead.
  - [x] Background, private, and Firefox container tabs still move to the page.
- **Current state:** implemented on `feat/consent-and-new-tab`, in review.
- **Verified:** all 1372 Vitest and 237 Chromium UI tests pass. A throwaway extension in Chromium 156 compared six ways to open the
  page. Only a fresh tab got the cursor. The tab keeps its place, group, and window, and
  the empty tab does not show under recently closed tabs.
- **Not verified:** Swash itself in a loaded extension, Firefox, and Edge.
- **Consequences:** text typed in the address bar before the page opens is lost. A press
  on the address bar or its shortcut is needed to type an address.
- **Future direction:** none planned.
- **Next steps:** the owner tries it in a loaded build.

## Active work: move new-tab shortcuts, 2026-12-29

- **Outcome:** a member can put the new-tab shortcuts in their own order.
- **Deliverables:**
  - [x] Drag a shortcut to another place. The others make room before the drop, and a
        drop outside the shortcuts changes nothing.
  - [x] Shift with the left or right arrow key moves the focused shortcut, for members
        who do not use a mouse.
  - [x] `moveNewTabSite` saves the move in the background and keeps a change made in
        another tab at the same time.
- **Current state:** implemented on `feat/consent-and-new-tab`, in review.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, all 1374 Vitest tests, and all 242
  Chromium UI tests pass. The UI tests drag with a real mouse.
- **Not verified:** a loaded extension, Firefox, and touch screens.
- **Consequences:** a shortcut can still be dragged to the bookmarks bar as a link.
- **Future direction:** none planned.
- **Next steps:** the owner tries it in a loaded build.

## Active work: new-tab icons that fill their tile, 2026-12-31

- **Outcome:** a site icon with its own coloured background no longer shows as a sharp
  square inside a white tile.
- **Decision:** the owner chose "fill the tile" from a mockup. It follows
  [ADR 0012](adr/0012-popup-toasts-and-new-tab-controls.md).
- **Deliverables:**
  - [x] A square icon with a coloured background covers the whole tile. Round,
        transparent, and white icons keep the white margin.
  - [x] The preview in "Add a shortcut" follows the same rule, through a shared
        `SiteIcon`.
- **Current state:** implemented on `feat/consent-and-new-tab`.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, all 1375 Vitest tests, all 252 Chromium
  UI tests, and the Chrome production build pass.
- **Not verified:** real site icons in a loaded extension, and Firefox.
- **Consequences:** a filled icon is drawn at 56 px instead of 40 px, so a site with
  only a tiny icon can look softer. The preview now also saves the icon for a week.
- **Future direction:** none planned.
- **Next steps:** the owner tries it in a loaded build.

## Active work: loading placeholders, 2026-12-29

- **Outcome:** Wallet and the popup show the shape of what is loading.
- **Decision:** [ADR 0056](adr/0056-placeholders-while-loading.md).
- **Deliverables:**
  - [x] Placeholders for the offer, the ad, and the latest withdrawal.
- **Current state:** committed on `feat/consent-and-new-tab`.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, all 1375 Vitest tests, and all 250
  Chromium UI tests pass.
- **Not verified:** a loaded extension, and Firefox.
- **Consequences:** every page with an ad shows the ad placeholder. The popup gets
  shorter after loading when there is no offer or ad.
- **Future direction:** none planned.
- **Next steps:** the owner tries it in a loaded build.

## Active work: steady unit tests and one photo at a time, 2026-12-29

- **Outcome:** the unit suite does not fail at random, and the new tab does not show a
  photo twice.
- **Deliverables:**
  - [x] Each unit test has its own database names. A core left over from an earlier
        test could create an empty database in the current one, and JsStore then
        crashed.
  - [x] A photo that is being removed is not loaded again. This also failed a unit
        test at random.
- **Current state:** committed on `feat/consent-and-new-tab`.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, and all 1375 Vitest tests pass. Under
  heavy load, the database crash came in 2 of 4 runs before the change and in none of
  4 after it.
- **Not verified:** a loaded extension, and Firefox.
- **Consequences:** none for stored or sent data.
- **Future direction:** JsStore never answers a query that throws, so the queries after
  it wait until the worker restarts. Check whether a newer version fixes this.
- **Next steps:** review and merge with the rest of the branch.

## Active work: remove MUI, 2026-12-22

- **Outcome:** the UI works and looks the same without MUI and Emotion, and each
  page loads less script.
- **Decision:** [ADR 0054](adr/0054-native-controls-instead-of-mui.md).
- **Deliverables:**
  - [x] Pin keyboard, focus, and dismissal behavior in `test/ui/controls.test.ts`
        against MUI first.
  - [x] Rebuild the shared controls on native elements and CSS modules.
  - [x] Remove `@mui/material`, `@emotion/react`, and `@emotion/styled`.
- **Current state:** implemented on `fix/update-pbkdf2`, in the pull request that
  updates `pbkdf2`. The only MUI name left is a selector for a third-party site in
  the Oriflame collection module.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, all 1362 Vitest tests, all 207
  Chromium UI tests, and the Chrome and Firefox production builds pass.
  Screenshots of the old and new version, light and dark, at desktop and phone
  size, match apart from the changes below. First-load script: new tab 381 to
  250 KB, dashboard 359 to 249 KB, popup 317 to 233 KB.
- **Not verified:** the built extension in Firefox, and screen readers.
- **Visible changes:** the chosen option in a list is bold on gray instead of blue;
  a long list opens beside its field instead of over it; the spinner is a turning
  arc of fixed length; checkboxes show a focus ring and carry their real name.
- **Delivery:** the owner authorized a commit, push, and pull request for this
  change on 2026-12-22; repository rules stay unchanged.
- **Future direction:** build new controls the same way.
- **Consequences:** focus handling and list placement are maintained here.
- **Next steps:** review and merge, then try the lists and dialogs in Firefox
  before publishing.

## Active work: update pbkdf2, 2026-12-22

- **Outcome:** wallet encryption keys come from a `pbkdf2` release without known
  critical advisories, and existing keys stay the same.
- **Decision:** a patch update within the current design; no decision record is
  needed.
- **Deliverables:**
  - [x] Pin `pbkdf2` 3.1.7, and lock the transitive copies to the same version.
  - [x] Test the derived key against a fixed answer and Node's own PBKDF2, for
        the Node and the browser entry points of the package.
- **Current state:** implemented on `fix/update-pbkdf2`. No application source
  changed.
- **Verified:** 432 derivations on 3.1.2, 3.1.7, and Node's own PBKDF2 match. The
  two critical advisories concern typed-array input and unsupported digests; the
  extension passes strings and SHA-512. ESLint, Prettier, `tsc --noEmit`, all 1362
  Vitest tests, all 207 Chromium UI tests, and the Chrome and Firefox production
  builds pass.
- **Not verified:** unlocking a real wallet in a browser.
- **Delivery:** the owner authorized a commit, push, and pull request for this
  change on 2026-12-22; repository rules stay unchanged.
- **Future direction:** keep one `pbkdf2` version in the bundle.
- **Consequences:** stored wallets decrypt as before.
- **Next steps:** review and merge, then unlock an existing wallet in an isolated
  browser profile before publishing.

## Active work: switch from Yarn to pnpm, 2026-12-22

- **Outcome:** local and CI installs use pnpm 12.30.1 with a tracked
  lockfile, and runtime behavior stays the same.
- **Decision:** Apply [ADR 0053](adr/0053-use-pnpm-through-corepack.md).
- **Deliverables:**
  - [x] Convert `yarn.lock` to a tracked `pnpm-lock.yaml`, and keep the pnpm
        settings in `pnpm-workspace.yaml`.
  - [x] Move `resolutions` to `overrides`, and block dependency install scripts,
        which are not needed.
  - [x] Declare `@types/pbkdf2` 3.1.2, which Yarn hoisted.
  - [x] Move the test workflow, pull request template, and documented commands to
        pnpm.
- **Current state:** implemented on `chore/switch-to-pnpm`. Locked packages keep
  their versions, except that an unused newer copy of `@types/node` is gone.
- **Verified:** ESLint, Prettier, `tsc --noEmit`, and all 1361 Vitest tests pass.
  Of 196 Chromium tests, 195 pass. One history test fails the same way on the
  Yarn install with Chromium build 1255. The Chrome builds from Yarn and pnpm
  match in 165 of 166 files. `core/main.js` contains the same modules but no
  longer bundles second copies of `pbkdf2` and `bn.js`. Both builds started the
  background worker and rendered the popup, dashboard, and new tab in an isolated
  Chromium without network access. The Firefox build succeeds.
- **Not verified:** the history test on Chromium build 1248, which CI installs; real
  service calls; content scripts on real sites; Firefox at runtime; and store
  packaging.
- **Delivery:** the owner authorized a one-time commit, push, and pull request
  for this change on 2026-12-22; repository rules stay unchanged.
- **Future direction:** the other Swash JavaScript repositories move to the same
  pnpm version. Shared packages are aligned to one version in later changes.
- **Consequences:** contributors need pnpm 12.30.1, and undeclared imports now
  fail at compile time.
- **Next steps:** review and merge, then check the first release build in an isolated
  browser profile before publishing.

## Upgrade JSONPath for collection privacy

- **Outcome:** Upgrade `jsonpath-plus` while preserving privacy masking for
  built-in collection rules.
- **Deliverables:** Pin version 11.3.0 and its lockfile, disable script
  evaluation, and test masking and rejection through the background worker.
  Check data from the bundled Google search and bookmark collectors for
  optional fields, encoded URL values, and nested masking.
- **Current state:** Version 11.3.0 is installed from the frozen lockfile.
  All 998 Vitest tests and 196 isolated Chromium tests pass. The Google
  fixture uses the bundled content collector's generated selectors, and
  the bookmark tests run through the worker. Wildcard masking works on both
  versions, and the two filter rejection cases fail on 6.0.1 and pass on
  11.3.0. `test/core/collector-selectors.test.ts` checks every selector of
  the 159 bundled content collectors and 22 browsing patterns: each resolves
  like a reference walker, and masking hides the protected word at every
  privacy level. Before the upgrade, a local run of the bundled config gave
  the same masked output on 6.0.1 and 11.3.0 in all 1372 cases. ESLint, Prettier, the browser package smoke test, and isolated
  Chrome and Firefox builds pass. Version 11.3.0 exports its own types, so
  the tsconfig `files` entry for the 6.0.1 types is removed and
  `yarn tsc --noEmit -p .` exits 0.
- **Future direction:** Keep collection selectors compatible with
  [ADR 0052](adr/0052-disable-jsonpath-script-evaluation.md).
- **Consequences:** Rules that require script evaluation fail before their
  messages are queued or sent. Production configuration is outside this check.
- **Next steps:** At release review, check deployed configuration for
  selectors that require script evaluation and verify collection with an
  isolated browser profile. Build-time schema validation was skipped because
  SchemaStore was unreachable.

## Clear the type-check errors before TypeScript 7, 2026-12-18

- **Outcome:** `tsc -p tsconfig.json --noEmit` exits 0 under TypeScript 6.0.3
  and 7.1.2, so the TypeScript 7 upgrade starts from a clean type check.
- **Deliverables:**
  - [x] **Types:** load the `jsonpath-plus` 6 types that its package
        `exports` hide, through tsconfig `files`; drop the `undefined` that
        `AdsService.findZone` never returns, which fixes `DisplayAds`.
  - [x] **Tests:** type the ajax `published` list, the dispatcher spies, the
        SDK allowlist table and the shipped surfing ad; await the async helper
        results in the earn and cache tests.
- **Current state:** done on `chore/typescript-7`. The nine errors were all
  pre-existing and identical under both compilers. Types only: no runtime
  behavior changes, so no new tests (ADR 0048).
- **Future direction:** done by the `jsonpath-plus` 11.3.0 upgrade, which
  removed the tsconfig `files` entry.
- **Consequences:** `yarn tsc --noEmit -p .` becomes a pass or fail check, not
  a base comparison.
- **Next steps:** review and commit; then upgrade TypeScript to 7 and keep the
  type check at zero errors.

## Sync GitHub Actions across Swash repositories, 2026-12-18

- **Outcome:** every workflow uses the same latest major action versions as the
  other Swash repositories and supersedes the open Dependabot `github_actions`
  pull requests.
- **Deliverables:**
  - [x] **Bumps:** `actions/checkout` v4 to v7; `actions/setup-node` v4 to v7.
- **Current state:** committed on `feat/dashboard-redesign` and pushed to pull
  request #190. The workflow YAML parses and the diff changes only action pins.
- **Delivery:** the owner authorized a one-time commit, push, and pull request
  for this change on 2026-12-18; repository rules stay unchanged.
- **Future direction:** apply later Dependabot action bumps to every Swash
  repository together so the pins stay identical.
- **Consequences:** the actions run on Node.js 24, which GitHub-hosted runners
  support. The workflows run only on GitHub, so pull request checks and the next
  deploy or release run are the real verification.
- **Next steps:** commit, open a pull request, and confirm its checks and the
  next deploy or release run pass.

## Fix the bugs pinned by failing tests

- **Outcome:** Every product bug pinned by the 69 failing tests is fixed at its root cause, and each pinning test passes without a weaker expectation.
- **Deliverables:** Fixes for privacy masking and site exclusion, collection and the send queue, concurrent settings writes, wallet and restore safety, cloud status handling, the 2.x migration backup order, OAuth token origin, content and ad scripts, data modules, and the UI flows listed under High-priority test coverage. Site exclusion covers `www.` only ([ADR 0050](adr/0050-site-exclusion-covers-www.md)).
- **Current state:** Fixed: all 46 bugs. 68 pinning tests pass and the 69th was replaced (below), with new tests for added behavior (sender page, built-in filter refresh, 401 session clear). Five test-setup mistakes were corrected without weakening expectations: the ajax recording sender tab, the content-call argument lists that now carry the sender page, the Amazon query text, and the merge toast selector. The blank-text typing test was replaced: per [ADR 0051](adr/0051-sign-company-as-text.md) only `company` is signed as `string`, and generic type guessing is unchanged.
- **Future direction:** Keep each fix with the test that pins it; add tests for any new behavior a fix introduces.
- **Consequences:** Fixes touch the dispatcher, privacy and wallet code, which are security-sensitive; automated tests do not prove loaded-extension or live-service behavior.
- **Next steps:** Confirm the server verifies `company` as `string`; decide whether the 2.x migration should keep both an earlier `_backup` and newer legacy data; verify OAuth sign-in, cloud backup and in-page ads in a loaded extension with non-production accounts.

## Isolated UI test environment

- **Outcome:** Exercise critical UI interactions in CI without loading the extension or contacting Swash services.
- **Deliverables:** A throwaway external UI harness, stubbed extension helper, browser tests for verification, recovery and privacy controls, and a CI step.
- **Current state:** The isolated Chromium suite covers verification, backup restore and privacy controls. The harness wraps pages in the app's `StyledEngineProvider injectFirst`, so MUI dialogs stack as in the app; the private-key restore click passes. The harness module owns the server, browser and pages, fails a test on an uncaught page error or `console.error`, and closes pages after each test. Fixtures are a map keyed by URL hash. The runner removes its temporary directory after Ctrl+C. Loaded-extension behavior remains unverified.
- **Future direction:** Expand interactive coverage as critical flows change. Add a fixture per flow to the harness map.
- **Consequences:** Browser installation is required in CI; local runs need `yarn playwright install chromium` or `UI_TEST_CHROMIUM`. Mocks cannot prove extension or provider behavior.
- **Next steps:** Add interaction tests for the popup offer and ad slot, the new-tab Customize panel, cloud merges and history rows by category; review CI and loaded-extension behavior with the owner.

## High-priority test coverage

- **Outcome:** Protect account recovery, account verification, and payment requests with synthetic-data regression tests.
- **Deliverables:** Focused tests for backups, wallet persistence, migration recovery, concurrent settings and session updates, account security, payments, OAuth, UI rendering, message trust, stream retries and service errors; privacy and site-exclusion utilities, browsing collection, wallet, security and backup utilities, the SDK allowlist, the mutex, the Dropbox and Google Drive services, UI utilities, and UI flows for crypto withdrawal, backups, master password and phone verification.
- **Current state:** Synthetic tests cover recovery, wallet persistence, migration, settings concurrency, payments, OAuth, stream retries and message trust. Concurrent settings, storage failures, partial restore, cloud HTTP 401 handling, OAuth origin validation, forged collection origin and privacy masking have intentionally failing tests. Further intentionally failing tests pin these bugs: non-ASCII and symbol-led protected words are not masked; the level-2 time rolls the month west of UTC; excluded sites do not cover subdomains, `www.` visits or IPv6 addresses; the visiting graph checks exclusion on the previous site; a `%` query value drops the message; bookmark times are not anonymised; malformed backups throw a TypeError; blank text is typed `uint256`; a Google Drive listing without `files` throws; a Dropbox listing 401 returns no files; `httpbin.example` and upper-case schemes break site addresses; and the withdrawal review can show `~ -1` while the estimate loads. Dispatcher-trust, coordinator, session-store, ajax-collection and send-pipeline tests also pin: in-page ads call a missing `AdsHandler.getAdSlot`; concurrent storage-manager writes lose a change; ajax recording uses the focused tab instead of the sender's tab; ajax exclusion checks the request host, not the tab's site; `anonymiseUrl` never applies hidden words; and a message without a stream blocks older queued messages. UI tests for the profile, sign-up, gift card, v3 upgrade, popup and new tab also pin: sign-up remounts its step and sends the verification email two or three times, skips steps and registers with an empty code; `MultiPageView` updates its parent while rendering; saved profile answers overwrite answers already chosen; the v3 upgrade ignores a failed balance merge and spins forever after a failed status load; a redeemed voucher stays listed; and the popup leaves a failed on/off change unhandled. Data-module and earn, ads, image and cache tests also pin: restoring a wallet keeps the previous wallet's cached session token; the BBC sport page pattern uses regex syntax, so its collector never runs; and its `category` property has no `property` or `function`. Dashboard-route, send-delay, path and install tests pass. Member-page, content-script and ad-script tests also pin: a merge leaves the private key dialog open, ignores an unmergeable account and hides an invalid backup error; failed ad-type and favourite saves are unhandled; history spins forever after a failed load and shows the previous tab's count; invite friends reports copying an empty link, toasts the wrong message for a new default and closes the form after a failed create; Amazon counts an Enter search twice; `DOMChange` listeners miss re-rendered and initial elements; a late module config collects nothing; a property without a name loses the message; a sticky ad at offset 0 is not pinned; and a failed ad slot stops later placements.
- **Future direction:** Extend UI and real-browser coverage as suitable isolated harnesses become available.
- **Consequences:** Tests use fake browser and network services; they do not establish live provider or browser behavior.
- **Next steps:** Fix the failing regressions, starting with site exclusion and the withdrawal review; then review browser verification with the owner.

- **Status:** MV3 core rewrite and hardening complete on `refactor/mv3-core`
  (step 46, [ADR 0045](adr/0045-ephemeral-mv3-core.md)); awaiting owner review
  and browser verification
- **Date:** 2026-12-14
- **Decision:** [ADR 0002](adr/0002-five-tab-dashboard.md),
  [ADR 0003](adr/0003-website-design-system.md),
  [ADR 0009](adr/0009-glass-dock-both-themes.md),
  [ADR 0010](adr/0010-dashboard-patterns-round-6.md),
  [ADR 0011](adr/0011-onboarding-and-new-tab.md),
  [ADR 0012](adr/0012-popup-toasts-and-new-tab-controls.md),
  [ADR 0026](adr/0026-one-job-per-colour.md)

## Outcome

Make every dashboard page easy to find, keep the reader's place on reload and
Back, give the menu names that match the pages, and keep pages readable from
360 px to 2560 px wide.

## Decision

Build the five-tab structure, navigation, layout limits, and plain pages
accepted in [ADR 0002](adr/0002-five-tab-dashboard.md). Work in six steps on
one branch, `feat/dashboard-redesign`, with one commit per step or page. The
owner asked for these commits to be made by the agent on this branch. Stop
for owner review after each step.

Out of scope: `src/core`, API calls, and business logic. The owner added
onboarding and the new-tab page on 2026-11-30, after the dashboard review in
step 12, and the popup on 2026-12-01 (step 13). Links from the popup, new-tab page, and background into the dashboard
must keep working.

## Deliverables

- [x] **1. Shell and navigation.** Replace the sidebar with a top bar and five
      tabs, the section title and page switch, the lit tab from the address,
      unknown addresses to Wallet, and the ad slot at the page end.
- [x] **1a. Website design system for the shell.** Outlined lilac selection,
      the website theme button, 14 px minimum text, 44 px targets, website
      gutters, spacing, radii, separator and shadow values, 160 ms hover
      motion, and readable version text, per
      [ADR 0003](adr/0003-website-design-system.md).
- [x] **2. Regroup.** Structure only; new parts follow ADR 0003, and page
      visuals wait for step 4. One commit each:
  - [x] **2a. Account.** The Settings tabs become an Account page: a phone
        verification card, a "Sign-in and backup" card with one row and one
        button each for backup, mobile app login, master password, and older
        accounts, and an account details card. Each button opens a dialog. The
        private key loads only when a dialog that needs it opens. The "Data &
        ads controls" tab is removed. The route stays `/settings`.
  - [x] **2b. Your data and Ads.** The Data tabs become cards on Your data;
        the "Do not share" link moves there. "Ad display restriction" moves to
        Ads as "Sites without ads".
  - [x] **2c. Tabs in the address.** History shows five report types as tabs
        (Earnings, Withdrawals, Referral bonuses, Donations, Offers) in
        `?tab=`. The Withdraw card's Crypto and Gift card tabs use `?tab=` too;
        unused vouchers move into the Gift card tab.
  - [x] **2d. Invite friends.** The three campaign tabs and their banner become
        one "Ways to earn" card.
- [x] **3. Layout limits and shared controls.** One commit each:

  - [x] **3a. Layout limits.** Text measure near 65 characters, fields capped at
        32rem, full-width buttons capped at 20rem, fixed pixel blocks replaced
        with maximum widths, and a 112.5% root font size from 137.5rem.
  - [x] **3b. Buttons.** Website action, secondary, text, and disabled states,
        48 px tall with 24 px padding, focus ring, and 160 ms motion.
  - [x] **3c. Fields.** Input, select, numeric, and phone fields with a 3:1
        control boundary, labels linked to their fields, readable disabled
        and error text, and keyboard-operable end buttons.
  - [x] **3d. Switch, tabs, and dialog.** A 48×28 switch with a control
        boundary; a segmented tab group with 44 px targets and the ADR 0003
        selected state; dialogs that close with Escape, use a 24 px radius and
        the shared shadow.

    The owner chose on 2026-11-30 to apply these shared styles everywhere,
    so the new-tab page and the popup switch change too.

- [x] **4. Pages.** Bring each page in line with the approved design and ADR
      0003, one commit per page, in this order. Each page drops the old "Your
      UID" line; the wallet address stays on Account and Help. Shared page
      parts (a 12-column board, card colours, eyebrow and figure text) are
      added with the first page that needs them.
  - [x] **Wallet.** Balance, latest withdrawal, and Withdraw cards. A
        "Review withdrawal" dialog before a crypto withdrawal is sent, built
        on the existing calls. Phone verification opens from Wallet. The
        balance shows a loading or unavailable state instead of "NaN" (R10,
        R11). The promo card is removed, as in the design.
  - [x] **History.** One card with the five report tabs, a scope line, and
        readable pagination.
  - [x] **Earn more.** Four ways to earn as equal cards.
  - [x] **Ads.** The three ad switches as labelled rows, and "Sites without
        ads".
  - [x] **Invite friends.** Referral link and sharing, the links list,
        referral bonus, and "Ways to earn".
  - [x] **Donations.** Ongoing donation and the charity list with a labelled
        search.
  - [x] **Your data.** The Swash on/off switch (the same setting as the
        popup), the waiting list, hidden words, and excluded sites. While
        Swash is off, a notice on every page links to Your data.
  - [x] **Account.** Two-column layout and dialog names.
  - [x] **Profile.** The seven questions in the new layout. Yellow unanswered
        fields and "Why Swash asks" belong to step 5.
  - [x] **Help.** Topic cards, contact with the wallet address, and guides.
        Remove the unused `PageHeader` component after the last page.
- [x] **5. Profile collection.** The Wallet reminder, the Account dot and
      "N left", a skippable "About you" onboarding step, and landing on Wallet.
- [x] **6. Bugs.** Collected-data rows that vanish after about 0.2 s
      (`data-accordion.tsx`): the send delay is in minutes but was added to a
      millisecond timestamp; convert it before use. The "Verify" button in the
      "Get verified to Withdraw!" dialog links to Account instead of starting
      phone verification (`verified-users-only.tsx`): open the phone
      verification dialog instead.

- [x] **7. Owner feedback, round 1** (2026-11-30), one commit each:

  - [x] Touchpad and wheel scrolling (`overflow-x: clip`; the bug was also on
        `main`).
  - [x] Focus rings cut off inside sliding panels such as Withdraw.
  - [x] The Swash on/off switch on Your data is not aligned (the shared
        switch thumb was off centre by 1–2 px).
  - [x] The wallet address (UID) returns to the top bar: beside the logo
        with a copy button, and on its own row on phones.
  - [x] Number fields: the spin arrows are gone (ArrowUp and ArrowDown still
        work), and Your data's delay has 44 px minus and plus buttons.
  - [x] Dark theme: option A (lighter charcoal page and cards) with option B's
        balance green; recorded in ADR 0004.
  - [x] Dark theme, follow-up: option A's lightness with neutral greys
        instead of its green-leaning ones, keeping option B's mint; ADR 0005
        supersedes ADR 0004.
  - [x] Dark theme, second follow-up: the control outline is neutral too
        (#8f8f8f); ADR 0006 supersedes ADR 0005.
  - [x] Ads: a 320×100 slot (the popup's existing zone) placed in each page's
        shorter column instead of 250×250 at the page end; it scales down in
        columns narrower than 320 px, and single-column pages keep it at the
        end.
  - [x] Illustrations: the website's `Illustration`, `SupportingArt`, and
        `ComputerArt` are ported to `components/art/` and replace the old
        images on Earn more, Help, History's empty state, the gift card and
        upgrade success screens, the upgrade page, and onboarding. Two pieces
        are new in the same style: a phone (mobile app) and an empty list
        (History). The gift card brand logos stay, because they are real
        marks. Onboarding's two pictures were not checked in a browser.

    Step 7 is complete.

- [ ] **8. Owner feedback, round 2** (2026-11-30), one commit each:

  - [x] Ads only on the popup, Wallet, and Account, centred both ways in the
        free space of the shorter column (or below the popup menu). The
        column takes `is-stretch` so the ad can use the space left.
  - [x] The tab bar must not move or resize between pages (it shifted 7 px
        when the page scrollbar appeared or disappeared). The dashboard now
        keeps the scrollbar gutter (`scrollbar-gutter: stable`).
  - [x] One readable text size for the UID line, Account details, and the
        withdrawal dialogs, including "Get verified to withdraw". Shared
        text, button, and field sizes are in rem, so on screens from
        2200 px they grow with headings instead of staying at 16 px.
  - [x] Donate dialog: focus rings were clipped, fixed widths, a crowded
        one-off/ongoing switch, and old dividers; restyle it like the other
        dialogs. One-off or ongoing is now a segmented choice, percentages
        are radio cards, the logo on the thank-you step has a size, and a
        one-off donation no longer shows "Ongoing donation has been created".

    Step 8 is complete.

- [x] **9. Owner feedback, round 3: colour** (2026-11-30). The owner found the
      colours flat next to `main` and chose the "brand fields" mockup over
      "colour accents"; recorded in ADR 0007. One commit: lilac selection,
      bright mint and yellow in both themes, light ink and controls on
      coloured cards, four tones on Earn more, and a lilac ongoing donation.
      The selection outline darkens to #7a46a6 so it keeps 3:1 against the
      brighter lilac. Step 9 is complete.

- [x] **10. Owner feedback, round 4: dark dock** (2026-11-30). The dark dock
      blended into the cards. The owner chose neutral charcoal (#1a1a1a page,
      #272727 cards) and a grey glass dock with a lilac edge over tinted
      pages and coloured docks; recorded in ADR 0008. One commit. The dock
      is 86% opaque so its labels keep 4.5:1 even over a bright card. Step
      10 is complete.

- [x] **11. Owner feedback, round 5: glass dock** (2026-11-30). The owner
      asked for a truly glassy dock in both themes; recorded in ADR 0009.
      The backdrop is brightened (light) or dimmed (dark) so labels keep
      4.5:1 over bright cards; the worst measured case is 5.56:1. Step 11 is
      complete.

- [ ] **12. Owner review, round 6** (2026-11-30). Nineteen points in three
      groups, in this order:

  - [x] **12A. Direct fixes**, one commit each where they are separate:
        Wallet "View details" dialog layout and type; full-width login
        button; History rows-per-page control and pagination; Invite friends
        share buttons and new-link form; dark search icon on Donations; the
        header UID; larger Account details text with the wallet copy button
        on the left (the owner later moved it back to the right). Done; shared `CopyButton` and `.detail-list` added.
  - [x] **12B. Mockups first, then build the chosen ones** (owner chose
        option A for cards, History and the data flow, and option B for the
        donate dialog with steppers for amounts; ADR 0010): History table
        with and without data; more colour and variety in main cards
        (Invite friends, "Swash is on", Profile and other near-black
        pages); the donate dialog; other inputs styled like Your data's
        delay control; a small "how your data is collected and sent" flow
        above "Waiting to be sent".
        Built. The History summary tiles from the mockup are left out:
        the API returns one page at a time, so monthly totals would be
        wrong. The data-flow wording is a draft for owner review.
  - [x] **12C. Onboarding and the new-tab page**, redesigned to match, with
        mockups first.
        Onboarding: the owner chose option A, a split screen with a
        brand-colour panel (illustration and step list) beside the form. New
        tab: after more mockups the owner chose an illustrated scene that
        follows the time of day (ADR 0011). Both are built. The stored
        default background now shows the scene, a "Swash scene" choice is
        in Customize, and the matching grey swatch is removed.
        After review, the sky and hills blend minute by minute, the sun
        and moon follow an arc by the real time, midnight shows as 00, and
        Customize and Add shortcut are standard dialogs that show the
        current choice.

- Baseline from [`AGENTS.md`](../AGENTS.md#verification) for every commit.
- A throwaway harness outside the repository that stubs `@/helper`, checked
  with Playwright at 390, 1024, 1440, 1920, and 2560 px in light and dark.
- Per step: every page reachable from the menu; reload, Back, and Forward keep
  the right tab lit on all ten pages; no horizontal scroll.
- Per step: the website design rules in ADR 0003, measured in the harness
  (contrast of text and selected states, target sizes, text sizes, gutters).

The harness uses synthetic data. It does not prove behavior against real
accounts, production services, or the onboarding and upgrade flows end to end.

- [x] **13. Owner review, round 7** (2026-12-01). The owner still dislikes
      the new-tab Customize dialog and asked for the extension popup to be
      redesigned, then the toasts and the new-tab shortcut icons. Choices
      (ADR 0012): Customize as a side panel, the popup as a mini
      dashboard, toasts as top-right cards, shortcuts as app icons that
      fill their square. One commit each. Built; which parts of the new tab
      show is kept per device in local storage, and the new tab no longer
      shows a toast for each Customize change.

- [x] **14. Owner review, round 8** (2026-12-01), sixteen points, one commit
      per group:

  - [x] Invite friends: full-width referral link and new-link form, a nicer
        share slider, brand-coloured share buttons, and no glitch on Back.
        Multi-step forms now slide in only the active step, so onboarding,
        Withdraw and Donate lose the same glitch. `react-swipeable-views` is
        now unused but still listed in `package.json`.
  - [x] Switches in a brand colour instead of black and white; matching
        label size beside switches in the Customize panel and the popup.
        On is lilac (`--color-switch-on`); the panel and popup use a 40×24
        `size="small"` switch beside 15 px labels.
  - [x] Latest withdrawal stepper coloured by status, with unbroken lines.
        The stepper is now a plain ordered list: done steps green, the
        current step yellow (pulsing) or red if failed, and each line runs
        under its markers.
  - [x] Withdraw form fields at one consistent width. The form fills its
        card (`full-fields`); the amount row, wallet field, network and
        currency pair, summary and action share one width, and stepper
        buttons are 48 px to match field height.
  - [x] Illustrations on Earn more > Ads: a small drawing of where each ad
        type shows, on a brand-tone tile, and the website's "advertise"
        illustration on the "Sites without ads" card.
  - [x] Donations: a clearer way to choose the ongoing share. Each share is
        a tile with a ring showing it, a value, and words ("Half"); a live
        sentence says what goes to the charity and what you keep.
  - [x] Your data: "Ask Swash not to share my data" beside "Waiting to be
        sent", in that card's heading row.
  - [x] New tab: a better Customize button, a compact colour choice, a
        cleaner search engine choice, and shortcuts that do not move on
        hover or click. Customize gains a sliders icon (icon only on
        phones); colours show eleven swatches plus "More"; engines are
        tiles with a brand-coloured letter; shortcuts change shadow only.
  - [x] A calmer popup: Help is an icon in the header, on/off sits at the
        foot of the balance card, and the six coloured tiles become one row
        of five plain icons named as in the phone tab bar.
  - [x] Purposeful motion across the app, respecting reduced motion
        ([ADR 0013](adr/0013-round-8-controls-and-motion.md)).

- [x] **15. Round 8 follow-ups** (2026-12-01), one commit each:

  - [x] "Remove" never breaks: the remove button keeps its width, and the
        item name beside it takes the rest. Below 40rem it shows the bin
        only (44 px), with "Remove" kept as its accessible name.
  - [x] Drop the unused `react-swipeable-views` and its types from
        `package.json` (`yarn.lock` is git-ignored, so pruned locally only).
  - [x] Customize search engines show only the engine's logo, on white
        tiles in both themes; the name stays for screen readers. This
        replaces the letter badges from step 14.

- [x] **16. Off-white main buttons in dark theme** (2026-12-01): the owner
      asked why dark main buttons are mint and chose off-white (#f0f0f0,
      black text) instead of the website's mint
      ([ADR 0014](adr/0014-off-white-dark-buttons.md)). Mint stays on brand
      cards. Light theme is unchanged.

- [x] **17. Owner review, round 9** (2026-12-01), one commit per item:

  - [x] No light flash before the dark theme on first paint: the theme
        script is now a classic `<head>` script (`public/theme-init.js`),
        and the theme context starts from it. It must not set
        `color-scheme`: Chrome then paints the ad iframe white.
  - [x] Customize: the Photo choice shows a photo, not a gradient. Owner
        chose a small copy of the last Unsplash photo the new tab showed
        (a 192×120 JPEG in the new tab's local storage, `newTabPhotoThumb`),
        with a picture icon until one has been shown.
  - [x] Customize: search engines as square favicon-style logos in one row,
        with the name on hover or focus and the chosen name beside the
        heading. Icons come from the favicon service the shortcuts already
        use; the engine's initial shows if one cannot load.
  - [x] "Add a website" dialog restyled: a live dock-tile preview (icon
        requested once typing pauses), address first with the name filled
        in from it, addresses without `https://` accepted, Enter submits.
  - [x] More motion, all off under reduced motion: one lit pill slides
        between tabs in the dock and the page switch
        (`useSlidingIndicator`), the chosen tab icon pops, buttons lift on
        hover and press in, Wallet and popup balances count up
        (`useCountUp`), history rows arrive in turn, copy buttons turn into
        a drawn check, the theme cross-fades (view transitions) with the
        icon turning in, and the profile reminder and popup icons respond
        to hover.
  - [x] Popup ([ADR 0015](adr/0015-popup-hero-tiles.md)): owner chose mockup C, two hero tiles (Wallet with the
        balance, Earn more), three small tiles (Donations, Your data,
        Account), on/off as a slim bar, Help in the header, the ad below.
  - [x] Ongoing daily share: owner chose mockup A, one split bar like
        Invite friends (you and the charity), 25% steps from 25% to 100%,
        with a worked example for 10 SWASH. The bar is now a shared
        `SplitBar` component, also used by Invite friends.

- [x] **18. Owner review, round 9b** (2026-12-01), sent mid-round
      ([ADR 0016](adr/0016-round-9-fields-icons-and-pickers.md)):

  - [x] Photo background thumbnail is still a gradient (done in step 17).
  - [x] Invite friends: bring back a picture of how a referral bonus is
        shared, as motion or an illustration. A "How the bonus is shared"
        card uses the website's worked example ($375, $75 to Swash, $18.75
        reward): three bars grow in turn with a coin dropping between them,
        and the last bar follows the default link's split, or the split
        being edited in the new-link form.
  - [x] Redraw the SVG icons in the new design system: the 27 icons in use
        now share one outline family (24 px grid, 2 px round strokes, colour
        from `currentColor` rules), as DESIGN.md asks. The eye icons were
        embedded PNGs and are now vectors. Unused icon files are unchanged.
  - [x] Fields: a better focus and hover state than the plain outline and
        glowing line. Hover tints the field; focus turns its own edge into
        a 2 px accent line (`--color-focus`) with a soft halo, and errors do
        the same in red. Applies to text, number, select, phone and the
        new-tab search.
  - [x] Help button turns lilac on hover.
  - [x] New tab: white instead of lilac edges on the dock, panel and other
        glass parts (selection rings stay lilac).
  - [x] Theme button: black on hover in light theme, white in dark (the
        main-button colours).

- [x] **19. Full walkthrough** (2026-12-01): every route, dialog and flow
      from onboarding on, in light and dark at 1440, 1024 and 390 px, plus
      the popup and new tab. Fixed:

  - Website page links had a double slash (`swashapp.io//download…`),
    including the shared referral link. Service endpoints are unchanged.
  - React warnings: `errorMessage` and `notched` reached the DOM; NaN
    `min`/`max` on Withdraw and Donate amounts while the balance loads.
  - Unknown data categories fall back to the General icon.
  - Withdrawal stepper names collided below 1280 px; it now shrinks, then
    stacks vertically, by its own width.
  - Report tabs wrapped into a tall pill on phones; they now scroll in one
    row. The faded ends were removed on 2026-12-02: they read as a glow on
    the selected tab; the cut-off last tab shows there is more.
  - The phone dock was attached to the bottom edge with square lower
    corners; since 2026-12-03 it floats 16 px from the edges, fully
    rounded, like the laptop dock.
  - "Swash is off" was a thin bar under the page title; since 2026-12-03
    it is a notice card like the connection notice (`OffNotice`), above
    the page title with the other notices, and "Turn it on" opens Your
    data. Only one notice shows at a time, the most serious first: banned,
    then connection, then Swash is off.
  - Below 480 px the toast library pinned toasts to the top-left corner
    with no gutter; since 2026-12-03 they keep 16 px on every side.
  - The light dock was hard to see on the light page; since 2026-12-03 the
    dock uses the mobile app's glass in both themes, with its solid fill
    when transparency is reduced. Dark dims the backdrop to 55%, not the
    app's 70%, to keep labels at 4.5:1
    ([ADR 0037](adr/0037-dock-like-the-app.md)).
  - In one column (below 64rem) since 2026-12-04: Invite friends swaps
    "How the bonus is shared" and the referral bonus card, and Account
    shows phone verification, then account details, then sign-in. Your
    data shows the Swash on/off card first. The side stacks dissolve into the board
    (`is-flat-narrow`) so single cards can move with `order`; focus order
    still follows the wide layout.
  - History amounts show "12.5" instead of "12.5000"; rows without a
    charity or module get a title.
  - Invite links table was squeezed at 1024 px; cards now show below
    72rem with stacked buttons.
  - Unused vouchers icon was invisible in dark theme.
  - New tab on phones: the sun covered the date, clouds stretched into
    blobs, the status pill wrapped; the clock flashed seconds on load.
  - Dialogs shrank to their content on phones; Stop donating used the old
    layout and wording; split bar names were hidden by the thumb or black
    in dark theme; ongoing donations showed an irrelevant balance.
  - Account wallet address broke mid-string at 1024 px.
  - Remaining Title Case buttons are sentence case.

  Checked and left: no page scrolls sideways, onboarding, list add and
  remove, popup, and the dashboard bundle (no heavy libraries).

- [x] **20. Owner review round 10** (2026-12-01). Direct fixes first, then
      mockups for the four visual changes before building them.

  - [x] Theme button: the moon is a thin outline; draw it as a solid
        crescent so it weighs the same as the sun.
  - [x] New tab: the clock showed "AM" for a moment on load. Before the
        saved setting arrives the clock used the browser's 12-hour default;
        it now keeps the 24-hour default and fades in once the setting loads.
  - [x] New tab: the Hide button looked the same in both states. It now
        swaps to a crossed-out eye and stays lit while things are hidden.
  - [x] Dashboard dock: white edge instead of lilac, like the new tab.
  - [x] Invite friends: the Email share button uses Gmail's colours.
  - [x] Referral link `//`: fixed in step 19 (`6a8dda2b`); the harness shows
        `https://swashapp.io/download?referral_code=…`. A loaded extension
        must be reloaded from a build made after that commit.
  - [x] Banned accounts: the user service rejects them with "Your account
        is banned" (or "Your device is banned"). The dashboard catches
        that, keeps showing the UID and wallet from the last saved account
        details (wallet from the local wallet if none), and shows a red
        banner at the top of every page with both values and a link to
        support. The type gains the optional `is_blocked` flag the service
        already sends.
  - [x] Owner picks from mockups (ADR 0017), all built: the zoom-in bonus
        flow first on Invite friends; one example item through the four data
        steps; an Add pill inside the field with chip lists; collected data
        as readable fields with a Code tab of styled JSON.

- [x] **21. Owner review round 11** (2026-12-01).

  - [x] New tab scene: the dark theme mixed 55% charcoal into the sky, so a
        morning looked like an eclipse. Dim it lightly instead.
  - [x] Popup: theme button next to Help, as on the dashboard.
  - [x] Banned notice: drop the UID and wallet from the banner; the top bar
        UID (the wallet address) must still show, never empty.
  - [x] Onboarding: walked from welcome to About you (the human check is
        simulated) in light 1440, dark 1024 and dark 390. Fixed: the code
        step was still old-style (h6 heading, unlabelled field, green resend
        text that was not a button), now shared by onboarding, phone
        verification and password reset; the phone band grew on short steps;
        About you's buttons stacked on phones and its reCAPTCHA note did not
        line up with the wide form. No errors or sideways scroll.
  - [x] Donations: show the charity list as a grid or a list, remembered.
  - [x] Help: version, Privacy policy and Terms sit close under the card.
  - [x] Dashboard: owner approved 16px more under the top bar and 12px more
        under the page title from 40rem.
  - [x] New tab shortcuts: keep site icons in local storage for a week, so a
        refresh does not load them again.
  - [x] New tab scene: also refresh the time when the tab is shown again,
        not only on the minute timer, which a hidden or frozen tab skips.
  - [x] Theme: pages follow a theme change made in another page at once
        (storage event); add a theme button to the new tab.
  - [x] Add fields: the Add pill sat 2px from the top but 5px from the
        right; even it out.
  - [x] Theme icons: use the website's moon and sun (Material DarkMode and
        LightMode outlined), as DESIGN.md's header does.
  - [x] New tab: full-screen and Hide buttons removed (owner request).
  - [x] "Swash is off" bar: its link stays dark on yellow in the dark theme.
  - [x] New tab: shortcut names follow the glass ink, not the dark theme's
        link colour (pale on a light dock after the lighter dark scene).

- [x] **22. Owner review round 12** (2026-12-01).

  - [x] Invite friends: fade the funnels further.
  - [x] Your data: make the four-step diagram read as an explanation, not
        controls: a "How it works" frame with a dashed edge, flat example
        cards marked "Example", and no outline that looks like selection.
  - [x] Your data: restyle the waiting items in the new style: a brand-tone
        category tile, the site and module, a countdown ring with the time
        left, the shared remove button and a chevron that opens the data.

- [x] **23. Onboarding width** (2026-12-01): owner agreed to cap onboarding at
      the dashboard's width, centred ([ADR 0020](adr/0020-onboarding-uses-the-dashboard-width.md)).

- [x] **24. Owner review round 13** (2026-12-01).

  - [x] Onboarding: theme button in the brand panel, beside the logo.
  - [x] Toasts: use react-toastify's stacked mode; keep counting when the
        window loses focus; only the toast on top runs its timer, the ones
        under it wait.
  - [x] New tab: put focus in the search field.
  - [x] Your data: a compact "How it works" (one row of icon, title and one
        line per step).
  - [x] Wallet: a 300×250 ad when there is no latest withdrawal; a missing ad
        zone leaves the slot empty.
  - [x] New tab: a press outside Customize closes it; the button toggles it.

- [x] **25. Toast and hint fixes** (2026-12-01).

  - [x] Stacked toasts: `newestOnTop` showed the oldest toast in front while
        the hidden newest one ran; it is off, so the running toast is in
        front. A promoted toast kept the library's collapsed marker and was
        clipped, spilling its timer bar; the height match now applies only
        to toasts behind. The timer is an inset rounded bar; entry is a
        220ms slide and fade instead of the bounce.
  - [x] "How it works": owner chose the numbered path from three mockups
        ([ADR 0022](adr/0022-data-hint-as-numbered-path.md)).

- [x] **26. Performance fixes** (2026-12-01). Owner chose all 13 items from
      the harness review (dev build, synthetic data).

  - [x] Your data: drop expired items from the list and stop their timers
        (3,059 live timers after a 60 s flood).
  - [x] Your data: one steady poll every 2 s, paused while the tab is hidden.
  - [x] Wallet: the pending step pulse animates a layer's scale and opacity,
        not a box shadow (about 7% main thread at idle).
  - [x] Your data: countdown rings update once a second without a restarted
        transition (about 5% main thread).
  - [x] Dashboard: load stage and account details once, not on every page
        change.
  - [x] Balance: one shared request per dashboard instead of one per user.
  - [x] Toasts: at most 3 at a time.
  - [x] Bundle: load dashboard pages and onboarding on demand; keep
        cron-parser out of the UI.
  - [x] Popup: only the balance figure re-renders while it counts up.
  - [x] Memory: repeat the page tour on a production build of the harness.
  - [x] Glass dock: measure the blur's scroll cost; lighten it only if it is
        significant.
  - [x] New tab: fewer twinkling stars.
  - [x] Fonts: bundle Space Grotesk (OFL 1.1, licence file included) instead
        of loading it from Google.

  Results (harness, 10 s idle unless noted): Your data flood 3,059 live
  timers and 3.3 s script per 5 s → 1 timer and 33 ms; Your data idle
  475 → about 60 ms; Wallet idle 745 → 80 ms; balance requests on Wallet
  load 3 → 1; page changes no longer refetch stage and account; dashboard
  entry file 458 → 68 KB (pages 4–32 KB each); onboarding heap 33.8 →
  9.4 MB (dev build). Production-build page tours: 5.3 MB, then about
  0.1 MB per tour of ten pages, no leak. Glass blur: no measurable scroll
  cost here, kept. Also: more space under "How it works" (owner).
  [ADR 0023](adr/0023-performance-budget-choices.md).

- [x] **27. Owner review round 15** (2026-12-01).

  - [x] Restore backup: option icons were jet black on dark buttons; option
        icons now take the button's text colour (also fixes Account's Backup
        dialog).
  - [x] Restore backup and Account backup: options in an even two-by-two
        grid of same-size buttons (one column on phones).
  - [x] Waiting items: a draining pill with only the time, soft red in the
        last 30 s ([ADR 0024](adr/0024-waiting-item-draining-pill.md)).
  - [x] Dashboard dock glassier in both themes: a tint that thins towards
        the top, a top and bottom highlight, a 20px blur. Worst label
        contrast over real pages 4.54:1 (was 5.32:1); a thinner tint fell
        to 2.27:1 and was rejected.

- [x] **28. Owner review round 16** (2026-12-01).

  - [x] Invite friends: hovering the bonus chart highlights the path to
        your reward (Swash's 20%, the referral reward, your share); other
        slices fade and the funnels on the path brighten. Hover only, so
        touch and keyboard users still see the full chart. On dark cards the
        other slices fade to grey, since faded pastels turn muddy.
  - [x] Invite friends: hovering your friend's slice highlights their path
        instead (Swash's 20%, the referral reward, their share).
  - [x] Invite friends: split ribbons replace the funnels (owner chose C of
        three mockups); ribbons join only the straight part of each slice
        edge ([ADR 0025](adr/0025-bonus-chart-split-ribbons.md)).
  - [x] Help: the version and legal links sit right under the Contact
        Swash card, in its column, instead of under the taller Guides card.

- [x] **29. Repository cleanup** (2026-12-01, owner request).

  Found with a TypeScript language-service pass from every entry point
  (background, content and in-page scripts, three pages) plus a reference
  search of `src` and `manifest`. Methods the in-page SDK or the `earn` site
  call by name stay, even with no typed reference.

  - [x] Ten unreachable source files (old icon, icon button, tooltip,
        numeric section, punched box, text adornment, verification banner
        items, three enums) and their style files.
  - [x] 48 public images nothing references (old icons, logos, misc
        illustrations, error, warning and 128px inactive app icons).
  - [x] Unused exports and methods: `ButtonSizes`, `padWithZero`, ten
        unused type aliases (one, `ReferralInfoRes`, only became unused after
        the others went), `AppCoordinator.unsubscribe`,
        `AdsService.getAdHash` (also removes both from the background
        dispatcher), and the unused static `Logger.info` and
        `Logger.debug`. `PreferenceManager.pauseAd` stays: the ads content
        script calls it by name.
  - [x] The unused `@mui/styles` package, the Parcel leftovers `.parcelrc`
        and `.terserrc` with their `.gitignore` lines, and the empty tracked
        `.env`.

  Not removed: exports used only in their own file (dropping `export` is
  churn, not cleanup), `@emotion/*` (MUI needs them), and the lockfile
  question (next step 4). `yarn.lock` is untracked, so run `yarn install`
  locally to drop `@mui/styles` from `node_modules`.

- [x] **30. One job per colour** (2026-12-02, owner request after a design
      review). The owner chose main's colours with one job each after
      renders of every page in both themes
      ([ADR 0026](adr/0026-one-job-per-colour.md)).

  - [x] Graphite for everything selected (tabs, bottom bar, switches,
        checkboxes, picked options, focus rings); off-white in dark.
  - [x] Soft-yellow with a #8a8c1c edge only for "needs you" (attention
        cards, notices, chips, dots); a running withdrawal step is neutral.
  - [x] Purple and pink as object colours on feature cards, art frames,
        icon tiles, vouchers and chart parts; lime, orange and yellow cards
        are gone.
  - [x] Onboarding keeps one mint panel at every step.
  - [x] Errors keep the danger pair with a red edge; green and dark-grey text
        (2.5:1 and 4.2:1) became ink and muted.
  - [x] Clean-up: translucent tints, light and dark neutrals, and
        coloured-card values are named once in `main.css`; scoped overrides
        (coloured cards, the new-tab panel) reuse them.
  - [x] `yarn lint:palette` (`dev/check-palette.js`, read-only) fails when a
        palette colour is written as hex outside `main.css`, the new-tab
        scene, or the background presets.

- [x] **31. Colour follow-ups** (2026-12-02, owner chose items 1 to 6 of
      the improvement list after step 30;
      [ADR 0027](adr/0027-colour-follow-ups.md)).

  - [x] Dark cards get a faint edge so they separate from the page.
  - [x] Every "needs you" notice and card shows an attention icon, not only
        soft-yellow; a running "Processing" chip is neutral.
  - [x] Pre-existing accessibility gaps: Facebook share button contrast,
        13 px withdrawal step labels, and the 21 px "Ask Swash not to share
        my data" target.
  - [x] Glass tints of the bottom bar, new tab and popup, and the remaining
        status values, are named once in `main.css`.
  - [x] The website design guide records the extension's colour jobs as a
        product palette (website repository, uncommitted there by its rules).
  - [x] The new-tab night and dusk sky derive from purple, pink, yellow and
        charcoal instead of separate purples.

- [ ] **32. Illustrations in the website's format, audit, live check**
      (2026-12-02, owner: "not OK with illustrations, specially invite
      friends ones"; [ADR 0028](adr/0028-website-art-format.md)).

  - [x] One art field everywhere, as on the website: mint with 12 px corners
        (#193c30 in dark), the art contained; on a mint card or panel the art
        sits on the mint. Replaces the translucent white frames, Help's white
        circles and the Ads tiles coloured per type.
  - [x] Invite friends: the bonus card and Earn more's Invite friends card use
        the website's invite artwork, ported unchanged; "Ways to earn" stays
        text only (owner).
  - [x] Update the contrast audit (graphite selection rule, `color-mix()`
        colours) and keep it with the handoff files
        (`extension-redesign-handoff/audit/`): 9,920 checks, 0 failures.
  - [x] Fix found in the live check: a failed account call (a server 503)
        left every page blank, because routes wait for the stage and the
        stage was never set. The stage is now set first, then the error
        shows, so pages load as on main.
  - [ ] Live check in the owner's Chrome Dev with a checklist (the owner
        runs it; no agent browser access).

- [ ] **33. Service errors keep the UID and explain the outage**
      (2026-12-02, owner, after the live check;
      [ADR 0029](adr/0029-connection-notice.md)).

  - [x] Any failed account call shows the UID from the saved details or the
        local wallet, as a ban already did, including bans the dashboard does
        not recognise.
  - [x] A 5xx, timeout or failed fetch shows one notice under the page title:
        "You're offline" or "Swash can't reach its servers", with Try again.
        It retries when the browser comes back online and replaces the
        repeated error toasts while it shows.
  - [x] Verified in the harness: service down, offline, account call only,
        banned account and banned device without saved details.
  - [x] Network failures no longer flood "Something unexpected happened":
        the API names them ("Could not connect"), any page's connection
        error raises the notice (third kind: "Swash can't connect"), going
        offline shows it at once, and a repeated toast shows once with a
        "×N" badge (owner)
        ([ADR 0031](adr/0031-connection-errors-from-any-page.md)).
  - [x] The notice uses the attention yellow so it draws the eye (owner;
        [ADR 0032](adr/0032-connection-notice-attention.md)).
  - [x] A ban refused on any call shows the banned notice at once, and the
        background purges the cached account details (owner;
        [ADR 0033](adr/0033-ban-from-any-call.md)).
  - [x] The connection notice waits for five failed requests in a row; a
        ban is stored until the refused call succeeds again, so it survives
        a refresh; both notices sit above the page title (owner;
        [ADR 0034](adr/0034-outage-streak-and-stored-ban.md)).
  - [ ] Owner check in Chrome Dev.

- [ ] **34. One illustration level across the dashboard**
      (2026-12-02, owner chose direction A, "doesn't need that much richer";
      [ADR 0030](adr/0030-one-art-level.md)).

  - [x] Redraw every scene at the level of the website's invite artwork: a
        main object, one yellow status chip, one supporting prop, motion or
        dashed marks and a ground shadow. No text or photos in art.
  - [x] Earn more's Offers and Mobile app cards get their own scenes
        (owner): daily tasks paid in coins, and earnings on the phone on the
        go. Onboarding uses them too (owner); the upgrade screen keeps the
        wallet, and the old phone scene is gone.
  - [x] Drop the mint art field: art sits straight on its card. Loose marks
        use `--art-mark`, light on dark surfaces.
  - [x] Rendered in the harness: Earn more, Invite friends, Ads, Profile,
        Help, empty History and onboarding, light and dark.
  - [ ] Owner review in Chrome Dev.

- [ ] **35. Verification steps fit, code boxes, first-load weight, video**
      (2026-12-02, owner;
      [ADR 0035](adr/0035-verification-fit-and-code-boxes.md),
      [ADR 0036](adr/0036-lean-first-load.md)).

  - [x] reCAPTCHA: the frame keeps one 534 × 620 layout, which holds
        Google's 400 × 580 image challenge, and scales down as a whole to
        the room in the dialog, page or window. It was 274 px wide on a
        390 px window and made the dialog scroll on a 640 px tall one.
        Measured in the harness at 1440 × 900, 1280 × 640, 390 × 844 and
        360 × 640, in the dialog and onboarding, with a local stand-in page.
  - [x] Phone dialog: the open country list overflows the dialog instead
        of being cut off at its edge; the dialog scrolls again once it
        closes. Its last row is visible at all four sizes.
  - [x] The verification code takes six boxes, with paste, autofill,
        Backspace and arrow keys, in onboarding and the phone dialog.
        Letters are ignored; Next unlocks at six digits.
  - [x] Performance: the dashboard entry no longer loads MUI Select, Menu
        and Popover for one count (408 to 350 KB of script), and Wallet and
        Settings load the phone dialog only when it opens (Wallet 535 to
        473 KB of script and 92 to 45 KB of styles; Settings 533 to 436 KB
        and 91 to 43 KB). The harness found no duplicate account or balance
        calls and no long tasks.
  - [x] A local video, 5:00 of a 1920 × 1080 screen at 720p, 30 fps,
        H.264, 32 MB, of every flow, path and state in both themes, from the
        stubbed harness, captured with Chrome's screencast so the dock stays
        still while scrolling:
        `extension-redesign-handoff/video/swash-dashboard-walkthrough.mp4`.
        Not committed.
  - [x] The same film on a phone (2026-12-02): 4:57 of a 390 × 844 screen
        at 3× (1170 × 2532) shown at 720 × 1558, 30 fps, H.264, 77 MB:
        `swash-dashboard-walkthrough-mobile.mp4` in the same folder. The
        recording scripts are in `video/scripts`. Not committed.
  - [ ] Owner check in Chrome Dev, including a real reCAPTCHA challenge,
        which the harness cannot load.

- [x] **36. Remove unused code** (2026-12-02, owner chose the safe items
      from a read-only inventory of files, exports, CSS classes, assets,
      enum members, helper methods and packages).

  - [x] Delete the unimported `styles/packages/react-tel-input.css` and
        `public/images/icons/diamond.svg`.
  - [x] Drop 30 unused utility classes from `common.css` and `subHeader1`
        and `overline` from `main.css`.
  - [x] Drop four unused `SystemMessage` entries and
        `ButtonColors.TRANSPARENT`.
  - [x] Delete History's `.linked .chip` rule, which never applied (owner).
  - [x] Keep names built at run time (`inactive-*` icons, `color*`
        classes), enum members that mirror the API, MUI's Emotion peers and
        all dev tools.
  - [x] Verify with the baseline, the palette check and the harness pages
        (26 page renders in both themes, no errors; tsc unchanged at 8).

- [x] **37. Unexport what the redesign left used only in its own file**
      (2026-12-02). Owner rule: this branch removes only what the redesign
      made dead; the 26 exports already unused elsewhere on `main` wait for a
      cleanup branch after the merge. `src/paths.ts` is left alone.

  - [x] Unexport `PAGE_SIZES`, `ComputerShell`, `BalanceStatus`,
        `SidebarLink`, `NavPage`, `NavSection` and `HelpSection`, and drop the
        `InitialAccountInfoRes` re-export from `initial-cache.ts`.
  - [x] Prove no runtime change: a production build before and after in a
        throwaway worktree gives byte-identical output.
  - [x] ESLint, Prettier, tsc against the base count, `--noUnusedLocals`,
        and the harness pages in both themes (152 build files identical; tsc
        unchanged at 8; 26 renders, no errors).

- [x] **38. Skip "About you" when the profile is complete** (2026-12-05,
      owner request, [ADR 0038](adr/0038-skip-about-you-when-profile-complete.md)).

  - [x] When the "About you" step opens after sign-up or account setup, it
        reads the profile answers behind a spinner. When all seven are
        answered, it moves on to the last step; when any are open or the read
        fails, it shows the questions. The step does the read itself, because
        re-rendering the onboarding page during the sign-up wait step would
        run sign-up again.
  - [x] Verify with the baseline and a stubbed harness run for a complete,
        an incomplete and a failed profile read (one read and one move on
        when complete, through 30 parent re-renders; the questions show for
        the other two; tsc unchanged at 8).

- [x] **39. Repeatable marketing screenshots** (2026-12-06, owner request
      from the website work, [ADR 0039](adr/0039-mock-data-screen-captures.md)).

  - [x] Add `dev/capture/`: a Playwright script that loads `dist/` in a
        throwaway profile with every non-local host unresolvable, answers
        the dashboard's helper messages with fictional data, and shoots
        Wallet, the Donations list, the donate window (ongoing and one-off),
        an ongoing donation and Invite friends at 1440×900 @2x in both
        themes, plus content and dialog crops.
  - [x] Add `yarn capture:screens` (build, then capture) and
        `yarn capture:dist` (capture only). Output goes to the git-ignored
        `captures/`, or to `CAPTURE_OUT`.
  - [x] Add `playwright` as a dev dependency, pinned to the website's
        version; `PLAYWRIGHT_CHROMIUM_EXECUTABLE` points at another
        Chromium build.
  - [x] Verify with one full run (ten pages, 26 images, 13 per theme; no
        page errors), the baseline and the palette check (tsc unchanged at
        8). Playwright 1.64.1 wants a Chromium build not installed here, so
        the run used the cached Chrome for Testing through
        `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
  - [x] Ad shots for the website's Advertise sizes page: Wallet with its
        300×250 ad, the popup with its 320×100 ad, and Wallet without an ad
        as the popup's backdrop, in both themes. The ad frame gets a local,
        clearly fictional sample creative; nothing leaves the machine. The
        old 250×250 dashboard corner ad no longer exists.

- [x] **40. People in the bonus chart** (2026-12-06, owner request from the
      website work, [ADR 0040](adr/0040-bonus-chart-avatars.md)). The
      website's referral chart gained small drawn avatars; the extension's
      "How the bonus is shared" chart gets the same ones.

  - [x] Port the website's `human-long` symbol into the art copy
        (`illustration-symbol.tsx`), unchanged.
  - [x] Add a 26 px avatar before the label of "They keep" and "Your
        friend" (the website's `human`) and "You" (`human-long`). It hides
        when the slice's content box is narrower than 4.5rem.
  - [x] Verify with the baseline, the palette check, tsc against the base
        count, and Invite friends captures in light and dark.

- [ ] **41. Polish pass** (2026-12-09, owner chose to fix every item of the
      unslop audit, [ADR 0041](adr/0041-polish-figures-weights-copy.md)).
      Palette, dock, art and layout stay.

  - [x] Copy: no exclamation marks (donate thanks, private key warning,
        Invite friends campaigns and intro), no "earn endlessly", no period
        after the version, "Search charities" and "Search gift cards".
  - [x] Type: weight 700 becomes 600; the History month and Customize
        headings become sentence case without wide tracking.
  - [x] Figures: `formatFigure` groups thousands on every SWASH figure the
        dashboard, popup and new tab show; inputs stay raw.
  - [x] Motion: links transition only their color at 160 ms.
  - [x] ESLint, Prettier on changed files, the palette check and
        `git diff --check` pass; tsc unchanged at 8; `formatFigure` checked
        on whole, decimal, negative, NaN and text values.
  - [ ] `yarn build:prod` and new captures in both themes. Not run: both
        rewrite `dist/`, and capture needs owner approval.

- [ ] **42. Website type, corners and motion** (2026-12-13, owner request
      from the website's ADR 0048,
      [ADR 0042](adr/0042-website-type-shape-and-motion.md)). Foundations
      and the website's three motions (owner, 2026-12-13); colours, copy,
      layouts, routes and `src/core` stay.

  - [x] Add `--radius-small`, `--radius-tile`, `--radius-card`,
        `--radius-frame` and `--hover` to `main.css`, and map every corner
        to them by role, except the exceptions the ADR names.
  - [x] Move hover transitions from 160–200 ms to `--hover`.
  - [x] Headings of 18 px and larger to weight 500 with balanced lines.
  - [x] Buttons press to `scale(0.97)` without a hover lift; the Wallet
        profile reminder and popup tiles lift 2 px with `--shadow-float`
        only when motion is allowed. The reminder keeps its attention edge
        on hover.
  - [x] `yarn build:prod`, ESLint, Prettier on changed files, the palette
        check and `git diff --check`.
  - [x] Theme switch: the new theme opens as a circle from the theme
        button (550 ms) on the dashboard, popup, onboarding and new tab.
  - [x] Page switch: a 280 ms cross-fade between dashboard pages, with the
        top bar and dock held still; `?tab=` changes and redirects switch
        at once.
  - [x] Reveal: one `rise-in` (700 ms, 14 px, 80 ms steps) for the title
        block on first load and the popup's parts; board cards and page
        changes no longer rise in.
  - [x] Baseline checks, then motion strips from the offline harness with
        motion allowed and reduced (Chromium only; Firefox not run).
  - [ ] Owner review of every page, the popup and the new tab in both
        themes, then captures.

- [ ] **43. One offer in Wallet, the popup and Earn more** (2026-12-13,
      owner-approved mockups `sheet-offers-final.html` and option 11 of
      `sheet-earn-more-calm.html`,
      [ADR 0043](adr/0043-one-offer-in-wallet-popup-and-earn-more.md)).
      Data only from calls the client already makes; no configuration,
      `src/core` or route changes.

  - [x] One hook, `useOffers`, and pure rules in `src/utils/offer.util.ts`:
        desktop offers with a dollar reward, lead by popularity, the gap to
        the lowest withdrawal minimum, "Covers the rest" when one offer
        covers it, the first category otherwise; nothing while loading.
  - [x] Wallet: "Your first withdrawal" with progress and one offer, or
        "Grow your balance" with "All offers", or the orange Swash Earn
        banner when offers fail.
  - [x] Popup: one offer line between the tile rows; below the minimum
        the Wallet tile says how far the first withdrawal is. Unchanged
        when offers fail.
  - [x] Earn more: the Offers card steps through up to three offers with
        named arrows and dots; the illustration stays without offers.
  - [x] `yarn build:prod`, ESLint, Prettier on changed files, the palette
        check, `git diff --check`, tsc count unchanged, and an assert check
        of the offer rules.
  - [x] Category art fallback (2026-12-14): the dev offers answer sends
        CPX surveys with an empty `image`, so they showed an empty box.
        `OfferPicture` now fills the box with the first category's art
        when the picture is missing or fails to load: eleven matte objects
        in the illustration family, each on its palette tile, in
        `public/images/offers` (owner approved the mockup). Unknown
        categories get "other". The mobile app uses the same art.
  - [ ] Owner review in both themes, and a check with a test account in a
        loaded extension (offer images, opening offers, popup close).

- [ ] **44. Ban shown in the popup and on the new tab** (2026-12-14, owner
      request). A banned person sees no offer to chase. Same ban rule as the
      dashboard ([ADR 0034](adr/0034-outage-streak-and-stored-ban.md)):
      `is_blocked` on the account details, else the ban the background
      stored. No `src/core` change.

  - [x] `useBan` hook shared by the popup and the new tab.
  - [x] Popup: when banned, no offer line and no "SWASH to go"; a red
        notice line of the offer line's size tops the option stack and
        opens Wallet, where the full notice and "Contact support" are.
  - [x] New tab: when banned, the status pill shows a red dot and
        "Account banned" or "Device banned", even when status is hidden.
  - [x] Checks: build, ESLint, Prettier, palette, tsc count unchanged (8),
        `git diff --check`; on dev with a test account and a stored ban in
        a throwaway profile, the popup and new tab in both themes, banned
        and not.
  - [ ] Owner review; a check with a really banned account and a banned
        device.

- [ ] **45. No Wallet ad beside a latest withdrawal** (2026-12-14,
      owner request,
      [ADR 0044](adr/0044-wallet-ad-beside-withdrawal.md)).
      No `src/core` change.

  - [x] Wallet shows no ad while "Latest withdrawal" shows; otherwise the
        300×250 ad as before.
  - [ ] Owner review; a check in a loaded extension with a test account,
        Wallet with and without a withdrawal.

- [ ] **46. Ephemeral MV3 background core rewrite** (2026-12-14, owner
      request, [ADR 0045](adr/0045-ephemeral-mv3-core.md)). Four phases plus a
      hardening pass on `refactor/mv3-core`:

  - [x] **Phase 1 — Lifecycle, explicit storage keys, and lazy runtime.**
        Add `src/core/storage/keys.ts` and `src/core/runtime.ts`; replace
        `hasRun`/`isReady` polling with single-flight promises; make
        `WalletManager` default key generation lazy; await `PageService`
        initialization and sync `scripting.registerContentScripts` only on
        install, active-state toggle, or config updates. Verified with ESLint,
        Prettier, `tsc --noEmit` (unchanged 2 pre-existing errors),
        `git diff --check`, and a stubbed single-flight + minified-key runtime
        harness.
  - [x] **Phase 2 — Top-level synchronous event routers and
        `storage.session`.** Move `tabs`, `bookmarks`, and `webRequest`
        listeners to top level (keeping Swash New Tab optional via a fast-path
        `storage.local` read); move AJAX recording and OAuth tab state to
        `storage.session`; fix anonymous `tabs` listener leaks in
        `AjaxHandler`. Verified with ESLint, Prettier, `tsc --noEmit`,
        `git diff --check`, and a stubbed top-level event + session-storage
        harness.
  - [x] **Phase 3 — Alarms and `caffeine.script.ts` removal.** Add `"alarms"`
        permission; migrate `DataService.sendDelayed` and
        `ConfigurationManager` refresh to `alarms.onAlarm`; remove
        `caffeine.script.ts`. Verified with ESLint, Prettier, `tsc --noEmit`,
        `git diff --check`, and a stubbed alarms + queue-flush harness.
  - [x] **Phase 4 — Explicit RPC router and sender allowlists.** Replace
        reflective `helpers[obj][func]` dispatch with a typed per-sender
        allowlist (extension pages, content scripts, and `swashapp.io` SDK),
        scope `SdkHandler` / `sdk.script.ts` to `https://*.swashapp.io/*`, and
        re-register dynamic scripts when match patterns change on update.
        Verified with ESLint, Prettier, `tsc --noEmit`, `git diff --check`,
        and a stubbed sender-allowlist security harness.
  - [x] **Hardening pass.** Await each `sendDelayed()` publish and remove only
        sent rows by ID; serialize `storage.session` map updates per key;
        register OAuth waiters before writing session storage; expose the SDK
        web-accessible resource on `https://swashapp.io/*` as well as
        subdomains; assign singleton `.instance` only after `init()` succeeds;
        guard RPC allowlists with `hasOwnProperty`; skip AJAX boot on non-HTTP
        tabs; serialize flush-alarm transitions with a mutex.
  - [x] **Delayed-queue failure policy** (`f4e24395`). `publish()` returns
        `sent`, `retryable`, or `permanent` and never throws. Only 400, 413,
        and 422 are permanent. A retryable failure or a missing stream stops
        the flush and keeps the row. A flush tries the newest rows first, and
        it drops rejected rows only after another row in the same flush sent,
        stopping after 3 rejections with no send. Streams are built at startup
        even if `isOutOfDate` was left `true`. Delayed sends retry twice;
        flushes are single-flight. Verified with ESLint, Prettier, `tsc`, and
        a stubbed harness of 9 cases that fails when any of 5 old bugs is put
        back.
  - [ ] **Detach `webRequest` listeners while Swash is off**
        ([ADR 0046](adr/0046-detach-webrequest-while-off.md)). Keep the
        top-level registration, then remove the three `webRequest` listeners
        when `isActive` is `false`, and add or remove them on every
        `storage.local` change to the coordinator. `tabs` and `bookmarks`
        listeners stay. Verified with ESLint, Prettier, `tsc`, and a stubbed
        listener harness (off at start, toggles, stale startup read, repeated
        registration) that fails when the race guard or the detach is
        removed. Still to verify in a browser: the worker stays stopped while
        browsing with Swash off.
  - [x] **Queue failed immediate sends and parse request URLs once.** With
        `delay = 0`, `collect()` puts a message whose publish is `retryable`
        into the delayed queue instead of dropping it; `permanent` results
        are not queued. The fallback lives in `collect()`, not `send()`, so a
        flush never queues its own rows again. `matchPatternUrl` reuses the
        parsed parts of the last URL so each request is parsed once. Immediate
        sends try twice before falling back. Verified with ESLint, Prettier,
        `tsc`, the queue harness (13 cases, including 503 queued, 400 and 200
        not queued, and no re-queue from a flush), and 936 old-versus-new
        pattern comparisons; each check fails when its fix is broken.

- [x] **47. Automated tests for the background core** (2026-12-15, owner
      request, [ADR 0047](adr/0047-vitest-and-browser-fakes.md)). T1 to T3
      are PR #189 on this branch, with no `src/core` change. PR #188 is
      rebuilt on them: B1 first, then its eight MV3 commits unchanged in
      `src/`. Every commit passes `yarn test`.

  - [x] **T1 — Test system.** Vitest on the existing Vite setup; in-memory
        fakes for the `webextension-polyfill` APIs the core uses; a helper
        that simulates the browser stopping the service worker (module state
        lost, storage and alarms kept); `yarn test`; a GitHub Actions
        workflow running the verification baseline and the tests. The
        lockfile is re-synced with `package.json` (it still listed removed
        packages and lacked `playwright`), so CI can install with a frozen
        lockfile. Verified with 13 fake self-tests, ESLint, Prettier, `tsc`
        (2 existing errors), `git diff --check`, and `yarn build:prod`.
  - [x] **T2 — Current behavior pinned.** Tests for today's background
        behavior that the MV3 rewrite must keep: storage keys, wallet key
        persistence, install and update flows, message dispatch for every UI
        call, privacy filters and masks, collection, and the delayed queue.
        Also the toolbar icon, the new-tab redirect, collector content-script
        registration, and collection after a worker restart. A fake Swash
        API serves collection; the SDK script's `<all_urls>` match is not
        pinned because the rewrite narrows it. Verified with 129 tests,
        mutation checks on the domain filter and masks, ESLint, Prettier,
        `tsc` (2 existing errors), `git diff --check`, and `yarn build:prod`.
  - [x] **T3 — Coverage gaps.** Message sender trust, the 2.x update
        migration, the configuration refresh timer, volatile cache cleared at
        browser startup, collection sent by a content script, and stream
        outages. Nine tests are `it.fails`: the old dispatcher lets any page's
        content script read the private key, replace the wallet, change
        filters, turn Swash off, and use the SDK bridge; it answers other
        extensions and unknown helpers; and a message the stream refuses is
        lost. PR #188's router and queue commits turn them into plain `it`.
        Integrated-ad module selection is not pinned: on this code it returns
        nothing unless ads are paused, which looks inverted and needs an
        owner decision. Verified with 148 tests over three runs, mutation
        checks on the refresh timer and the startup clear, ESLint, Prettier,
        `tsc` (2 existing errors), and `git diff --check`.
  - [x] **B1 — MV3 scenarios.** First commit of the rebuilt PR #188. Tests
        for a restarted worker (first-event collection, new tab, icon,
        delayed queue, config refresh, start recovery), no `webRequest`
        listener while off, router edge cases, the SDK scope, and the delayed
        queue against a refusing stream. The queue tests allow one alarm
        period (one minute) after the delay; a restarted worker loses its
        timers; alarm listeners are not awaited, as in Chrome; the tab fake
        keeps one active tab per window. Each later commit turns the
        `it.fails` tests it fixes into plain `it`. Two tests regress inside
        the PR and are `it.fails` only until fixed again: "no listener after
        a restart while off" (top-level listeners to the detach commit) and
        "drops rejected rows once a fresh row is sent" (hardening to the
        failure policy commit). No `it.fails` remains at the head.
  - [x] **B2 — Tests per MV3 commit.** Each PR #188 commit adds tests for
        its own change: storage key names and no script re-registration on
        restart; Chrome match-pattern rules and session state across a
        restart; the config and flush alarms; the Swash origin check;
        concurrent session updates; network failures and streams left out
        of date; listener re-attach from stored state; matching that does not
        depend on the previous URL. Mutation checks: subdomain matching, the
        session lock, the storage listener, and the URL cache key.

- [x] **48. Every change comes with tests** (2026-12-15, owner request,
      [ADR 0048](adr/0048-every-change-comes-with-tests.md)). A commit on top
      of PR #188. `AGENTS.md` asks for tests with every behavior change in
      any area, a failing-first test for every bug fix, and tests before
      accepting a change, PR or delegated work. A pull request template asks
      the same. `ARCHITECTURE.md` lists the current suites. No code change.

- [x] **49. Final review fixes for PR #188** (2026-12-15). Each fix has a
      test that fails without it.
  - A failed start drops the coordinator observers its services added, so
    a retry does not leave two copies that flush the same rows twice.
  - A flush alarm that fires while Swash is off clears itself. Messages a
    page sends while Swash is off are dropped (owner decision), so they
    neither queue nor schedule the alarm.
  - An OAuth tab that completes before its session entry is written still
    gets its token: the handlers read the in-memory waiter first.
  - A remote config stores its revision only after it is applied, so a
    config refused during onboarding is applied on a later check.
  - Responses from requests without a tab (`tabId -1`, such as page
    service-worker fetches) are no longer collected. The owner accepted
    this on 2026-12-15.
  - The SDK relay on swashapp.io forwards only SDK-allowlisted calls, so
    page scripts there can no longer reach content-only methods such as
    `data.collect`. The SDK allowlist lives in `src/core/events/sdk-calls.ts`,
    shared by the router and the relay.

## Current state

Step 1 is committed. The sidebar is gone; the top bar, section title, page
switch, and five-tab bar are in place, and the lit tab follows the address on
all ten pages. Page bodies are unchanged except that their old title line moved
to the shell. Steps 2 to 6 have not started.

Step 2a is committed: Account replaces the Settings tabs with three cards and
five dialogs, and the private key is read only when the backup or QR dialog
opens. The row descriptions and the QR warning come from the approved design
and need owner review. Step 2b is committed: Your data shows three cards and
the "Ask Swash not to share my data" link, and Ads gains "Sites without ads".
The shared remove button is now a real button with readable text, and field
labels use the muted colour. Step 2c is committed: History and Withdraw keep their
tab in `?tab=` through reload, Back, Forward, and links, and the shared tabs
now report the right selected tab to assistive technology. Step 2d is committed:
the three referral campaigns sit in one "Ways to earn" card.

Step 3a is committed. At 1440, 1920, and 2560 px no field is wider than 32rem,
no full-width button is wider than 20rem, and no paragraph runs past about 85
characters a line. From 137.5rem (2200 px) the root font size is 112.5%, as in
the approved design, so the 84rem content limit is 1512 px at 2560 px rather
than the 1344 px the handoff's step 3 check names. Step 3b is committed: all 36 buttons on the ten
pages pass text contrast, boundary contrast, and 44 px height in both themes. Step 3c is committed: 156 field and in-field button
measurements pass, except two left for step 4 because they sit in page code:
the History "Rows per page" control inside the table, and the Donations search
field, which has no label. Step 3d is committed: tabs, switches, and dialogs pass
the ADR 0003 checks in both themes, tabs move with the arrow keys and keep the
address, and Escape closes any dismissible dialog but not the upgrade dialog.
The numeric field's spin arrows are 44×24 px pointer shortcuts outside the tab
order; the field itself takes ArrowUp and ArrowDown. The popup and the new-tab
page render with the new shared styles.

Step 4 Wallet is committed. The page uses the new board grid and card colours.
A crypto withdrawal now opens "Review withdrawal" first, and the minimum shows
as help text until the reader types an amount (R11, R17). The balance shows
"Loading…" or "Unavailable right now" instead of "NaN" (R10). Phone
verification and the shared dialog parts moved to `components/`, and dialogs
take an accessible name. The withdrawal stepper now meets the contrast rules
and no longer breaks labels inside words (R25). Step 4 History is committed: one card with the
report tabs, a count line, readable status chips, keyboard-sortable columns,
and "Rows per page" with Previous and Next. Wide tables scroll inside the card
on phones (R14, R16 in part). Step 4 Earn more is committed: four equal cards
with a title, one line, one action, and the existing artwork in a mint frame.
The card titles and action labels follow the approved design. Step 4 Ads is committed: "Ad types" lists the three
switches as rows with a title, one line, and On or Off, and each switch is
named by its title. The new-tab promotion text and image are gone, as in the
design. Step 4 Invite friends is committed: the referral link
and sharing card, and "Your links" on the page instead of in a dialog, with
"Set as default" and "Copy link" as real buttons; the referral bonus and
"Ways to earn" sit beside them. The old sharing-percentage bar is gone. Step 4
Donations is committed: ongoing donations as mint cards, "Choose a charity"
with a labelled search, and charity cards in a three-column board with a
named favourite button that now follows the loaded favourites. Step 4 Your
data is committed: the waiting list beside a Swash on/off card (mint when on,
yellow when off), hidden words, and excluded sites. The switch uses the same
setting as the popup, and while Swash is off a notice on every other page
links to Your data. The notice and card wording come from the design. Step 4
Account is committed: phone verification as a yellow or mint card beside the
sign-in rows, and account details in the side column with a short wallet
address and a copy button. Step 4 Profile is committed: "Seven questions about
you" in a three-column grid with "Save profile". The old line saying members
must verify their profile to withdraw is removed, because withdrawal depends
on the phone, not the profile (research label mismatch 3). Step 4 Help is committed: six topic cards in three
colours, a contact card with the wallet address and a copy button, a guides
list, and the version with the privacy and terms links. The unused
`PageHeader` component is removed.

Copy that comes from the approved design rather than the app and needs owner
review: the Account row lines and QR warning, the Your data card names and
on/off wording, the "Swash is off" notice, the Earn more titles and action
labels, the Ads row titles and lines, the Help topic lines, and "Review
withdrawal".

Step 5 is committed. The dashboard context holds how many of the seven
profile questions have no answer. While any are open, Wallet shows "Finish
your profile · N left", Profile shows "N left" in the page switch, and the
Account tab shows a yellow dot (also while the phone is not verified, with
text for assistive technology). The Profile page marks unanswered questions
yellow and adds "Why Swash asks". New accounts (sign-up and account setup)
get a skippable "About you" step before "Congratulations", built on the same
questions component, and onboarding and the v3 upgrade now land on Wallet.
The new-tab page and the SDK still open Profile; both are out of scope. The
"About you" text, "Why Swash asks", and the reminder line are drafts for owner
review.

Step 6 is committed. Collected-data rows now stay for the chosen send delay:
the delay is in minutes and was added to a millisecond timestamp, so rows
ended about 2 ms after they were collected (R02). The "Verify" button in the
"Get verified to Withdraw!" dialog now opens phone verification instead of
linking to Account. Both fixes have a harness check that fails before the fix
and passes after it. The rows, now visible, use 14 px labels and token colours
for their progress bars. All six steps are built. Dialogs reuse the shared popup, which still lacks
Escape-to-close; step 3 fixes it.

Step 1a brings the shell in line with the website design system. In the
harness, 1,284 measurements at seven widths from 360 to 2560 px in both themes
pass: text size and contrast, selected-state outlines, 44 px targets, gutters,
and no horizontal scroll.

Step 1 is verified with the baseline and the stubbed harness at all five widths
in both themes. It has not been checked in a loaded extension with a real
account. The new "Your data" icon (`public/images/icons/shield.svg`) needs
owner approval.

## Future direction

After step 6, retire the remaining sidebar-era names in code (such as
`SidebarLinks`) only if a later change needs it, and revisit the popup so its
links match the five sections.

## Consequences

- The dashboard changes page by page, so `main` stays shippable only if each
  step is merged whole.
- Wording for the profile reminders and "Why Swash asks" is a draft until the
  owner approves it.
- Profile answers may arrive less often until step 5 lands.

## Next steps

1. Step 48: from now on, ask for tests with every behavior change, and
   check the pull request template's test section in review.
2. Step 47: merge PR #189 into `feat/dashboard-redesign` first, then
   retarget PR #188 to it. CI runs only against `main`, so run `yarn test`
   by hand on both until then.
3. Step 46 (complete on `refactor/mv3-core`): owner review of the branch,
   rebuild `dist/` when ready (`yarn build:prod`), and verify in Chrome/Firefox
   after letting the service worker sleep (optional new tab on/off, toolbar
   icon, delayed-queue alarm flush, Swash SDK on `swashapp.io`).
4. Step 45: owner review, then a check in a loaded extension that Wallet
   shows no ad beside a latest withdrawal.
5. Step 44: owner review of the popup ban line and the new tab's banned
   status in both themes, with a banned test account on dev.
6. Step 43: owner review of the offer card, popup line and Earn more pager
   in both themes, then a check in a loaded extension with a test account:
   offer images load, offers open in a new tab, and the popup closes.
   Confirm with the earn team that the earner offers call filters by
   country, and decide whether new accounts (balance 0, no price) should get
   "Covers the rest".
7. Step 42: owner review of corners, heading weight, hover feedback and the
   three motions (theme reveal, page cross-fade, title rise) on every page,
   the popup and the new tab in both themes, at 360 and 1440 px, then
   `yarn capture:dist` with approval. Check the motions in Firefox.
8. Step 41: owner review of the new copy, then `yarn build:prod` and
   `yarn capture:dist` to check figures, weights and labels in both themes.
9. Finish steps 33 to 35, then owner review of steps 30 to 35 on every page
   in both themes, including the soft-yellow attention edge and graphite selection; then a check in the
   loaded extension. Run `yarn lint:palette` with the baseline from now on.
10. Owner review of steps 20 to 28, then a check in the loaded extension
    (lazy page loading, bundled font, Wallet `300x250` ad zone). Check that the ad
    server has a `300x250` zone for the Wallet ad.
11. Owner review of steps 7 to 12 and the whole redesign on
    `feat/dashboard-redesign`, including
    the draft copy listed above, then a check in a loaded extension with a
    test account before merging.
12. The SDK message-relay risk is fixed in step 46 (Swash-origin relay and
    per-sender allowlist, see
    [`ARCHITECTURE.md`](ARCHITECTURE.md#message-dispatch)). Before release,
    check the Swash SDK on `swashapp.io` in a loaded extension.
13. Owner review of step 39's capture images and mock data; run
    `yarn playwright install chromium` once per machine, or set
    `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
14. Decide the lockfile authority and track it. The ads configuration still
    carries `supply_register` and `supply_find`, which no code calls since
    `getAdHash` went; drop them with the next configuration change.
