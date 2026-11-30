# Active Project Plan

- **Status:** Dashboard redesign in progress
- **Date:** 2026-11-30
- **Decision:** [ADR 0002](adr/0002-five-tab-dashboard.md),
  [ADR 0003](adr/0003-website-design-system.md)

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

Out of scope: the popup, the new-tab page, `src/core`, API calls, and business
logic. Links from the popup, new-tab page, and background into the dashboard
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
- [ ] **3. Layout limits and shared controls.** Content width, field and
      button widths, column limits, and fixed pixel blocks. Bring the shared
      button, input, select, switch, dialog, and tab components to ADR 0003.
- [ ] **4. Pages.** Bring each page in line with the approved design, one commit
      per page.
- [ ] **5. Profile collection.** The Wallet reminder, the Account dot and
      "N left", a skippable "About you" onboarding step, and landing on Wallet.
- [ ] **6. Bugs.** Collected-data rows that vanish after about 0.2 s
      (`data-accordion.tsx`), and the "Verify" link that opens Account instead
      of phone verification (`verified-users-only.tsx`).

## Verification

- Baseline from [`AGENTS.md`](../AGENTS.md#verification) for every commit.
- A throwaway harness outside the repository that stubs `@/helper`, checked
  with Playwright at 390, 1024, 1440, 1920, and 2560 px in light and dark.
- Per step: every page reachable from the menu; reload, Back, and Forward keep
  the right tab lit on all ten pages; no horizontal scroll.
- Per step: the website design rules in ADR 0003, measured in the harness
  (contrast of text and selected states, target sizes, text sizes, gutters).

The harness uses synthetic data. It does not prove behavior against real
accounts, production services, or the onboarding and upgrade flows end to end.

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
the three referral campaigns sit in one "Ways to earn" card. Dialogs reuse the shared popup, which still lacks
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

1. Owner review of step 2, then start step 3.
2. Before release, fix the SDK message-relay risk recorded in
   [`ARCHITECTURE.md`](ARCHITECTURE.md#message-dispatch): accept only the SDK's
   own messages from Swash origins, and add a per-sender allowlist of helper
   methods in the background dispatcher.
3. Decide the lockfile authority and track it, remove the empty tracked `.env`,
   and remove the unused `.parcelrc` and `.terserrc`.
